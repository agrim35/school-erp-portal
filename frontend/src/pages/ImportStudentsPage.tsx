import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import {
  ArrowLeft,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { importStudentsFile, type ImportResult } from '@/services/importService'

interface PreviewRow {
  [key: string]: string | number | undefined
}

export default function ImportStudentsPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<PreviewRow[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState('')

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (!selected) return

    setFile(selected)
    setResult(null)
    setError('')

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target!.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json<PreviewRow>(sheet)

        if (rows.length === 0) {
          setError('The file has no data rows')
          setPreview([])
          setHeaders([])
          return
        }

        setHeaders(Object.keys(rows[0]))
        setPreview(rows.slice(0, 20))
      } catch {
        setError('Failed to parse the file. Make sure it is a valid .xlsx file.')
        setPreview([])
        setHeaders([])
      }
    }
    reader.readAsArrayBuffer(selected)
  }

  function clearFile() {
    setFile(null)
    setPreview([])
    setHeaders([])
    setResult(null)
    setError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleImport() {
    if (!file) return
    setImporting(true)
    setError('')
    try {
      const res = await importStudentsFile(file)
      setResult(res)
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Import failed'
      setError(msg)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Button variant="ghost" onClick={() => navigate('/students')}>
        <ArrowLeft className="h-4 w-4" />
        Back to Students
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Import Students from Excel
          </CardTitle>
          <CardDescription>
            Upload an .xlsx file with columns: name, fatherName, motherName, dob, gender, phone, address, class, transportZone (optional), admissionNo (optional)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!result && (
            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4" />
                {file ? 'Change File' : 'Select File'}
              </Button>
              {file && (
                <div className="flex items-center gap-2 text-sm">
                  <FileSpreadsheet className="h-4 w-4 text-green-600" />
                  <span>{file.name}</span>
                  <Badge variant="secondary">{preview.length}+ rows</Badge>
                  <button onClick={clearFile} className="text-muted-foreground hover:text-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {preview.length > 0 && !result && (
            <>
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="border-b bg-muted/50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-xs">#</th>
                      {headers.map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium text-xs">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="px-3 py-2 text-xs text-muted-foreground">{i + 1}</td>
                        {headers.map((h) => (
                          <td key={h} className="px-3 py-2 text-xs max-w-[200px] truncate">
                            {row[h]?.toString() || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.length >= 20 && (
                <p className="text-xs text-muted-foreground">Showing first 20 rows as preview.</p>
              )}

              <Button onClick={handleImport} disabled={importing}>
                {importing && <Loader2 className="h-4 w-4 animate-spin" />}
                {importing ? 'Importing...' : 'Import All Rows'}
              </Button>
            </>
          )}

          {result && (
            <div className="space-y-3">
              <div className="flex items-start gap-2 rounded-md bg-green-50 px-4 py-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-medium">Import complete</p>
                  <p>{result.imported} of {result.totalRows} students imported successfully.</p>
                  {result.skippedWithErrors > 0 && (
                    <p>{result.skippedWithErrors} rows skipped due to errors.</p>
                  )}
                </div>
              </div>

              {result.errors && result.errors.length > 0 && (
                <div className="rounded-lg border p-3 space-y-1">
                  <p className="text-sm font-medium text-destructive">Errors:</p>
                  {result.errors.map((err, i) => (
                    <p key={i} className="text-xs text-muted-foreground">{err}</p>
                  ))}
                </div>
              )}

              <div className="flex gap-3">
                <Button onClick={() => navigate('/students')}>View Students</Button>
                <Button variant="outline" onClick={clearFile}>Import Another File</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Expected File Format</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-xs">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-3 py-2 text-left">name *</th>
                  <th className="px-3 py-2 text-left">fatherName *</th>
                  <th className="px-3 py-2 text-left">motherName</th>
                  <th className="px-3 py-2 text-left">dob *</th>
                  <th className="px-3 py-2 text-left">gender *</th>
                  <th className="px-3 py-2 text-left">phone *</th>
                  <th className="px-3 py-2 text-left">address *</th>
                  <th className="px-3 py-2 text-left">class *</th>
                  <th className="px-3 py-2 text-left">transportZone</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-3 py-2">Rahul Sharma</td>
                  <td className="px-3 py-2">Rajesh Sharma</td>
                  <td className="px-3 py-2">Meera Sharma</td>
                  <td className="px-3 py-2">2015-05-10</td>
                  <td className="px-3 py-2">Male</td>
                  <td className="px-3 py-2">9876543210</td>
                  <td className="px-3 py-2">Shimla, HP</td>
                  <td className="px-3 py-2">Class 5</td>
                  <td className="px-3 py-2">Zone A</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            * = required. Class names must match exactly (Nursery, LKG, UKG, Class 1–12). Gender accepts Male/Female/Other or M/F/O.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
