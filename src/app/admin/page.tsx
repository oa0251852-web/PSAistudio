"use client"

import { useState, useEffect, useCallback } from "react"
import type { WithdrawalRequest } from "@/types/payment"
import { withdrawalsApi } from "@/lib/api"

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-900/30 text-yellow-400 border-yellow-800/40",
  APPROVED: "bg-blue-900/30 text-blue-400 border-blue-800/40",
  PROCESSED: "bg-green-900/30 text-green-400 border-green-800/40",
  REJECTED: "bg-red-900/30 text-red-400 border-red-800/40",
}

export default function AdminPage() {
  const [pendingWithdrawals, setPendingWithdrawals] = useState<WithdrawalRequest[]>([])
  const [approvedWithdrawals, setApprovedWithdrawals] = useState<WithdrawalRequest[]>([])
  const [loadingId, setLoadingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [pendingRes, approvedRes] = await Promise.all([
        withdrawalsApi.list({ status: "PENDING" }),
        withdrawalsApi.list({ status: "APPROVED" }),
      ])
      if (pendingRes.success && pendingRes.data) setPendingWithdrawals(pendingRes.data)
      if (approvedRes.success && approvedRes.data) setApprovedWithdrawals(approvedRes.data)
    } catch {
      setError("Network error loading withdrawals")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleApprove = async (id: number) => {
    setLoadingId(id)
    setError(null)
    setSuccess(null)
    try {
      const res = await withdrawalsApi.approve(id, "admin@example.com")
      if (res.success) {
        setSuccess(`Withdrawal #${id} approved successfully`)
        loadData()
      } else {
        setError(res.error ?? "Approval failed")
      }
    } catch {
      setError("Network error")
    } finally {
      setLoadingId(null)
    }
  }

  const handleProcess = async (id: number, refNumber: string) => {
    setLoadingId(id)
    setError(null)
    setSuccess(null)
    // Auto-generate a transactionId for processing
    const txnId = `TXN-${refNumber}-${Date.now()}`
    try {
      const res = await withdrawalsApi.process(id, txnId)
      if (res.success) {
        setSuccess(`Withdrawal #${id} processed — TXN: ${txnId}`)
        loadData()
      } else {
        setError(res.error ?? "Processing failed")
      }
    } catch {
      setError("Network error")
    } finally {
      setLoadingId(null)
    }
  }

  const WithdrawalCard = ({
    wd,
    showApprove,
    showProcess,
  }: {
    wd: WithdrawalRequest
    showApprove?: boolean
    showProcess?: boolean
  }) => (
    <div
      className={`p-4 bg-gray-900/40 border rounded-xl space-y-3 ${STATUS_COLORS[wd.status] ?? "border-gray-800"}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs text-gray-500 font-mono">{wd.referenceNumber}</span>
          <p className="text-sm font-semibold text-white mt-0.5">{wd.merchantId}</p>
        </div>
        <span
          className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[wd.status] ?? "bg-gray-800 text-gray-400"}`}
        >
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
          <span className="text-gray-500">Net</span>
          <p className="text-green-400 font-mono">{wd.netAmount.toLocaleString()} THB</p>
        </div>
      </div>

      {wd.reason && (
        <p className="text-xs text-gray-500 italic">Reason: {wd.reason}</p>
      )}
      <p className="text-xs text-gray-600">
        Requested: {new Date(wd.requestedAt).toLocaleString()}
      </p>

      <div className="flex gap-2">
        {showApprove && (
          <button
            onClick={() => handleApprove(wd.id)}
            disabled={loadingId === wd.id}
            className="flex-1 py-1.5 bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white font-semibold rounded-lg text-xs transition-colors"
          >
            {loadingId === wd.id ? "Approving…" : "✓ Approve"}
          </button>
        )}
        {showProcess && (
          <button
            onClick={() => handleProcess(wd.id, wd.referenceNumber)}
            disabled={loadingId === wd.id}
            className="flex-1 py-1.5 bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white font-semibold rounded-lg text-xs transition-colors"
          >
            {loadingId === wd.id ? "Processing…" : "⚡ Process"}
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <a href="/" className="text-sm text-gray-500 hover:text-[#00BFA5] transition-colors">← Home</a>
            <h1 className="text-3xl font-bold text-white mt-1">Admin Panel</h1>
            <p className="text-gray-400 text-sm mt-1">Approve and process withdrawal requests</p>
          </div>
          <button
            onClick={loadData}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors"
          >
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg text-green-400 text-sm">{success}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Withdrawals */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-yellow-400">Pending Approvals</h2>
              <span className="px-2 py-0.5 rounded-full bg-yellow-900/30 text-yellow-400 text-xs font-mono">
                {pendingWithdrawals.length}
              </span>
            </div>
            {pendingWithdrawals.length === 0 ? (
              <div className="py-8 text-center text-gray-600 border border-gray-800 rounded-xl text-sm">
                No pending withdrawals
              </div>
            ) : (
              pendingWithdrawals.map(wd => (
                <WithdrawalCard key={wd.id} wd={wd} showApprove />
              ))
            )}
          </div>

          {/* Approved — awaiting processing */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-blue-400">Approved — Awaiting Process</h2>
              <span className="px-2 py-0.5 rounded-full bg-blue-900/30 text-blue-400 text-xs font-mono">
                {approvedWithdrawals.length}
              </span>
            </div>
            {approvedWithdrawals.length === 0 ? (
              <div className="py-8 text-center text-gray-600 border border-gray-800 rounded-xl text-sm">
                No approved withdrawals awaiting processing
              </div>
            ) : (
              approvedWithdrawals.map(wd => (
                <WithdrawalCard key={wd.id} wd={wd} showProcess />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
