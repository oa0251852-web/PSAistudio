/**
 * Typed fetch helpers for the Deposit & Withdrawal API.
 * Base URL is read from NEXT_PUBLIC_API_URL env var, falling back to /api.
 */
import type {
  ApiResponse,
  BankAccount,
  BankAccountCreate,
  BankAccountUpdate,
  WithdrawalRequest,
  WithdrawalCreate,
  FeeConfig,
  FeeConfigCreate,
  GatewayTransaction,
  PaymentSimulation,
  PaymentSimulationCreate,
  PromptPayAccount,
  PromptPayAccountCreate,
} from "@/types/payment"

const BASE_URL =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) || "/api"

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })
  const json = await res.json()
  return json as ApiResponse<T>
}

// ---------------------------------------------------------------------------
// Bank Accounts
// ---------------------------------------------------------------------------

export const bankAccountsApi = {
  list: (merchantId?: string) => {
    const qs = merchantId ? `?merchantId=${encodeURIComponent(merchantId)}` : ""
    return request<BankAccount[]>(`/payment-gateway/accounts/bank-accounts${qs}`)
  },
  create: (payload: BankAccountCreate) =>
    request<BankAccount>("/payment-gateway/accounts/bank-accounts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: BankAccountUpdate) =>
    request<BankAccount>(`/payment-gateway/accounts/bank-accounts/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  delete: (id: number) =>
    request<BankAccount>(`/payment-gateway/accounts/bank-accounts/${id}`, {
      method: "DELETE",
    }),
}

// ---------------------------------------------------------------------------
// PromptPay Accounts
// ---------------------------------------------------------------------------

export const promptPayApi = {
  list: (merchantId?: string) => {
    const qs = merchantId ? `?merchantId=${encodeURIComponent(merchantId)}` : ""
    return request<PromptPayAccount[]>(
      `/payment-gateway/accounts/promptpay-accounts${qs}`
    )
  },
  create: (payload: PromptPayAccountCreate) =>
    request<PromptPayAccount>("/payment-gateway/accounts/promptpay-accounts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
}

// ---------------------------------------------------------------------------
// Withdrawals
// ---------------------------------------------------------------------------

export const withdrawalsApi = {
  list: (params?: { merchantId?: string; status?: string }) => {
    const qs = new URLSearchParams()
    if (params?.merchantId) qs.set("merchantId", params.merchantId)
    if (params?.status) qs.set("status", params.status)
    const query = qs.toString() ? `?${qs.toString()}` : ""
    return request<WithdrawalRequest[]>(`/payment-gateway/transactions/withdrawals${query}`)
  },
  create: (payload: WithdrawalCreate) =>
    request<WithdrawalRequest>("/payment-gateway/transactions/withdrawals", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  approve: (id: number, approvedBy: string) =>
    request<WithdrawalRequest>(
      `/payment-gateway/transactions/withdrawals/${id}/approve`,
      {
        method: "POST",
        body: JSON.stringify({ approvedBy }),
      }
    ),
  process: (id: number, transactionId: string) =>
    request<{ withdrawal: WithdrawalRequest; gatewayTransaction: GatewayTransaction }>(
      `/payment-gateway/transactions/withdrawals/${id}/process`,
      {
        method: "POST",
        body: JSON.stringify({ transactionId }),
      }
    ),
}

// ---------------------------------------------------------------------------
// Gateway Transactions
// ---------------------------------------------------------------------------

export const gatewayApi = {
  list: (params?: { merchantId?: string; type?: string }) => {
    const qs = new URLSearchParams()
    if (params?.merchantId) qs.set("merchantId", params.merchantId)
    if (params?.type) qs.set("type", params.type)
    const query = qs.toString() ? `?${qs.toString()}` : ""
    return request<GatewayTransaction[]>(
      `/payment-gateway/transactions/gateway${query}`
    )
  },
}

// ---------------------------------------------------------------------------
// Fee Configs
// ---------------------------------------------------------------------------

export const feesApi = {
  list: () => request<FeeConfig[]>("/payment-gateway/fees/"),
  create: (payload: FeeConfigCreate) =>
    request<FeeConfig>("/payment-gateway/fees/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<FeeConfigCreate>) =>
    request<FeeConfig>(`/payment-gateway/fees/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
}

// ---------------------------------------------------------------------------
// Payment Simulation
// ---------------------------------------------------------------------------

export const simulationApi = {
  simulate: (payload: PaymentSimulationCreate) =>
    request<PaymentSimulation>("/payment-gateway/simulate/payment", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  list: (merchantId?: string) => {
    const qs = merchantId ? `?merchantId=${encodeURIComponent(merchantId)}` : ""
    return request<PaymentSimulation[]>(
      `/payment-gateway/simulate/payments${qs}`
    )
  },
}
