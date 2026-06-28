import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, AlertTriangle, IndianRupee } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { getDefaulters } from '@/services/feeService'
import { getClasses } from '@/services/studentService'
import type { Defaulter, SchoolClass } from '@/types'

export default function DefaultersPage() {
  const navigate = useNavigate()
  const [defaulters, setDefaulters] = useState<Defaulter[]>([])
  const [totalOutstanding, setTotalOutstanding] = useState(0)
  const [loading, setLoading] = useState(true)
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [classFilter, setClassFilter] = useState('')

  useEffect(() => {
    getClasses().then(setClasses).catch(console.error)
  }, [])

  useEffect(() => {
    fetchDefaulters()
  }, [classFilter])

  async function fetchDefaulters() {
    setLoading(true)
    try {
      const data = await getDefaulters(classFilter || undefined)
      setDefaulters(data.defaulters)
      setTotalOutstanding(data.totalOutstanding)
    } catch (err) {
      console.error('Fetch defaulters error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" onClick={() => navigate('/fees')}>
        <ArrowLeft className="h-4 w-4" />
        Back to Fees
      </Button>

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Fee Defaulters</h2>
        <Select
          className="w-44"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </div>

      {!loading && defaulters.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <AlertTriangle className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{defaulters.length}</p>
                <p className="text-sm text-muted-foreground">Students with dues</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <IndianRupee className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">₹{totalOutstanding.toLocaleString('en-IN')}</p>
                <p className="text-sm text-muted-foreground">Total outstanding</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : defaulters.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-center text-green-700">All Clear!</CardTitle>
          </CardHeader>
          <CardContent className="text-center text-muted-foreground pb-6">
            No fee defaulters found. All students are up to date.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium">#</th>
                <th className="px-4 py-2 text-left font-medium">Student</th>
                <th className="px-4 py-2 text-left font-medium">Class</th>
                <th className="px-4 py-2 text-left font-medium">Phone</th>
                <th className="px-4 py-2 text-right font-medium">Total Due</th>
                <th className="px-4 py-2 text-right font-medium">Paid</th>
                <th className="px-4 py-2 text-right font-medium">Balance</th>
                <th className="px-4 py-2 text-center font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {defaulters.map((d, idx) => (
                <tr key={d.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2 text-muted-foreground">{idx + 1}</td>
                  <td className="px-4 py-2">
                    <div className="font-medium">{d.name}</div>
                    <div className="text-xs text-muted-foreground">{d.admissionNo}</div>
                  </td>
                  <td className="px-4 py-2">{d.className}</td>
                  <td className="px-4 py-2 font-mono text-xs">{d.phone}</td>
                  <td className="px-4 py-2 text-right">₹{d.totalDue.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-2 text-right text-green-700 dark:text-green-400">
                    ₹{d.totalPaid.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-2 text-right text-red-600 dark:text-red-400 font-semibold">
                    ₹{d.balance.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/fees/record-payment?studentId=${d.id}`)}
                    >
                      Collect
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
