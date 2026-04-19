"use client"

import { useState, useEffect, useCallback } from "react"
import type { BankAccount, WithdrawalRequest, WithdrawalCreate } from "@/types/payment"
import { bankAccountsApi, withdrawalsApi } from "@/lib/api"
import DashboardLayout from "@/components/layout/DashboardLayout"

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
  const [submitting, setSubmitting] = useState(false)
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
    setError(null)
    try {
      const [accRes, wdRes] = await Promise.all([
        bankAccountsApi.list(),
        withdrawalsApi.list(filterStatus ? { status: filterStatus } : undefined),
      ])
      if (accRes.success && accRes.data) setAccounts(accRes.data)
      if (wdRes.success && wdRes.data) setWithdrawals(wdRes.data)
      if (!accRes.success) setError(accRes.error ?? "Failed to load accounts")
      if (!wdRes.success) setError(wdRes.error ?? "Failed to load withdrawals")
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
    setSubmitting(true)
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
    } finally {
      setSubmitting(false)
    }
  }

  const activeAccounts = accounts.filter(a => a.isActive)

  return (
    <DashboardLayout
      title="Withdrawals"
      subtitle="Create and track withdrawal requests"
    >
      {/* Alerts */}
      {error && (
        <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            onClick={() => { setError(null); loadData() }}
            className="text-xs underline text-red-300 hover:text-red-200 flex-shrink-0"
          >
            Retry
          </button>
        </div>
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
              {activeAccounts.length === 0 && !loading && (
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
              disabled={submitting}
              className="w-full py-2 bg-[#00BFA5] hover:bg-[#009688] disabled:opacity-60 text-black font-semibold rounded-lg transition-colors text-sm flex items-center justify-center gap-2"
            >
              {submitting && (
                <div className="w-3.5 h-3.5 border-2 border-black/40 border-t-black rounded-full animate-spin" />
              )}
              {submitting ? "Submitting…" : "Submit Request"}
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
                disabled={loading}
                className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-gray-300 rounded-lg text-xs transition-colors"
              >
                {loading ? "…" : "Refresh"}
              </button>
            </div>
          </div>

          {loading && withdrawals.length === 0 ? (
            <div className="py-10 text-center border border-gray-800 rounded-xl">
              <div className="flex items-center justify-center gap-2 text-gray-600">
                <div className="w-4 h-4 border-2 border-gray-600 border-t-[#00BFA5] rounded-full animate-spin" />
                Loading withdrawals…
              </div>
            </div>
          ) : withdrawals.length === 0 ? (
            <div className="py-10 text-center text-gray-600 border border-gray-800 rounded-xl">
              <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm">No withdrawal requests found</p>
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
    </DashboardLayout>
  )
}
