"use client"

import { useState, useEffect, useCallback } from "react"
import type { BankAccount, BankAccountCreate } from "@/types/payment"
import { bankAccountsApi } from "@/lib/api"

const BANK_CODES = [
  "BBL", "KBANK", "SCB", "KTB", "CITI", "UOB", "TBANK",
  "KN", "GSB", "BAAC", "EXIM", "SME", "PROMPTPAY", "MOBILE", "EWALLET",
]

const ACCOUNT_TYPES = ["SAVINGS", "CHECKING", "CURRENT", "MERCHANT", "PROMPTPAY"]

const STATUS_BADGE = "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<BankAccount[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [filterMerchant, setFilterMerchant] = useState("")
  const [showForm, setShowForm] = useState(false)

  const [form, setForm] = useState<BankAccountCreate>({
    merchantId: "merchant-001",
    bankCode: "KBANK",
    accountType: "SAVINGS",
    accountNumber: "",
    accountName: "",
    isPrimary: false,
    isActive: true,
  })

  const loadAccounts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await bankAccountsApi.list(filterMerchant || undefined)
      if (res.success && res.data) setAccounts(res.data)
      else setError(res.error ?? "Failed to load accounts")
    } catch {
      setError("Network error")
    } finally {
      setLoading(false)
    }
  }, [filterMerchant])

  useEffect(() => {
    loadAccounts()
  }, [loadAccounts])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    try {
      const res = await bankAccountsApi.create(form)
      if (res.success) {
        setSuccess("Bank account created successfully")
        setShowForm(false)
        setForm({ ...form, accountNumber: "", accountName: "", isPrimary: false })
        loadAccounts()
      } else {
        setError(res.error ?? "Failed to create account")
      }
    } catch {
      setError("Network error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this bank account?")) return
    setError(null)
    setSuccess(null)
    try {
      const res = await bankAccountsApi.delete(id)
      if (res.success) {
        setSuccess("Account deleted")
        loadAccounts()
      } else {
        setError(res.error ?? "Failed to delete")
      }
    } catch {
      setError("Network error")
    }
  }

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <a href="/" className="text-sm text-gray-500 hover:text-[#00BFA5] transition-colors">← Home</a>
            <h1 className="text-3xl font-bold text-white mt-1">Bank Accounts</h1>
            <p className="text-gray-400 text-sm mt-1">Manage merchant bank accounts</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-[#00BFA5] hover:bg-[#009688] text-black font-semibold rounded-lg transition-colors text-sm"
          >
            {showForm ? "Cancel" : "+ Add Account"}
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg text-green-400 text-sm">{success}</div>
        )}

        {/* Add Account Form */}
        {showForm && (
          <form onSubmit={handleCreate} className="mb-6 p-5 bg-gray-900/50 border border-gray-700/50 rounded-xl space-y-4">
            <h2 className="text-lg font-semibold text-[#00BFA5]">New Bank Account</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <label className="block text-xs text-gray-400 mb-1">Bank Code *</label>
                <select
                  value={form.bankCode}
                  onChange={e => setForm({ ...form, bankCode: e.target.value as BankAccountCreate["bankCode"] })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                >
                  {BANK_CODES.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Account Type *</label>
                <select
                  value={form.accountType}
                  onChange={e => setForm({ ...form, accountType: e.target.value as BankAccountCreate["accountType"] })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                >
                  {ACCOUNT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Account Number *</label>
                <input
                  required
                  value={form.accountNumber}
                  onChange={e => setForm({ ...form, accountNumber: e.target.value })}
                  placeholder="e.g. 1234567890"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-400 mb-1">Account Name *</label>
                <input
                  required
                  value={form.accountName}
                  onChange={e => setForm({ ...form, accountName: e.target.value })}
                  placeholder="e.g. John Doe"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5]"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPrimary}
                    onChange={e => setForm({ ...form, isPrimary: e.target.checked })}
                    className="accent-[#00BFA5]"
                  />
                  Set as Primary
                </label>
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
              Create Account
            </button>
          </form>
        )}

        {/* Filter */}
        <div className="mb-4 flex gap-3 items-center">
          <input
            value={filterMerchant}
            onChange={e => setFilterMerchant(e.target.value)}
            placeholder="Filter by merchant ID..."
            className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#00BFA5] w-60"
          />
          <button
            onClick={loadAccounts}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors"
          >
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-gray-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900/60">
                <th className="text-left px-4 py-3 text-gray-400 font-medium">ID</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Merchant</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Bank</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Type</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Account</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Name</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Status</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {accounts.length === 0 && !loading && (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-600">No bank accounts found</td>
                </tr>
              )}
              {accounts.map(acc => (
                <tr key={acc.id} className="border-b border-gray-800/50 hover:bg-gray-900/30 transition-colors">
                  <td className="px-4 py-3 text-gray-500 font-mono">#{acc.id}</td>
                  <td className="px-4 py-3 text-gray-300">{acc.merchantId}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-[#00BFA5]/10 text-[#00BFA5] text-xs font-mono">
                      {acc.bankCode}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400">{acc.accountType}</td>
                  <td className="px-4 py-3 font-mono text-gray-300">{acc.accountNumber}</td>
                  <td className="px-4 py-3 text-gray-300">{acc.accountName}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 flex-wrap">
                      {acc.isActive ? (
                        <span className={`${STATUS_BADGE} bg-green-900/30 text-green-400`}>Active</span>
                      ) : (
                        <span className={`${STATUS_BADGE} bg-gray-800 text-gray-500`}>Inactive</span>
                      )}
                      {acc.isPrimary && (
                        <span className={`${STATUS_BADGE} bg-blue-900/30 text-blue-400`}>Primary</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDelete(acc.id)}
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
      </div>
    </div>
  )
}
