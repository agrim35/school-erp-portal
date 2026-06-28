import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Save, CheckCircle2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getFeeStructure, setFeeStructure, getFeeHeads } from '@/services/feeService'
import { getClasses, getAcademicYears } from '@/services/studentService'
import type { SchoolClass, AcademicYear, FeeHead, FeeFrequency, FeeStructureEntry } from '@/types'

interface CellData {
  amount: string
  frequency: FeeFrequency
}

type GridData = Record<string, Record<string, CellData>>

export default function FeeStructurePage() {
  const navigate = useNavigate()

  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [feeHeads, setFeeHeads] = useState<FeeHead[]>([])
  const [years, setYears] = useState<AcademicYear[]>([])
  const [selectedYear, setSelectedYear] = useState('')
  const [grid, setGrid] = useState<GridData>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const [cls, heads, ay] = await Promise.all([
          getClasses(),
          getFeeHeads(),
          getAcademicYears(),
        ])
        setClasses(cls)
        setFeeHeads(heads)
        setYears(ay)

        const activeYear = ay.find((y) => y.isActive)
        if (activeYear) {
          setSelectedYear(activeYear.id)
        }
      } catch (err) {
        console.error('Load error:', err)
        setError('Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  useEffect(() => {
    if (!selectedYear) return
    loadStructure(selectedYear)
  }, [selectedYear])

  async function loadStructure(yearId: string) {
    try {
      const structures = await getFeeStructure(yearId)
      const newGrid: GridData = {}
      for (const s of structures) {
        const classId = s.class.id
        const headId = s.feeHead.id
        if (!newGrid[classId]) newGrid[classId] = {}
        newGrid[classId][headId] = {
          amount: parseFloat(s.amount).toString(),
          frequency: s.frequency,
        }
      }
      setGrid(newGrid)
    } catch (err) {
      console.error('Load structure error:', err)
    }
  }

  function getCellData(classId: string, headId: string): CellData {
    return grid[classId]?.[headId] || { amount: '', frequency: 'MONTHLY' }
  }

  function updateCell(classId: string, headId: string, field: 'amount' | 'frequency', value: string) {
    setSaved(false)
    setGrid((prev) => {
      const next = { ...prev }
      if (!next[classId]) next[classId] = {}
      const existing = next[classId][headId] || { amount: '', frequency: 'MONTHLY' as FeeFrequency }
      next[classId] = {
        ...next[classId],
        [headId]: { ...existing, [field]: value },
      }
      return next
    })
  }

  async function handleSave() {
    setError('')
    setSaving(true)
    setSaved(false)

    const entries: FeeStructureEntry[] = []
    for (const classId of Object.keys(grid)) {
      for (const headId of Object.keys(grid[classId])) {
        const cell = grid[classId][headId]
        const amount = parseFloat(cell.amount)
        if (isNaN(amount) || amount < 0) continue
        entries.push({
          feeHeadId: headId,
          classId,
          academicYearId: selectedYear,
          amount,
          frequency: cell.frequency,
        })
      }
    }

    if (entries.length === 0) {
      setError('No valid entries to save. Enter amounts first.')
      setSaving(false)
      return
    }

    try {
      await setFeeStructure(entries)
      setSaved(true)
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to save'
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/fees')}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <h2 className="text-2xl font-bold">Fee Structure Setup</h2>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Set Fee Amounts per Class</CardTitle>
              <CardDescription>
                Enter the fee amount for each class and fee head. Only the Principal can modify this.
              </CardDescription>
            </div>
            <Select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-48"
            >
              {years.map((yr) => (
                <option key={yr.id} value={yr.id}>
                  {yr.name} {yr.isActive ? '(Current)' : ''}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          {saved && (
            <div className="flex items-center gap-2 rounded-md bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
              <CheckCircle2 className="h-4 w-4" />
              Fee structure saved successfully.
            </div>
          )}

          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="sticky left-0 bg-muted/50 px-4 py-3 text-left font-medium min-w-[120px]">
                    Class
                  </th>
                  {feeHeads.map((head) => (
                    <th key={head.id} className="px-3 py-3 text-center font-medium min-w-[160px]">
                      <div>{head.name}</div>
                      <div className="text-xs font-normal text-muted-foreground">
                        {head.description}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {classes.map((cls) => (
                  <tr key={cls.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="sticky left-0 bg-background px-4 py-2 font-medium">
                      <Badge variant="secondary">{cls.name}</Badge>
                    </td>
                    {feeHeads.map((head) => {
                      const cell = getCellData(cls.id, head.id)
                      return (
                        <td key={head.id} className="px-2 py-2">
                          <div className="flex flex-col gap-1">
                            <div className="relative">
                              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">₹</span>
                              <Input
                                type="number"
                                min="0"
                                step="1"
                                placeholder="0"
                                className="h-8 pl-6 text-right text-sm"
                                value={cell.amount}
                                onChange={(e) => updateCell(cls.id, head.id, 'amount', e.target.value)}
                              />
                            </div>
                            <Select
                              className="h-7 text-xs"
                              value={cell.frequency}
                              onChange={(e) => updateCell(cls.id, head.id, 'frequency', e.target.value)}
                            >
                              <option value="MONTHLY">Monthly</option>
                              <option value="TERMLY">Termly</option>
                              <option value="ANNUAL">Annual</option>
                              <option value="ONCE">Once</option>
                            </Select>
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save Fee Structure'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
