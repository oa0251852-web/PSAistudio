"""
Router: /api/payment-gateway/accounts
Handles bank accounts and PromptPay accounts management.
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import sys
import os

# Allow importing models from parent directory when running via uvicorn
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from models import (
    BankAccountCreate,
    BankAccountUpdate,
    PromptPayAccountCreate,
    bank_accounts,
    promptpay_accounts,
    next_id,
    now_iso,
    VALID_BANK_CODES,
    VALID_ACCOUNT_TYPES,
    VALID_PROMPTPAY_TYPES,
)

router = APIRouter(prefix="/api/payment-gateway/accounts", tags=["accounts"])


# ---------------------------------------------------------------------------
# Bank Accounts
# ---------------------------------------------------------------------------


@router.get("/bank-accounts")
async def list_bank_accounts(merchantId: Optional[str] = Query(None)):
    """List all bank accounts, optionally filtered by merchantId."""
    items = list(bank_accounts.values())
    if merchantId:
        items = [a for a in items if a["merchantId"] == merchantId]
    return {"success": True, "data": items}


@router.post("/bank-accounts", status_code=201)
async def create_bank_account(payload: BankAccountCreate):
    """Create a new bank account."""
    if payload.bankCode not in VALID_BANK_CODES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid bankCode '{payload.bankCode}'. Valid codes: {VALID_BANK_CODES}",
        )
    if payload.accountType not in VALID_ACCOUNT_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid accountType '{payload.accountType}'. Valid types: {VALID_ACCOUNT_TYPES}",
        )

    ts = now_iso()
    _id = next_id("bank_accounts")

    # If isPrimary is set, unset other primary accounts for same merchant
    if payload.isPrimary:
        for acc in bank_accounts.values():
            if acc["merchantId"] == payload.merchantId and acc["isPrimary"]:
                acc["isPrimary"] = False
                acc["updatedAt"] = ts

    record = {
        "id": _id,
        "merchantId": payload.merchantId,
        "accountType": payload.accountType,
        "bankCode": payload.bankCode,
        "accountNumber": payload.accountNumber,
        "accountName": payload.accountName,
        "isActive": payload.isActive,
        "isPrimary": payload.isPrimary,
        "createdAt": ts,
        "updatedAt": ts,
    }
    bank_accounts[_id] = record
    return {"success": True, "data": record}


@router.put("/bank-accounts/{account_id}")
async def update_bank_account(account_id: int, payload: BankAccountUpdate):
    """Update accountName, isPrimary, or isActive for a bank account."""
    if account_id not in bank_accounts:
        raise HTTPException(status_code=404, detail="Bank account not found")

    ts = now_iso()
    acc = bank_accounts[account_id]

    if payload.accountName is not None:
        acc["accountName"] = payload.accountName
    if payload.isActive is not None:
        acc["isActive"] = payload.isActive
    if payload.isPrimary is not None:
        if payload.isPrimary:
            # Unset other primary accounts for same merchant
            for other in bank_accounts.values():
                if other["merchantId"] == acc["merchantId"] and other["isPrimary"]:
                    other["isPrimary"] = False
                    other["updatedAt"] = ts
        acc["isPrimary"] = payload.isPrimary

    acc["updatedAt"] = ts
    return {"success": True, "data": acc}


@router.delete("/bank-accounts/{account_id}")
async def delete_bank_account(account_id: int):
    """Delete a bank account."""
    if account_id not in bank_accounts:
        raise HTTPException(status_code=404, detail="Bank account not found")
    deleted = bank_accounts.pop(account_id)
    return {"success": True, "data": deleted}


# ---------------------------------------------------------------------------
# PromptPay Accounts
# ---------------------------------------------------------------------------


@router.get("/promptpay-accounts")
async def list_promptpay_accounts(merchantId: Optional[str] = Query(None)):
    """List all PromptPay accounts, optionally filtered by merchantId."""
    items = list(promptpay_accounts.values())
    if merchantId:
        items = [a for a in items if a["merchantId"] == merchantId]
    return {"success": True, "data": items}


@router.post("/promptpay-accounts", status_code=201)
async def create_promptpay_account(payload: PromptPayAccountCreate):
    """Create a new PromptPay account with a placeholder QR string."""
    if payload.promptPayType not in VALID_PROMPTPAY_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid promptPayType '{payload.promptPayType}'. Valid types: {VALID_PROMPTPAY_TYPES}",
        )

    ts = now_iso()
    _id = next_id("promptpay_accounts")

    # Generate a simple placeholder QR string
    qr_code = f"PROMPTPAY:{payload.promptPayType}:{payload.promptPayValue}:MERCHANT:{payload.merchantId}"

    record = {
        "id": _id,
        "merchantId": payload.merchantId,
        "promptPayType": payload.promptPayType,
        "promptPayValue": payload.promptPayValue,
        "accountName": payload.accountName,
        "qrCode": qr_code,
        "isActive": payload.isActive,
        "createdAt": ts,
        "updatedAt": ts,
    }
    promptpay_accounts[_id] = record
    return {"success": True, "data": record}
