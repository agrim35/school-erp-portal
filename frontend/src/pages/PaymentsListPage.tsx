import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Eye, Receipt, Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getPayments, getPaymentDetail, downloadReceipt } from '@/services/feeService'
import { getClasses } from '@/services/studentService'
import type { Payment, SchoolClass, Pagination } from '@/types'

const MODE_LABELS: Record<string, string> = {
  CASH: 'Cash',
  ONLINE: 'Online',
  CHEQUE: 'Cheque',
  BANK_TRANSFER: 'Bank Transfer',
}

export default function PaymentsListPage() {
  const navigate = useNavigate()
  const [payments, setPayments] = useState<Payment[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [classFilter, setClassFilter] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<Payment | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    getClasses().then(setClasses).catch(console.error)
  }, [])

  useEffect(() => {
    fetchPayments()
  }, [page, classFilter])

  async function fetchPayments() {
    setLoading(true)
    try {
      const data = await getPayments({ page, limit: 15, classId: classFilter || undefined })
      setPayments(data.payments)
      setPagination(data.pagination)
    } catch (err) {
      console.error('Fetch payments error:', err)
    } finally {
      setLoading(false)
    }
  }

  async function viewDetail(id: string) {
    setLoadingDetail(true)
    try {
      const p = await getPaymentDetail(id)
      setDetail(p)
    } catch (err) {
      console.error('Payment detail error:', err)
    } finally {
      setLoadingDetail(false)
    }
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" onClick={() => navigate('/fees')}>
        <ArrowLeft className="h-4 w-4" />
        Back to Fees
      </Button>

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Payment History</h2>
        <div className="flex items-center gap-3">
          <Select
            className="w-44"
            value={classFilter}
            onChange={(e) => { setClassFilter(e.target.value); setPage(1) }}
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>
      </div>

      {detail && (
        <Card>
          <CardContent className="py-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                {detail.receiptNo}
              </h3>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={downloading}
                  onClick={async () => {
                    setDownloading(true)
                    try { await downloadReceipt(detail.id) } catch (err) { console.error('Download error:', err) }
                    finally { setDownloading(false) }
                  }}
                >
                  {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  Receipt PDF
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setDetail(null)}>Close</Button>
              </div>
            </div>
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <div><span className="text-muted-foreground">Student:</span> {detail.student.name} ({detail.student.admissionNo})</div>
              <div><span className="text-muted-foreground">Class:</span> {detail.student.class.name}</div>
              <div><span className="text-muted-foreground">Mode:</span> {MODE_LABELS[detail.paymentMode]}</div>
              <div><span className="text-muted-foreground">Period:</span> {detail.forPeriod}</div>
              <div><span className="text-muted-foreground">Date:</span> {new Date(detail.paymentDate).toLocaleDateString('en-IN')}</div>
              <div><span className="text-muted-foreground">Collected by:</span> {detail.createdBy.name}</div>
              {detail.remarks && <div className="sm:col-span-2"><span className="text-muted-foreground">Remarks:</span> {detail.remarks}</div>}
            </div>
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">Fee Head</th>
                    <th className="px-4 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.items.map((item) => (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="px-4 py-2">{item.feeHead.name}</td>
                      <td className="px-4 py-2 text-right">₹{Number(item.amount).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t bg-muted/30">
                  <tr>
                    <td className="px-4 py-2 font-semibold">Total</td>
                    <td className="px-4 py-2 text-right font-semibold">₹{Number(detail.totalAmount).toLocaleString('en-IN')}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : payments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No payments recorded yet.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Receipt</th>
                  <th className="px-4 py-2 text-left font-medium">Student</th>
                  <th className="px-4 py-2 text-left font-medium">Class</th>
                  <th className="px-4 py-2 text-right font-medium">Amount</th>
                  <th className="px-4 py-2 text-left font-medium">Mode</th>
                  <th className="px-4 py-2 text-left font-medium">Period</th>
                  <th className="px-4 py-2 text-left font-medium">Date</th>
                  <th className="px-4 py-2 text-center font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-2 font-mono text-xs">{p.receiptNo}</td>
                    <td className="px-4 py-2">
                      <div className="font-medium">{p.student.name}</div>
                      <div className="text-xs text-muted-foreground">{p.student.admissionNo}</div>
                    </td>
                    <td className="px-4 py-2">{p.student.class.name}</td>
                    <td className="px-4 py-2 text-right font-medium">₹{Number(p.totalAmount).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-2">
                      <Badge variant="secondary">{MODE_LABELS[p.paymentMode]}</Badge>
                    </td>
                    <td className="px-4 py-2">{p.forPeriod}</td>
                    <td className="px-4 py-2">{new Date(p.paymentDate).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-2 text-center">
                      <Button variant="ghost" size="sm" onClick={() => viewDetail(p.id)} disabled={loadingDetail}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
