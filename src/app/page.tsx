"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { bankAccountsApi, withdrawalsApi, feesApi, simulationApi } from "@/lib/api"

interface StatCard {
  label: string
  value: string | number
  sub?: string
  color: string
}

const NavTile = ({
  href,
  title,
  description,
  icon,
  color,
}: {
  href: string
  title: string
  description: string
  icon: React.ReactNode
  color: string
}) => (
  <Link
    href={href}
    className="group block p-5 bg-gray-900/50 border border-gray-800 rounded-xl hover:border-gray-700 hover:bg-gray-900/70 transition-all"
  >
    <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center mb-3`}>
      {icon}
    </div>
    <h3 className="text-sm font-semibold text-white group-hover:text-[#00BFA5] transition-colors">
      {title}
    </h3>
    <p className="text-xs text-gray-500 mt-1 leading-relaxed">{description}</p>
  </Link>
)

export default function DashboardPage() {
  const [stats, setStats] = useState<StatCard[]>([])
  const [loadingStats, setLoadingStats] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      setLoadingStats(true)
      try {
        const [accountsRes, withdrawalsRes, feesRes, simsRes] = await Promise.allSettled([
          bankAccountsApi.list(),
          withdrawalsApi.list(),
          feesApi.list(),
          simulationApi.list(),
        ])

        const accountCount =
          accountsRes.status === "fulfilled" && accountsRes.value.success
            ? (accountsRes.value.data?.length ?? 0)
            : "—"

        const withdrawalData =
          withdrawalsRes.status === "fulfilled" && withdrawalsRes.value.success
            ? withdrawalsRes.value.data ?? []
            : []

        const pendingCount = Array.isArray(withdrawalData)
          ? withdrawalData.filter((w) => w.status === "PENDING").length
          : "—"

        const feeCount =
          feesRes.status === "fulfilled" && feesRes.value.success
            ? (feesRes.value.data?.length ?? 0)
            : "—"

        const simCount =
          simsRes.status === "fulfilled" && simsRes.value.success
            ? (simsRes.value.data?.length ?? 0)
            : "—"

        setStats([
          {
            label: "Bank Accounts",
            value: accountCount,
            sub: "registered accounts",
            color: "text-[#00BFA5]",
          },
          {
            label: "Pending Withdrawals",
            value: pendingCount,
            sub: "awaiting approval",
            color: "text-yellow-400",
          },
          {
            label: "Fee Rules",
            value: feeCount,
            sub: "active configurations",
            color: "text-purple-400",
          },
          {
            label: "Simulations",
            value: simCount,
            sub: "payment tests run",
            color: "text-blue-400",
          },
        ])
      } catch {
        // Silently handle errors on dashboard stats
      } finally {
        setLoadingStats(false)
      }
    }

    fetchStats()
  }, [])

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Payment system overview"
    >
      {/* Status cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {loadingStats
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="p-5 bg-gray-900/50 border border-gray-800 rounded-xl animate-pulse"
              >
                <div className="h-3 bg-gray-700 rounded w-3/4 mb-3" />
                <div className="h-7 bg-gray-700 rounded w-1/2 mb-2" />
                <div className="h-2.5 bg-gray-800 rounded w-2/3" />
              </div>
            ))
          : stats.map((card) => (
              <div
                key={card.label}
                className="p-5 bg-gray-900/50 border border-gray-800 rounded-xl"
              >
                <p className="text-xs text-gray-500 mb-1">{card.label}</p>
                <p className={`text-3xl font-bold font-mono ${card.color}`}>
                  {card.value}
                </p>
                {card.sub && (
                  <p className="text-xs text-gray-600 mt-1">{card.sub}</p>
                )}
              </div>
            ))}
      </div>

      {/* Quick navigation tiles */}
      <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
        Quick Navigation
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <NavTile
          href="/accounts"
          title="Bank Accounts"
          description="Manage merchant bank accounts, add new accounts, or remove inactive ones."
          color="bg-[#00BFA5]/10"
          icon={
            <svg className="w-5 h-5 text-[#00BFA5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          }
        />
        <NavTile
          href="/withdraw"
          title="Withdrawals"
          description="Create withdrawal requests and track their status from pending to processed."
          color="bg-yellow-900/20"
          icon={
            <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <NavTile
          href="/fees"
          title="Fee Configuration"
          description="View, create, and delete fee rules applied to withdrawal transactions."
          color="bg-purple-900/20"
          icon={
            <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          }
        />
        <NavTile
          href="/payment"
          title="Payment Simulation"
          description="Simulate payment transactions using PromptPay, bank transfer, or mobile banking."
          color="bg-blue-900/20"
          icon={
            <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
        />
        <NavTile
          href="/admin"
          title="Admin Panel"
          description="Approve pending withdrawals and process approved requests for settlement."
          color="bg-red-900/20"
          icon={
            <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          }
        />

        {/* API docs tile */}
        <a
          href="/api/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="group block p-5 bg-gray-900/50 border border-gray-800 rounded-xl hover:border-gray-700 hover:bg-gray-900/70 transition-all"
        >
          <div className="w-10 h-10 rounded-lg bg-orange-900/20 flex items-center justify-center mb-3">
            <svg className="w-5 h-5 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
          </div>
          <h3 className="text-sm font-semibold text-white group-hover:text-[#00BFA5] transition-colors flex items-center gap-1">
            API Docs
            <svg className="w-3 h-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Interactive Swagger UI for exploring all API endpoints.
          </p>
        </a>
      </div>
    </DashboardLayout>
  )
}
