"use client"

import { useState, useEffect, useCallback } from "react"
import type { PaymentSimulation, PaymentSimulationCreate } from "@/types/payment"
import { simulationApi } from "@/lib/api"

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
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [filterMerchant, setFilterMerchant] = useState("")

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
    try {
      const res = await simulationApi.simulate(form)
      if (res.success && res.data) {
        setSuccess(`Payment simulated — ID: ${res.data.simulationId}`)
        setForm({ ...form, amount: 0 })
        loadSimulations()
      } else {
        setError(res.error ?? "Simulation failed")
      }
    } catch {
      setError("Network error")
    }
  }

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <a href="/" className="text-sm text-gray-500 hover:text-[#00BFA5] transition-colors">← Home</a>
          <h1 className="text-3xl font-bold text-white mt-1">Payment Simulation</h1>
          <p className="text-gray-400 text-sm mt-1">Simulate payment transactions for testing</p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg text-green-400 text-sm">{success}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form */}
          <div className="lg:col-span-1">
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
                className="w-full py-2 bg-[#00BFA5] hover:bg-[#009688] text-black font-semibold rounded-lg transition-colors text-sm"
              >
                Run Simulation
              </button>
            </form>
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
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-xs transition-colors"
                >
                  {loading ? "…" : "Refresh"}
                </button>
              </div>
            </div>

            {simulations.length === 0 && !loading ? (
              <div className="py-10 text-center text-gray-600 border border-gray-800 rounded-xl">
                No simulations yet — run one using the form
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
      </div>
    </div>
  )
}
