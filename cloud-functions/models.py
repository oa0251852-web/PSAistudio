"""
In-memory data store and Pydantic models for Deposit & Withdrawal system.
"""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

VALID_BANK_CODES = [
    "BBL", "KBANK", "SCB", "KTB", "CITI", "UOB", "TBANK",
    "KN", "GSB", "BAAC", "EXIM", "SME", "PROMPTPAY", "MOBILE", "EWALLET",
]

VALID_ACCOUNT_TYPES = ["SAVINGS", "CHECKING", "CURRENT", "MERCHANT", "PROMPTPAY"]

VALID_WITHDRAWAL_STATUSES = ["PENDING", "APPROVED", "PROCESSED", "REJECTED"]

VALID_TRANSACTION_TYPES = ["DEPOSIT", "WITHDRAWAL", "SETTLEMENT", "FEE"]

VALID_FEE_TYPES = ["FIXED", "PERCENTAGE", "MIXED"]

VALID_PROMPTPAY_TYPES = ["MOBILE", "NATIONAL_ID", "TAX_ID", "EWALLET"]

VALID_PAYMENT_METHODS = ["PROMPTPAY", "BANK_TRANSFER", "MOBILE_BANKING"]

VALID_SIMULATION_STATUSES = ["SUCCESS", "FAILED", "PENDING"]

# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------


class BankAccount(BaseModel):
    id: int
    merchantId: str
    accountType: str
    bankCode: str
    accountNumber: str
    accountName: str
    isActive: bool = True
    isPrimary: bool = False
    createdAt: str
    updatedAt: str


class BankAccountCreate(BaseModel):
    merchantId: str
    accountType: str
    bankCode: str
    accountNumber: str
    accountName: str
    isActive: bool = True
    isPrimary: bool = False


class BankAccountUpdate(BaseModel):
    accountName: Optional[str] = None
    isPrimary: Optional[bool] = None
    isActive: Optional[bool] = None


class WithdrawalRequest(BaseModel):
    id: int
    merchantId: str
    bankAccountId: int
    amount: float
    fee: float
    netAmount: float
    status: str = "PENDING"
    referenceNumber: str
    reason: Optional[str] = None
    requestedAt: str
    approvedAt: Optional[str] = None
    processedAt: Optional[str] = None
    createdAt: str
    updatedAt: str


class WithdrawalCreate(BaseModel):
    merchantId: str
    bankAccountId: int
    amount: float
    reason: Optional[str] = None


class WithdrawalApprove(BaseModel):
    approvedBy: str


class WithdrawalProcess(BaseModel):
    transactionId: str


class FeeConfig(BaseModel):
    id: int
    feeType: str
    bankCode: Optional[str] = None
    feeAmount: float = 0.0
    feePercentage: float = 0.0
    minAmount: float = 0.0
    maxAmount: float = 0.0
    isActive: bool = True
    createdAt: str
    updatedAt: str


class FeeConfigCreate(BaseModel):
    feeType: str
    bankCode: Optional[str] = None
    feeAmount: float = 0.0
    feePercentage: float = 0.0
    minAmount: float = 0.0
    maxAmount: float = 0.0
    isActive: bool = True


class FeeConfigUpdate(BaseModel):
    feeType: Optional[str] = None
    bankCode: Optional[str] = None
    feeAmount: Optional[float] = None
    feePercentage: Optional[float] = None
    minAmount: Optional[float] = None
    maxAmount: Optional[float] = None
    isActive: Optional[bool] = None


class GatewayTransaction(BaseModel):
    id: int
    merchantId: str
    type: str
    amount: float
    fee: float
    netAmount: float
    status: str
    referenceNumber: str
    bankCode: Optional[str] = None
    accountNumber: Optional[str] = None
    transactionId: Optional[str] = None
    createdAt: str
    updatedAt: str


class PaymentSimulation(BaseModel):
    id: int
    merchantId: str
    amount: float
    paymentMethod: str
    status: str
    simulationId: str
    transactionId: str
    createdAt: str


class PaymentSimulationCreate(BaseModel):
    merchantId: str
    amount: float
    paymentMethod: str
    status: str = "SUCCESS"


class PromptPayAccount(BaseModel):
    id: int
    merchantId: str
    promptPayType: str
    promptPayValue: str
    accountName: str
    qrCode: str
    isActive: bool = True
    createdAt: str
    updatedAt: str


class PromptPayAccountCreate(BaseModel):
    merchantId: str
    promptPayType: str
    promptPayValue: str
    accountName: str
    isActive: bool = True


class SettlementRequest(BaseModel):
    merchantId: str
    startDate: str
    endDate: str


# ---------------------------------------------------------------------------
# In-memory stores
# ---------------------------------------------------------------------------

bank_accounts: dict[int, dict] = {}
withdrawal_requests: dict[int, dict] = {}
fee_configs: dict[int, dict] = {}
gateway_transactions: dict[int, dict] = {}
payment_simulations: dict[int, dict] = {}
promptpay_accounts: dict[int, dict] = {}

# Auto-increment counters
_counters: dict[str, int] = {
    "bank_accounts": 0,
    "withdrawal_requests": 0,
    "fee_configs": 0,
    "gateway_transactions": 0,
    "payment_simulations": 0,
    "promptpay_accounts": 0,
}


def next_id(store: str) -> int:
    _counters[store] += 1
    return _counters[store]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Seed data – initial FeeConfig entries
# ---------------------------------------------------------------------------

def _seed():
    ts = now_iso()

    # BBL fixed fee 50 THB
    _id = next_id("fee_configs")
    fee_configs[_id] = {
        "id": _id,
        "feeType": "FIXED",
        "bankCode": "BBL",
        "feeAmount": 50.0,
        "feePercentage": 0.0,
        "minAmount": 0.0,
        "maxAmount": 0.0,
        "isActive": True,
        "createdAt": ts,
        "updatedAt": ts,
    }

    # KBANK percentage fee 0.5%
    _id = next_id("fee_configs")
    fee_configs[_id] = {
        "id": _id,
        "feeType": "PERCENTAGE",
        "bankCode": "KBANK",
        "feeAmount": 0.0,
        "feePercentage": 0.5,
        "minAmount": 0.0,
        "maxAmount": 0.0,
        "isActive": True,
        "createdAt": ts,
        "updatedAt": ts,
    }


_seed()
