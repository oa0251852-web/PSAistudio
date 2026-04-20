"use client"

import { useState, useEffect, useCallback } from "react"
import type { PaymentSimulation, PaymentSimulationCreate } from "@/types/payment"
import { simulationApi } from "@/lib/api"
import DashboardLayout from "@/components/layout/DashboardLayout"

const PAYMENT_METHODS = ["PROMPTPAY", "BANK_TRANSFER", "MOBILE_BANKING"] as const
const SIMULATION_STATUSES = ["SUCCESS", "FAILED", "PENDING"] as const

const STATUS_COLORS: Record<string, string> = {
  SUCCESS: "bg-green-900/30 text-green-400",
  FAILED: "bg-red-900/30 text-red-400",
  PENDING: "bg-yellow-900/30 text-yellow-400",
}

const METHOD_COLORS: Record<string, string> = {
  PROMPTPAY: "bg-purple-900/30 text-purple-400",
  BANK_TRANSFER: "bg-blue-900/30 text-blue-400",
  MOBILE_BANKING: "bg-cyan-900/30 text-cyan-400",
}

export default function PaymentPage() {
  const [simulations, setSimulations] = useState<PaymentSimulation[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [filterMerchant, setFilterMerchant] = useState("")
  const [lastResult, setLastResult] = useState<PaymentSimulation | null>(null)

  const [form, setForm] = useState<PaymentSimulationCreate>({
    merchantId: "merchant-001",
    amount: 0,
    paymentMethod: "PROMPTPAY",
    status: "SUCCESS",
  })

  const loadSimulations = useCallback(async () => {
    setLoading(true)
    try {
      const res = await simulationApi.list(filterMerchant || undefined)
      if (res.success && res.data) setSimulations(res.data)
      else setError(res.error ?? "Failed to load simulations")
    } catch {
      setError("Network error")
    } finally {
      setLoading(false)
    }
  }, [filterMerchant])

  useEffect(() => {
    loadSimulations()
  }, [loadSimulations])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLastResult(null)
    setSubmitting(true)
    try {
      const res = await simulationApi.simulate(form)
      if (res.success && res.data) {
        setLastResult(res.data)
        setSuccess(`Payment simulated — ID: ${res.data.simulationId}`)
        setForm({ ...form, amount: 0 })
        loadSimulations()
      } else {
        setError(res.error ?? "Simulation failed")
      }
    } catch {
      setError("Network error")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DashboardLayout
      title="Payment Simulation"
      subtitle="Simulate payment transactions for testing"
    >
      {/* Alerts */}
      {error && (
        <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="text-xs underline text-red-300 hover:text-red-200 flex-shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
      {success && (
        <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg text-green-400 text-sm">{success}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-1 space-y-4">
          <form onSubmit={handleSubmit} className="p-5 bg-gray-900/50 border border-gray-700/50 rounded-xl space-y-4">
            <h2 className="text-lg font-semibold text-[#00BFA5]">Simulate Payment</h2>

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
              <label className="block text-xs text-gray-400 mb-1">Amount (THB) *</label>
              <input
                required
                type="number"
                min={1}
                step="0.01"
                value={form.amount || ""}
                onChange={e => setForm({ ...form, amount: Number(e.target.value) })}
                placeholder="e.g. 1000.00"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Payment Method *</label>
              <select
                value={form.paymentMethod}
                onChange={e => setForm({ ...form, paymentMethod: e.target.value as typeof form.paymentMethod })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
              >
                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m.replace(/_/g, " ")}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Simulated Status *</label>
              <select
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
              >
                {SIMULATION_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 bg-[#00BFA5] hover:bg-[#009688] disabled:opacity-60 text-black font-semibold rounded-lg transition-colors text-sm flex items-center justify-center gap-2"
            >
              {submitting && (
                <div className="w-3.5 h-3.5 border-2 border-black/40 border-t-black rounded-full animate-spin" />
              )}
              {submitting ? "Simulating…" : "Run Simulation"}
            </button>
          </form>

          {/* Last result detail card */}
          {lastResult && (
            <div className="p-4 bg-gray-900/50 border border-[#00BFA5]/20 rounded-xl space-y-2">
              <h3 className="text-xs font-semibold text-[#00BFA5] uppercase tracking-wider">Last Result</h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Simulation ID</span>
                  <span className="text-white font-mono text-right break-all">{lastResult.simulationId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Transaction ID</span>
                  <span className="text-white font-mono text-right break-all">{lastResult.transactionId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="text-white font-mono">{lastResult.amount.toLocaleString()} THB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[lastResult.status] ?? "bg-gray-800 text-gray-400"}`}>
                    {lastResult.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Created</span>
                  <span className="text-gray-400">{new Date(lastResult.createdAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Simulation List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-300">Simulation History</h2>
            <div className="flex gap-2">
              <input
                value={filterMerchant}
                onChange={e => setFilterMerchant(e.target.value)}
                placeholder="Filter by merchant…"
                className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#00BFA5] w-44"
              />
              <button
                onClick={loadSimulations}
                disabled={loading}
                className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-gray-300 rounded-lg text-xs transition-colors"
              >
                {loading ? "…" : "Refresh"}
              </button>
            </div>
          </div>

          {loading && simulations.length === 0 ? (
            <div className="py-10 text-center border border-gray-800 rounded-xl">
              <div className="flex items-center justify-center gap-2 text-gray-600">
                <div className="w-4 h-4 border-2 border-gray-600 border-t-[#00BFA5] rounded-full animate-spin" />
                Loading simulations…
              </div>
            </div>
          ) : simulations.length === 0 ? (
            <div className="py-10 text-center text-gray-600 border border-gray-800 rounded-xl">
              <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <p className="text-sm">No simulations yet — run one using the form</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-800">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-900/60">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Simulation ID</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Merchant</th>
                    <th className="text-right px-4 py-3 text-gray-400 font-medium">Amount</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Method</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Status</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">TXN ID</th>
                  </tr>
                </thead>
                <tbody>
                  {simulations.map(sim => (
                    <tr key={sim.id} className="border-b border-gray-800/50 hover:bg-gray-900/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-[#00BFA5]">{sim.simulationId}</td>
                      <td className="px-4 py-3 text-gray-300 text-xs">{sim.merchantId}</td>
                      <td className="px-4 py-3 text-right font-mono text-gray-300">
                        {sim.amount.toLocaleString()} THB
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${METHOD_COLORS[sim.paymentMethod] ?? "bg-gray-800 text-gray-400"}`}>
                          {sim.paymentMethod.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[sim.status] ?? "bg-gray-800 text-gray-400"}`}>
                          {sim.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{sim.transactionId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
