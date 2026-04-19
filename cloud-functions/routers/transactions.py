"""
Router: /api/payment-gateway/transactions
Handles withdrawal requests and gateway transactions.
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from datetime import datetime, timezone
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from models import (
    WithdrawalCreate,
    WithdrawalApprove,
    WithdrawalProcess,
    SettlementRequest,
    bank_accounts,
    withdrawal_requests,
    fee_configs,
    gateway_transactions,
    next_id,
    now_iso,
    VALID_WITHDRAWAL_STATUSES,
)

router = APIRouter(prefix="/api/payment-gateway/transactions", tags=["transactions"])


# ---------------------------------------------------------------------------
# Fee calculation helper
# ---------------------------------------------------------------------------


def _calculate_fee(bank_code: str, amount: float) -> float:
    """Find the best matching FeeConfig and calculate fee for given amount.

    Matching rules (in priority order):
    1. The fee config must be active.
    2. If bankCode is set on the config it must match; configs with bankCode=None
       are catch-all and match any bank.
    3. When multiple configs match, bank-specific beats catch-all.
    4. minAmount / maxAmount constrain the amount range (0 means no bound).
    """
    best: Optional[dict] = None

    for fc in fee_configs.values():
        if not fc["isActive"]:
            continue
        # Match by bankCode or catch-all (bankCode is None/empty)
        if fc["bankCode"] and fc["bankCode"] != bank_code:
            continue
        # Check amount range: minAmount=0 means no lower bound;
        # maxAmount=0 means no upper bound.
        min_amt: float = fc.get("minAmount") or 0.0
        max_amt: float = fc.get("maxAmount") or 0.0
        if min_amt > 0 and amount < min_amt:
            continue
        if max_amt > 0 and amount > max_amt:
            continue
        # Prefer bank-specific over generic catch-all
        if best is None or (fc["bankCode"] == bank_code and best["bankCode"] is None):
            best = fc

    if best is None:
        return 0.0

    fee = 0.0
    if best["feeType"] == "FIXED":
        fee = best["feeAmount"]
    elif best["feeType"] == "PERCENTAGE":
        fee = amount * best["feePercentage"] / 100.0
    elif best["feeType"] == "MIXED":
        fee = best["feeAmount"] + (amount * best["feePercentage"] / 100.0)

    return round(fee, 2)


def _ref_date() -> str:
    return datetime.now(timezone.utc).strftime("%Y%m%d")


# ---------------------------------------------------------------------------
# Withdrawal Requests
# ---------------------------------------------------------------------------


@router.get("/withdrawals")
async def list_withdrawals(
    merchantId: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    """List withdrawal requests, optionally filtered by merchantId and status."""
    if status and status not in VALID_WITHDRAWAL_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{status}'. Valid: {VALID_WITHDRAWAL_STATUSES}",
        )
    items = list(withdrawal_requests.values())
    if merchantId:
        items = [w for w in items if w["merchantId"] == merchantId]
    if status:
        items = [w for w in items if w["status"] == status]
    return {"success": True, "data": items}


@router.post("/withdrawals", status_code=201)
async def create_withdrawal(payload: WithdrawalCreate):
    """Create a withdrawal request with auto-calculated fee."""
    if payload.bankAccountId not in bank_accounts:
        raise HTTPException(status_code=404, detail="Bank account not found")

    acc = bank_accounts[payload.bankAccountId]
    if acc["merchantId"] != payload.merchantId:
        raise HTTPException(
            status_code=403, detail="Bank account does not belong to this merchant"
        )
    if not acc["isActive"]:
        raise HTTPException(status_code=400, detail="Bank account is inactive")
    if payload.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")

    ts = now_iso()
    _id = next_id("withdrawal_requests")

    fee = _calculate_fee(acc["bankCode"], payload.amount)
    net_amount = round(payload.amount - fee, 2)
    ref_number = f"WD-{_ref_date()}-{_id:03d}"

    record = {
        "id": _id,
        "merchantId": payload.merchantId,
        "bankAccountId": payload.bankAccountId,
        "amount": payload.amount,
        "fee": fee,
        "netAmount": net_amount,
        "status": "PENDING",
        "referenceNumber": ref_number,
        "reason": payload.reason,
        "requestedAt": ts,
        "approvedAt": None,
        "processedAt": None,
        "createdAt": ts,
        "updatedAt": ts,
    }
    withdrawal_requests[_id] = record
    return {"success": True, "data": record}


@router.post("/withdrawals/{withdrawal_id}/approve")
async def approve_withdrawal(withdrawal_id: int, payload: WithdrawalApprove):
    """Approve a PENDING withdrawal request."""
    if withdrawal_id not in withdrawal_requests:
        raise HTTPException(status_code=404, detail="Withdrawal request not found")

    wr = withdrawal_requests[withdrawal_id]
    if wr["status"] != "PENDING":
        raise HTTPException(
            status_code=400, detail=f"Cannot approve withdrawal in '{wr['status']}' status"
        )

    ts = now_iso()
    wr["status"] = "APPROVED"
    wr["approvedAt"] = ts
    wr["approvedBy"] = payload.approvedBy or "system"
    wr["updatedAt"] = ts
    return {"success": True, "data": wr}


@router.post("/withdrawals/{withdrawal_id}/process")
async def process_withdrawal(withdrawal_id: int, payload: WithdrawalProcess):
    """Process an APPROVED withdrawal and create a GatewayTransaction record."""
    if withdrawal_id not in withdrawal_requests:
        raise HTTPException(status_code=404, detail="Withdrawal request not found")

    wr = withdrawal_requests[withdrawal_id]
    if wr["status"] != "APPROVED":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot process withdrawal in '{wr['status']}' status",
        )

    ts = now_iso()
    wr["status"] = "PROCESSED"
    wr["processedAt"] = ts
    wr["updatedAt"] = ts

    # Resolve bank account details for the gateway transaction
    acc = bank_accounts.get(wr["bankAccountId"], {})

    gt_id = next_id("gateway_transactions")
    gt_record = {
        "id": gt_id,
        "merchantId": wr["merchantId"],
        "type": "WITHDRAWAL",
        "amount": wr["amount"],
        "fee": wr["fee"],
        "netAmount": wr["netAmount"],
        "status": "PROCESSED",
        "referenceNumber": wr["referenceNumber"],
        "bankCode": acc.get("bankCode"),
        "accountNumber": acc.get("accountNumber"),
        "transactionId": payload.transactionId,
        "createdAt": ts,
        "updatedAt": ts,
    }
    gateway_transactions[gt_id] = gt_record

    return {"success": True, "data": {"withdrawal": wr, "gatewayTransaction": gt_record}}


# ---------------------------------------------------------------------------
# Gateway Transactions
# ---------------------------------------------------------------------------


@router.get("/gateway")
async def list_gateway_transactions(
    merchantId: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
):
    """List gateway transactions, optionally filtered by merchantId and type."""
    items = list(gateway_transactions.values())
    if merchantId:
        items = [t for t in items if t["merchantId"] == merchantId]
    if type:
        items = [t for t in items if t["type"] == type]
    return {"success": True, "data": items}


# ---------------------------------------------------------------------------
# Settlement
# ---------------------------------------------------------------------------


@router.post("/settlement")
async def calculate_settlement(payload: SettlementRequest):
    """Calculate settlement summary for a merchant over a date range."""
    try:
        start = datetime.fromisoformat(payload.startDate.replace("Z", "+00:00"))
        end = datetime.fromisoformat(payload.endDate.replace("Z", "+00:00"))
    except ValueError:
        raise HTTPException(
            status_code=400, detail="Invalid date format. Use ISO 8601 (e.g. 2024-01-01T00:00:00Z)"
        )

    matching = [
        t for t in gateway_transactions.values()
        if t["merchantId"] == payload.merchantId
        and start
        <= datetime.fromisoformat(t["createdAt"].replace("Z", "+00:00"))
        <= end
    ]

    total_amount = round(sum(t["amount"] for t in matching), 2)
    total_fee = round(sum(t["fee"] for t in matching), 2)
    total_net = round(sum(t["netAmount"] for t in matching), 2)

    return {
        "success": True,
        "data": {
            "merchantId": payload.merchantId,
            "startDate": payload.startDate,
            "endDate": payload.endDate,
            "transactionCount": len(matching),
            "totalAmount": total_amount,
            "totalFee": total_fee,
            "totalNetAmount": total_net,
            "transactions": matching,
        },
    }
