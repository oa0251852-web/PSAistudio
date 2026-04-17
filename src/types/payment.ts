// TypeScript interfaces matching all backend Pydantic models

export type BankCode =
  | "BBL" | "KBANK" | "SCB" | "KTB" | "CITI" | "UOB" | "TBANK"
  | "KN" | "GSB" | "BAAC" | "EXIM" | "SME" | "PROMPTPAY" | "MOBILE" | "EWALLET"

export type AccountType = "SAVINGS" | "CHECKING" | "CURRENT" | "MERCHANT" | "PROMPTPAY"

export type WithdrawalStatus = "PENDING" | "APPROVED" | "PROCESSED" | "REJECTED"

export type TransactionType = "DEPOSIT" | "WITHDRAWAL" | "SETTLEMENT" | "FEE"

export type FeeType = "FIXED" | "PERCENTAGE" | "MIXED"

export type PromptPayType = "MOBILE" | "NATIONAL_ID" | "TAX_ID" | "EWALLET"

export type PaymentMethod = "PROMPTPAY" | "BANK_TRANSFER" | "MOBILE_BANKING"

export type SimulationStatus = "SUCCESS" | "FAILED" | "PENDING"

// ---------------------------------------------------------------------------
// Bank Account
// ---------------------------------------------------------------------------

export interface BankAccount {
  id: number
  merchantId: string
  accountType: AccountType
  bankCode: BankCode
  accountNumber: string
  accountName: string
  isActive: boolean
  isPrimary: boolean
  createdAt: string
  updatedAt: string
}

export interface BankAccountCreate {
  merchantId: string
  accountType: AccountType
  bankCode: BankCode
  accountNumber: string
  accountName: string
  isActive?: boolean
  isPrimary?: boolean
}

export interface BankAccountUpdate {
  accountName?: string
  isPrimary?: boolean
  isActive?: boolean
}

// ---------------------------------------------------------------------------
// Withdrawal Request
// ---------------------------------------------------------------------------

export interface WithdrawalRequest {
  id: number
  merchantId: string
  bankAccountId: number
  amount: number
  fee: number
  netAmount: number
  status: WithdrawalStatus
  referenceNumber: string
  reason?: string | null
  requestedAt: string
  approvedAt?: string | null
  processedAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface WithdrawalCreate {
  merchantId: string
  bankAccountId: number
  amount: number
  reason?: string
}

// ---------------------------------------------------------------------------
// Fee Configuration
// ---------------------------------------------------------------------------

export interface FeeConfig {
  id: number
  feeType: FeeType
  bankCode?: string | null
  feeAmount: number
  feePercentage: number
  minAmount: number
  maxAmount: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface FeeConfigCreate {
  feeType: FeeType
  bankCode?: string
  feeAmount?: number
  feePercentage?: number
  minAmount?: number
  maxAmount?: number
  isActive?: boolean
}

// ---------------------------------------------------------------------------
// Gateway Transaction
// ---------------------------------------------------------------------------

export interface GatewayTransaction {
  id: number
  merchantId: string
  type: TransactionType
  amount: number
  fee: number
  netAmount: number
  status: string
  referenceNumber: string
  bankCode?: string | null
  accountNumber?: string | null
  transactionId?: string | null
  createdAt: string
  updatedAt: string
}

// ---------------------------------------------------------------------------
// Payment Simulation
// ---------------------------------------------------------------------------

export interface PaymentSimulation {
  id: number
  merchantId: string
  amount: number
  paymentMethod: PaymentMethod
  status: SimulationStatus
  simulationId: string
  transactionId: string
  createdAt: string
}

export interface PaymentSimulationCreate {
  merchantId: string
  amount: number
  paymentMethod: PaymentMethod
  status?: SimulationStatus
}

// ---------------------------------------------------------------------------
// PromptPay Account
// ---------------------------------------------------------------------------

export interface PromptPayAccount {
  id: number
  merchantId: string
  promptPayType: PromptPayType
  promptPayValue: string
  accountName: string
  qrCode: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PromptPayAccountCreate {
  merchantId: string
  promptPayType: PromptPayType
  promptPayValue: string
  accountName: string
  isActive?: boolean
}

// ---------------------------------------------------------------------------
// API response envelope
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}
