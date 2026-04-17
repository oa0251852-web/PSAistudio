"""
Router: /api/payment-gateway/simulate
Handles payment simulation for testing purposes.
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from datetime import datetime, timezone
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from models import (
    PaymentSimulationCreate,
    payment_simulations,
    next_id,
    now_iso,
    VALID_PAYMENT_METHODS,
    VALID_SIMULATION_STATUSES,
)

router = APIRouter(prefix="/api/payment-gateway/simulate", tags=["payment-simulation"])


def _sim_date() -> str:
    return datetime.now(timezone.utc).strftime("%Y%m%d")


@router.post("/payment", status_code=201)
async def simulate_payment(payload: PaymentSimulationCreate):
    """Simulate a payment and generate simulation/transaction IDs."""
    if payload.paymentMethod not in VALID_PAYMENT_METHODS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid paymentMethod '{payload.paymentMethod}'. Valid: {VALID_PAYMENT_METHODS}",
        )
    if payload.status not in VALID_SIMULATION_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{payload.status}'. Valid: {VALID_SIMULATION_STATUSES}",
        )
    if payload.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")

    ts = now_iso()
    _id = next_id("payment_simulations")
    date_str = _sim_date()

    simulation_id = f"SIM-{date_str}-{_id:03d}"
    transaction_id = f"TXN-SIM-{date_str}-{_id:03d}"

    record = {
        "id": _id,
        "merchantId": payload.merchantId,
        "amount": payload.amount,
        "paymentMethod": payload.paymentMethod,
        "status": payload.status,
        "simulationId": simulation_id,
        "transactionId": transaction_id,
        "createdAt": ts,
    }
    payment_simulations[_id] = record
    return {"success": True, "data": record}


@router.get("/payments")
async def list_simulations(merchantId: Optional[str] = Query(None)):
    """List all payment simulations, optionally filtered by merchantId."""
    items = list(payment_simulations.values())
    if merchantId:
        items = [s for s in items if s["merchantId"] == merchantId]
    return {"success": True, "data": items}
