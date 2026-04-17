"use client"

import { useState, useEffect, useCallback } from "react"
import type { BankAccount, WithdrawalRequest, WithdrawalCreate } from "@/types/payment"
import { bankAccountsApi, withdrawalsApi } from "@/lib/api"

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-900/30 text-yellow-400",
  APPROVED: "bg-blue-900/30 text-blue-400",
  PROCESSED: "bg-green-900/30 text-green-400",
  REJECTED: "bg-red-900/30 text-red-400",
}

export default function WithdrawPage() {
  const [accounts, setAccounts] = useState<BankAccount[]>([])
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState("")

  const [form, setForm] = useState<WithdrawalCreate & { merchantId: string }>({
    merchantId: "merchant-001",
    bankAccountId: 0,
    amount: 0,
    reason: "",
  })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [accRes, wdRes] = await Promise.all([
        bankAccountsApi.list(),
        withdrawalsApi.list(filterStatus ? { status: filterStatus } : undefined),
      ])
      if (accRes.success && accRes.data) setAccounts(accRes.data)
      if (wdRes.success && wdRes.data) setWithdrawals(wdRes.data)
    } catch {
      setError("Network error loading data")
    } finally {
      setLoading(false)
    }
  }, [filterStatus])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    if (!form.bankAccountId) {
      setError("Please select a bank account")
      return
    }
    try {
      const res = await withdrawalsApi.create({
        merchantId: form.merchantId,
        bankAccountId: form.bankAccountId,
        amount: form.amount,
        reason: form.reason || undefined,
      })
      if (res.success) {
        setSuccess(`Withdrawal request created — Ref: ${res.data?.referenceNumber}`)
        setForm({ ...form, amount: 0, reason: "" })
        loadData()
      } else {
        setError(res.error ?? "Failed to create withdrawal")
      }
    } catch {
      setError("Network error")
    }
  }

  const activeAccounts = accounts.filter(a => a.isActive)

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <a href="/" className="text-sm text-gray-500 hover:text-[#00BFA5] transition-colors">← Home</a>
          <h1 className="text-3xl font-bold text-white mt-1">Withdrawals</h1>
          <p className="text-gray-400 text-sm mt-1">Create and track withdrawal requests</p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg text-green-400 text-sm">{success}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Withdrawal Form */}
          <div className="lg:col-span-1">
            <form onSubmit={handleSubmit} className="p-5 bg-gray-900/50 border border-gray-700/50 rounded-xl space-y-4">
              <h2 className="text-lg font-semibold text-[#00BFA5]">New Withdrawal</h2>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Merchant ID *</label>
                <input
                  required
                  value={form.merchantId}
                  onChange={e => setForm({ ...form, merchantId: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Bank Account *</label>
                <select
                  value={form.bankAccountId}
                  onChange={e => setForm({ ...form, bankAccountId: Number(e.target.value) })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                >
                  <option value={0}>Select account…</option>
                  {activeAccounts.map(a => (
                    <option key={a.id} value={a.id}>
                      [{a.bankCode}] {a.accountName} — {a.accountNumber}
                    </option>
                  ))}
                </select>
                {activeAccounts.length === 0 && (
                  <p className="text-xs text-yellow-500 mt-1">
                    No active accounts.{" "}
                    <a href="/accounts" className="underline text-[#00BFA5]">Add one first.</a>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Amount (THB) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  step="0.01"
                  value={form.amount || ""}
                  onChange={e => setForm({ ...form, amount: Number(e.target.value) })}
                  placeholder="e.g. 5000.00"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Reason</label>
                <textarea
                  value={form.reason}
                  onChange={e => setForm({ ...form, reason: e.target.value })}
                  rows={3}
                  placeholder="Optional reason…"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-[#00BFA5] hover:bg-[#009688] text-black font-semibold rounded-lg transition-colors text-sm"
              >
                Submit Request
              </button>
            </form>
          </div>

          {/* Withdrawal List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-300">Withdrawal Requests</h2>
              <div className="flex gap-2">
                <select
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value)}
                  className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#00BFA5]"
                >
                  <option value="">All statuses</option>
                  {["PENDING", "APPROVED", "PROCESSED", "REJECTED"].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  onClick={loadData}
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-xs transition-colors"
                >
                  {loading ? "…" : "Refresh"}
                </button>
              </div>
            </div>

            {withdrawals.length === 0 && !loading ? (
              <div className="py-10 text-center text-gray-600 border border-gray-800 rounded-xl">
                No withdrawal requests found
              </div>
            ) : (
              withdrawals.map(wd => (
                <div key={wd.id} className="p-4 bg-gray-900/40 border border-gray-800 rounded-xl space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs text-gray-500 font-mono">{wd.referenceNumber}</span>
                      <p className="text-sm font-medium text-white mt-0.5">{wd.merchantId}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[wd.status] ?? "bg-gray-800 text-gray-400"}`}>
                      {wd.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-gray-500">Amount</span>
                      <p className="text-white font-mono">{wd.amount.toLocaleString()} THB</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Fee</span>
                      <p className="text-red-400 font-mono">-{wd.fee.toLocaleString()} THB</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Net Amount</span>
                      <p className="text-green-400 font-mono">{wd.netAmount.toLocaleString()} THB</p>
                    </div>
                  </div>
                  {wd.reason && (
                    <p className="text-xs text-gray-500 italic">{wd.reason}</p>
                  )}
                  <p className="text-xs text-gray-600">
                    Requested: {new Date(wd.requestedAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
