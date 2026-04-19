"""
Router: /api/payment-gateway/fees
Handles fee configuration management.
"""
from fastapi import APIRouter, HTTPException
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from models import (
    FeeConfigCreate,
    FeeConfigUpdate,
    fee_configs,
    next_id,
    now_iso,
    VALID_FEE_TYPES,
    VALID_BANK_CODES,
)

router = APIRouter(prefix="/api/payment-gateway/fees", tags=["fees"])


@router.get("/")
async def list_fee_configs():
    """List all fee configurations."""
    return {"success": True, "data": list(fee_configs.values())}


@router.post("/", status_code=201)
async def create_fee_config(payload: FeeConfigCreate):
    """Create a new fee configuration."""
    if payload.feeType not in VALID_FEE_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid feeType '{payload.feeType}'. Valid types: {VALID_FEE_TYPES}",
        )
    if payload.bankCode and payload.bankCode not in VALID_BANK_CODES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid bankCode '{payload.bankCode}'. Valid codes: {VALID_BANK_CODES}",
        )

    ts = now_iso()
    _id = next_id("fee_configs")
    record = {
        "id": _id,
        "feeType": payload.feeType,
        "bankCode": payload.bankCode,
        "feeAmount": payload.feeAmount,
        "feePercentage": payload.feePercentage,
        "minAmount": payload.minAmount,
        "maxAmount": payload.maxAmount,
        "isActive": payload.isActive,
        "createdAt": ts,
        "updatedAt": ts,
    }
    fee_configs[_id] = record
    return {"success": True, "data": record}


@router.put("/{fee_id}")
async def update_fee_config(fee_id: int, payload: FeeConfigUpdate):
    """Update a fee configuration."""
    if fee_id not in fee_configs:
        raise HTTPException(status_code=404, detail="Fee config not found")

    if payload.feeType is not None and payload.feeType not in VALID_FEE_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid feeType '{payload.feeType}'. Valid types: {VALID_FEE_TYPES}",
        )
    if payload.bankCode is not None and payload.bankCode not in VALID_BANK_CODES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid bankCode '{payload.bankCode}'. Valid codes: {VALID_BANK_CODES}",
        )

    ts = now_iso()
    fc = fee_configs[fee_id]
    update_fields = payload.model_dump(exclude_none=True)
    fc.update(update_fields)
    fc["updatedAt"] = ts
    return {"success": True, "data": fc}


@router.delete("/{fee_id}")
async def delete_fee_config(fee_id: int):
    """Delete a fee configuration by ID."""
    if fee_id not in fee_configs:
        raise HTTPException(status_code=404, detail="Fee config not found")

    deleted = fee_configs.pop(fee_id)
    return {"success": True, "data": deleted}
