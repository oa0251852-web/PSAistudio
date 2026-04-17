"use client"

import { useState, useEffect } from "react"
import type { FeeConfig } from "@/types/payment"
import { feesApi } from "@/lib/api"

export default function FeesPage() {
  const [fees, setFees] = useState<FeeConfig[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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

  const FEE_TYPE_COLOR: Record<string, string> = {
    FIXED: "bg-purple-900/30 text-purple-400",
    PERCENTAGE: "bg-blue-900/30 text-blue-400",
    MIXED: "bg-orange-900/30 text-orange-400",
  }

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <a href="/" className="text-sm text-gray-500 hover:text-[#00BFA5] transition-colors">← Home</a>
            <h1 className="text-3xl font-bold text-white mt-1">Fee Configuration</h1>
            <p className="text-gray-400 text-sm mt-1">View all fee rules applied to withdrawals</p>
          </div>
          <button
            onClick={loadFees}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors"
          >
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>

        {/* Alert */}
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>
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
              </tr>
            </thead>
            <tbody>
              {fees.length === 0 && !loading && (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-600">No fee configs found</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {fees.length > 0 && (
          <p className="mt-3 text-xs text-gray-600 text-right">{fees.length} fee rule(s) loaded</p>
        )}
      </div>
    </div>
  )
}
