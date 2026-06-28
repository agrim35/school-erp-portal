import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Search, CheckCircle2, IndianRupee, Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getStudents, getStudent } from '@/services/studentService'
import { getStudentFeeStatus, recordPayment, downloadReceipt, createRazorpayOrder, verifyRazorpayPayment } from '@/services/feeService'
import type { Student, StudentFeeStatus, PaymentMode } from '@/types'

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void }
  }
}

const MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
]

export default function RecordPaymentPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preSelectedStudentId = searchParams.get('studentId') || ''

  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<Student[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [feeStatus, setFeeStatus] = useState<StudentFeeStatus | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(false)

  const [paymentAmounts, setPaymentAmounts] = useState<Record<string, string>>({})
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH')
  const [forPeriod, setForPeriod] = useState('')
  const [remarks, setRemarks] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState<string | null>(null)
  const [lastPaymentId, setLastPaymentId] = useState<string | null>(null)
  const [downloadingReceipt, setDownloadingReceipt] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (preSelectedStudentId) {
      loadStudentById(preSelectedStudentId)
    }
  }, [preSelectedStudentId])

  async function loadStudentById(id: string) {
    try {
      const student = await getStudent(id)
      selectStudent(student)
    } catch { /* ignore */ }
  }

  async function handleSearch() {
    if (!searchTerm.trim()) return
    setSearching(true)
    setSearchResults([])
    try {
      const data = await getStudents({ search: searchTerm, limit: 10 })
      setSearchResults(data.students)
    } catch (err) {
      console.error('Search error:', err)
    } finally {
      setSearching(false)
    }
  }

  async function selectStudent(student: Student) {
    setSelectedStudent(student)
    setSearchResults([])
    setSearchTerm('')
    setSuccess(null)
    setError('')
    setPaymentAmounts({})
    setLoadingStatus(true)
    try {
      const status = await getStudentFeeStatus(student.id)
      setFeeStatus(status)
    } catch (err) {
      console.error('Fee status error:', err)
      setError('Failed to load fee status for this student')
    } finally {
      setLoadingStatus(false)
    }
  }

  function updateAmount(feeHeadId: string, value: string) {
    setPaymentAmounts((prev) => ({ ...prev, [feeHeadId]: value }))
  }

  function fillAllBalances() {
    if (!feeStatus) return
    const amounts: Record<string, string> = {}
    for (const item of feeStatus.feeStatus) {
      if (item.balance > 0) {
        amounts[item.feeHeadId] = item.balance.toString()
      }
    }
    setPaymentAmounts(amounts)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess(null)

    if (!selectedStudent || !feeStatus) return
    if (!forPeriod) {
      setError('Select the period this payment is for')
      return
    }

    const items = Object.entries(paymentAmounts)
      .filter(([, val]) => parseFloat(val) > 0)
      .map(([feeHeadId, val]) => ({ feeHeadId, amount: parseFloat(val) }))

    if (items.length === 0) {
      setError('Enter at least one fee amount')
      return
    }

    setSubmitting(true)
    try {
      const payment = await recordPayment({
        studentId: selectedStudent.id,
        paymentMode,
        forPeriod,
        remarks: remarks || undefined,
        items,
      })
      setSuccess(`Payment recorded — Receipt: ${payment.receiptNo}`)
      setLastPaymentId(payment.id)
      setPaymentAmounts({})
      const status = await getStudentFeeStatus(selectedStudent.id)
      setFeeStatus(status)
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to record payment'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleOnlinePayment() {
    if (!selectedStudent || !feeStatus || !forPeriod) return

    const items = Object.entries(paymentAmounts)
      .filter(([, val]) => parseFloat(val) > 0)
      .map(([feeHeadId, val]) => ({ feeHeadId, amount: parseFloat(val) }))

    if (items.length === 0) {
      setError('Enter at least one fee amount')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess(null)

    try {
      const total = items.reduce((s, i) => s + i.amount, 0)
      const order = await createRazorpayOrder({
        studentId: selectedStudent.id,
        amount: total,
        items,
        forPeriod,
        remarks: remarks || undefined,
      })

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'School ERP',
        description: `Fee payment for ${selectedStudent.name}`,
        order_id: order.orderId,
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const payment = await verifyRazorpayPayment({
              ...response,
              studentId: selectedStudent.id,
              forPeriod,
              remarks: remarks || undefined,
              items,
            })
            setSuccess(`Online payment successful — Receipt: ${payment.receiptNo}`)
            setLastPaymentId(payment.id)
            setPaymentAmounts({})
            const status = await getStudentFeeStatus(selectedStudent.id)
            setFeeStatus(status)
          } catch {
            setError('Payment verification failed. Contact admin.')
          }
          setSubmitting(false)
        },
        modal: {
          ondismiss: () => setSubmitting(false),
        },
        prefill: {
          contact: selectedStudent.phone,
        },
        theme: { color: '#1a1a1a' },
      }

      if (!window.Razorpay) {
        const script = document.createElement('script')
        script.src = 'https://checkout.razorpay.com/v1/checkout.js'
        script.onload = () => new window.Razorpay(options).open()
        script.onerror = () => { setError('Failed to load Razorpay. Check your internet.'); setSubmitting(false) }
        document.body.appendChild(script)
      } else {
        new window.Razorpay(options).open()
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to create payment order'
      setError(msg)
      setSubmitting(false)
    }
  }

  const totalEntered = Object.values(paymentAmounts).reduce(
    (sum, val) => sum + (parseFloat(val) || 0), 0
  )

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Button variant="ghost" onClick={() => navigate('/fees')}>
        <ArrowLeft className="h-4 w-4" />
        Back to Fees
      </Button>

      <h2 className="text-2xl font-bold">Record Payment</h2>

      {!selectedStudent && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Find Student</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, admission no, phone..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <Button onClick={handleSearch} disabled={searching}>
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Search'}
              </Button>
            </div>

            {searchResults.length > 0 && (
              <div className="rounded-lg border divide-y">
                {searchResults.map((student) => (
                  <button
                    key={student.id}
                    className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-muted/50"
                    onClick={() => selectStudent(student)}
                  >
                    <div>
                      <p className="font-medium">{student.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {student.admissionNo} · {student.class.name} · {student.phone}
                      </p>
                    </div>
                    <Badge variant="secondary">{student.class.name}</Badge>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {selectedStudent && (
        <>
          <Card>
            <CardContent className="flex items-center justify-between py-4">
              <div>
                <p className="font-semibold text-lg">{selectedStudent.name}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedStudent.admissionNo} · {selectedStudent.class.name} · {selectedStudent.phone}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => { setSelectedStudent(null); setFeeStatus(null) }}>
                Change Student
              </Button>
            </CardContent>
          </Card>

          {loadingStatus ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : feeStatus && (
            <form onSubmit={handleSubmit}>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Fee Breakdown</CardTitle>
                    <Button type="button" variant="outline" size="sm" onClick={fillAllBalances}>
                      Fill All Balances
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {error && (
                    <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
                  )}
                  {success && (
                    <div className="flex items-center justify-between rounded-md bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        {success}
                      </span>
                      {lastPaymentId && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={downloadingReceipt}
                          onClick={async () => {
                            setDownloadingReceipt(true)
                            try { await downloadReceipt(lastPaymentId) } catch { /* ignore */ }
                            finally { setDownloadingReceipt(false) }
                          }}
                        >
                          {downloadingReceipt ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                          Download Receipt
                        </Button>
                      )}
                    </div>
                  )}

                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead className="border-b bg-muted/50">
                        <tr>
                          <th className="px-4 py-2 text-left font-medium">Fee Head</th>
                          <th className="px-4 py-2 text-right font-medium">Due</th>
                          <th className="px-4 py-2 text-right font-medium">Paid</th>
                          <th className="px-4 py-2 text-right font-medium">Balance</th>
                          <th className="px-4 py-2 text-right font-medium">Pay Now</th>
                        </tr>
                      </thead>
                      <tbody>
                        {feeStatus.feeStatus.map((item) => (
                          <tr key={item.feeHeadId} className="border-b last:border-0">
                            <td className="px-4 py-2 font-medium">
                              {item.feeHeadName}
                              <span className="ml-2 text-xs text-muted-foreground">({item.frequency})</span>
                            </td>
                            <td className="px-4 py-2 text-right">₹{item.structureAmount.toLocaleString('en-IN')}</td>
                            <td className="px-4 py-2 text-right text-green-700 dark:text-green-400">
                              ₹{item.totalPaid.toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-2 text-right">
                              {item.balance > 0 ? (
                                <span className="text-red-600 dark:text-red-400 font-medium">
                                  ₹{item.balance.toLocaleString('en-IN')}
                                </span>
                              ) : (
                                <Badge variant="secondary" className="text-green-700">Paid</Badge>
                              )}
                            </td>
                            <td className="px-4 py-2 text-right w-32">
                              {item.balance > 0 && (
                                <Input
                                  type="number"
                                  min="0"
                                  max={item.balance}
                                  step="1"
                                  placeholder="0"
                                  className="h-8 text-right text-sm w-28 ml-auto"
                                  value={paymentAmounts[item.feeHeadId] || ''}
                                  onChange={(e) => updateAmount(item.feeHeadId, e.target.value)}
                                />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t bg-muted/30">
                        <tr>
                          <td className="px-4 py-2 font-semibold">Total</td>
                          <td className="px-4 py-2 text-right font-semibold">
                            ₹{feeStatus.totalDue.toLocaleString('en-IN')}
                          </td>
                          <td className="px-4 py-2 text-right font-semibold text-green-700 dark:text-green-400">
                            ₹{feeStatus.totalPaid.toLocaleString('en-IN')}
                          </td>
                          <td className="px-4 py-2 text-right font-semibold text-red-600 dark:text-red-400">
                            ₹{feeStatus.totalBalance.toLocaleString('en-IN')}
                          </td>
                          <td className="px-4 py-2 text-right font-semibold">
                            {totalEntered > 0 && (
                              <span className="flex items-center justify-end gap-1">
                                <IndianRupee className="h-3.5 w-3.5" />
                                {totalEntered.toLocaleString('en-IN')}
                              </span>
                            )}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <Label>Payment Mode *</Label>
                      <Select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}>
                        <option value="CASH">Cash</option>
                        <option value="ONLINE">Online</option>
                        <option value="CHEQUE">Cheque</option>
                        <option value="BANK_TRANSFER">Bank Transfer</option>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>For Period *</Label>
                      <Select value={forPeriod} onChange={(e) => setForPeriod(e.target.value)}>
                        <option value="">Select month</option>
                        {MONTHS.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                        <option value="Full Year">Full Year</option>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Remarks</Label>
                      <Input
                        placeholder="Optional notes"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    {paymentMode !== 'ONLINE' ? (
                      <Button type="submit" disabled={submitting || totalEntered === 0}>
                        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                        {submitting ? 'Recording...' : `Record Payment — ₹${totalEntered.toLocaleString('en-IN')}`}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled={submitting || totalEntered === 0 || !forPeriod}
                        onClick={handleOnlinePayment}
                      >
                        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                        {submitting ? 'Processing...' : `Pay Online — ₹${totalEntered.toLocaleString('en-IN')}`}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </form>
          )}
        </>
      )}
    </div>
  )
}
