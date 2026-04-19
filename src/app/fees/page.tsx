"use client"

import { useState, useEffect } from "react"
import type { FeeConfig, FeeConfigCreate } from "@/types/payment"
import { feesApi } from "@/lib/api"
import DashboardLayout from "@/components/layout/DashboardLayout"

const FEE_TYPES = ["FIXED", "PERCENTAGE", "MIXED"] as const
const BANK_CODES = [
  "BBL", "KBANK", "SCB", "KTB", "CITI", "UOB", "TBANK",
  "KN", "GSB", "BAAC", "EXIM", "SME", "PROMPTPAY", "MOBILE", "EWALLET",
]

const FEE_TYPE_COLOR: Record<string, string> = {
  FIXED: "bg-purple-900/30 text-purple-400",
  PERCENTAGE: "bg-blue-900/30 text-blue-400",
  MIXED: "bg-orange-900/30 text-orange-400",
}

const DEFAULT_FORM: FeeConfigCreate = {
  feeType: "FIXED",
  bankCode: undefined,
  feeAmount: 0,
  feePercentage: 0,
  minAmount: 0,
  maxAmount: 0,
  isActive: true,
}

export default function FeesPage() {
  const [fees, setFees] = useState<FeeConfig[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FeeConfigCreate>(DEFAULT_FORM)

  const loadFees = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await feesApi.list()
      if (res.success && res.data) setFees(res.data)
      else setError(res.error ?? "Failed to load fee configs")
    } catch {
      setError("Network error")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadFees()
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    try {
      const payload: FeeConfigCreate = {
        ...form,
        // Send undefined instead of empty string for bankCode
        bankCode: form.bankCode || undefined,
      }
      const res = await feesApi.create(payload)
      if (res.success) {
        setSuccess("Fee configuration created successfully")
        setForm(DEFAULT_FORM)
        setShowForm(false)
        loadFees()
      } else {
        setError(res.error ?? "Failed to create fee config")
      }
    } catch {
      setError("Network error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this fee configuration?")) return
    setError(null)
    setSuccess(null)
    try {
      const res = await feesApi.delete(id)
      if (res.success) {
        setSuccess("Fee configuration deleted")
        loadFees()
      } else {
        setError(res.error ?? "Failed to delete fee config")
      }
    } catch {
      setError("Network error")
    }
  }

  const handleRetry = () => {
    setError(null)
    loadFees()
  }

  return (
    <DashboardLayout
      title="Fee Configuration"
      subtitle="View all fee rules applied to withdrawals"
      action={
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-[#00BFA5] hover:bg-[#009688] text-black font-semibold rounded-lg transition-colors text-sm"
        >
          {showForm ? "Cancel" : "+ Add Fee Rule"}
        </button>
      }
    >
      {/* Alerts */}
      {error && (
        <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            onClick={handleRetry}
            className="text-xs underline text-red-300 hover:text-red-200 flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {success && (
        <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg text-green-400 text-sm">{success}</div>
      )}

      {/* Create Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 p-5 bg-gray-900/50 border border-gray-700/50 rounded-xl space-y-4">
          <h2 className="text-lg font-semibold text-[#00BFA5]">New Fee Rule</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Fee Type *</label>
              <select
                value={form.feeType}
                onChange={e => setForm({ ...form, feeType: e.target.value as FeeConfigCreate["feeType"] })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
              >
                {FEE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Bank Code (leave blank for all banks)</label>
              <select
                value={form.bankCode ?? ""}
                onChange={e => setForm({ ...form, bankCode: e.target.value || undefined })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
              >
                <option value="">All banks</option>
                {BANK_CODES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            {(form.feeType === "FIXED" || form.feeType === "MIXED") && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Fixed Fee Amount (THB)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.feeAmount ?? 0}
                  onChange={e => setForm({ ...form, feeAmount: Number(e.target.value) })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                />
              </div>
            )}
            {(form.feeType === "PERCENTAGE" || form.feeType === "MIXED") && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Fee Percentage (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={form.feePercentage ?? 0}
                  onChange={e => setForm({ ...form, feePercentage: Number(e.target.value) })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                />
              </div>
            )}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Min Amount (THB, 0 = no minimum)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.minAmount ?? 0}
                onChange={e => setForm({ ...form, minAmount: Number(e.target.value) })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Max Amount (THB, 0 = no maximum)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.maxAmount ?? 0}
                onChange={e => setForm({ ...form, maxAmount: Number(e.target.value) })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={e => setForm({ ...form, isActive: e.target.checked })}
                  className="accent-[#00BFA5]"
                />
                Active
              </label>
            </div>
          </div>
          <button
            type="submit"
            className="px-6 py-2 bg-[#00BFA5] hover:bg-[#009688] text-black font-semibold rounded-lg transition-colors text-sm"
          >
            Create Fee Rule
          </button>
        </form>
      )}

      {/* Info Banner */}
      <div className="mb-6 p-4 bg-[#00BFA5]/5 border border-[#00BFA5]/20 rounded-xl text-sm text-gray-400">
        <strong className="text-[#00BFA5]">How fees work:</strong> When creating a withdrawal, the system finds
        the best matching fee config (bank-specific takes priority over generic). FIXED adds a flat amount,
        PERCENTAGE calculates from the withdrawal amount, MIXED applies both.
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 bg-gray-900/60">
              <th className="text-left px-4 py-3 text-gray-400 font-medium">ID</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Fee Type</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Bank Code</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Fixed Amount</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Percentage</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Min Amount</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Max Amount</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Status</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && fees.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center py-10 text-gray-600">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-gray-600 border-t-[#00BFA5] rounded-full animate-spin" />
                    Loading fee configs…
                  </div>
                </td>
              </tr>
            )}
            {!loading && fees.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center py-12">
                  <div className="flex flex-col items-center gap-2 text-gray-600">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    <span className="text-sm">No fee configs found</span>
                    <button
                      onClick={() => setShowForm(true)}
                      className="text-xs text-[#00BFA5] hover:underline mt-1"
                    >
                      Add your first fee rule
                    </button>
                  </div>
                </td>
              </tr>
            )}
            {fees.map(fc => (
              <tr key={fc.id} className="border-b border-gray-800/50 hover:bg-gray-900/30 transition-colors">
                <td className="px-4 py-3 text-gray-500 font-mono">#{fc.id}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${FEE_TYPE_COLOR[fc.feeType] ?? "bg-gray-800 text-gray-400"}`}>
                    {fc.feeType}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {fc.bankCode ? (
                    <span className="px-2 py-0.5 rounded bg-[#00BFA5]/10 text-[#00BFA5] text-xs font-mono">
                      {fc.bankCode}
                    </span>
                  ) : (
                    <span className="text-gray-600 text-xs">All banks</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono text-gray-300">
                  {fc.feeAmount > 0 ? `${fc.feeAmount.toLocaleString()} THB` : "—"}
                </td>
                <td className="px-4 py-3 text-right font-mono text-gray-300">
                  {fc.feePercentage > 0 ? `${fc.feePercentage}%` : "—"}
                </td>
                <td className="px-4 py-3 text-right font-mono text-gray-500">
                  {fc.minAmount > 0 ? fc.minAmount.toLocaleString() : "—"}
                </td>
                <td className="px-4 py-3 text-right font-mono text-gray-500">
                  {fc.maxAmount > 0 ? fc.maxAmount.toLocaleString() : "—"}
                </td>
                <td className="px-4 py-3">
                  {fc.isActive ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-900/30 text-green-400">Active</span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-800 text-gray-500">Inactive</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => handleDelete(fc.id)}
                    className="px-3 py-1 bg-red-900/30 hover:bg-red-900/50 text-red-400 rounded text-xs transition-colors"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {fees.length > 0 && (
        <p className="mt-3 text-xs text-gray-600 text-right">{fees.length} fee rule(s) loaded</p>
      )}
    </DashboardLayout>
  )
}
