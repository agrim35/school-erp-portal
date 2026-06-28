import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users, IndianRupee, AlertTriangle, TrendingUp,
  Loader2, Receipt, Megaphone,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/store/authStore'
import { getDashboardStats } from '@/services/dashboardService'
import { getAnnouncements } from '@/services/announcementService'
import type { DashboardStats, Announcement } from '@/types'

const MODE_LABELS: Record<string, string> = {
  CASH: 'Cash',
  ONLINE: 'Online',
  CHEQUE: 'Cheque',
  BANK_TRANSFER: 'Bank Transfer',
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      getDashboardStats().then(setStats),
      getAnnouncements(5).then(setAnnouncements),
    ])
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        Failed to load dashboard data.
      </div>
    )
  }

  const chartData = stats.classWiseSummary
    .filter((c) => c.students > 0)
    .map((c) => ({
      name: c.className,
      Paid: c.totalPaid,
      Balance: c.balance,
    }))

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Welcome, {user?.name}</h2>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-950">
              <Users className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.totalStudents}</p>
              <p className="text-sm text-muted-foreground">Total Students</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 dark:bg-green-950">
              <IndianRupee className="h-6 w-6 text-green-700 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">₹{stats.collectionThisMonth.toLocaleString('en-IN')}</p>
              <p className="text-sm text-muted-foreground">This Month ({stats.paymentsThisMonth} payments)</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-950">
              <TrendingUp className="h-6 w-6 text-purple-700 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">₹{stats.collectionThisYear.toLocaleString('en-IN')}</p>
              <p className="text-sm text-muted-foreground">This Year ({stats.paymentsThisYear} payments)</p>
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigate('/fees/defaulters')}
        >
          <CardContent className="flex items-center gap-4 py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-100 dark:bg-red-950">
              <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.defaultersCount}</p>
              <p className="text-sm text-muted-foreground">Fee Defaulters</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Class-wise chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Class-wise Fee Collection</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border, #e5e7eb)" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}
                  contentStyle={{ borderRadius: 8, fontSize: 13 }}
                />
                <Legend />
                <Bar dataKey="Paid" fill="#22c55e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Balance" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Recent payments */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Recent Payments</CardTitle>
            <button
              className="text-sm text-primary hover:underline"
              onClick={() => navigate('/fees/payments')}
            >
              View all
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {stats.recentPayments.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">No payments yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Receipt</th>
                    <th className="px-3 py-2 text-left font-medium">Student</th>
                    <th className="px-3 py-2 text-left font-medium">Class</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                    <th className="px-3 py-2 text-left font-medium">Mode</th>
                    <th className="px-3 py-2 text-left font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentPayments.map((p) => (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="px-3 py-2 font-mono text-xs flex items-center gap-1">
                        <Receipt className="h-3.5 w-3.5 text-muted-foreground" />
                        {p.receiptNo}
                      </td>
                      <td className="px-3 py-2">{p.student.name}</td>
                      <td className="px-3 py-2">{p.student.class.name}</td>
                      <td className="px-3 py-2 text-right font-medium">₹{Number(p.totalAmount).toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2">
                        <Badge variant="secondary">{MODE_LABELS[p.paymentMode]}</Badge>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {new Date(p.paymentDate).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Announcements */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Megaphone className="h-4 w-4" />
              Announcements
            </CardTitle>
            <button
              className="text-sm text-primary hover:underline"
              onClick={() => navigate('/announcements')}
            >
              View all
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {announcements.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">No announcements yet.</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div key={a.id} className="rounded-lg border px-4 py-3">
                  <h4 className="font-medium text-sm">{a.title}</h4>
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{a.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
