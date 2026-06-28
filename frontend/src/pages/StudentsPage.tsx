import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileSpreadsheet,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { getStudents, getClasses, deleteStudent } from '@/services/studentService'
import { useAuthStore } from '@/store/authStore'
import type { Student, SchoolClass, Pagination } from '@/types'

export default function StudentsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const user = useAuthStore((s) => s.user)

  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1, limit: 20, total: 0, totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [classFilter, setClassFilter] = useState(searchParams.get('classId') || '')

  const fetchStudents = useCallback(async (page = 1) => {
    setLoading(true)
    try {
      const data = await getStudents({
        page,
        limit: 20,
        classId: classFilter || undefined,
        search: search || undefined,
      })
      setStudents(data.students)
      setPagination(data.pagination)
    } catch (err) {
      console.error('Failed to fetch students:', err)
    } finally {
      setLoading(false)
    }
  }, [classFilter, search])

  useEffect(() => {
    getClasses().then(setClasses).catch(console.error)
  }, [])

  useEffect(() => {
    fetchStudents(1)
  }, [fetchStudents])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const params: Record<string, string> = {}
    if (search) params.search = search
    if (classFilter) params.classId = classFilter
    setSearchParams(params)
    fetchStudents(1)
  }

  function handleClassChange(value: string) {
    setClassFilter(value)
    const params: Record<string, string> = {}
    if (search) params.search = search
    if (value) params.classId = value
    setSearchParams(params)
  }

  async function handleDelete(student: Student) {
    if (!confirm(`Deactivate ${student.name} (${student.admissionNo})?`)) return
    try {
      await deleteStudent(student.id)
      fetchStudents(pagination.page)
    } catch (err) {
      console.error('Failed to delete student:', err)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold">Students</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/students/import')}>
            <FileSpreadsheet className="h-4 w-4" />
            Import Excel
          </Button>
          <Button onClick={() => navigate('/students/new')}>
            <Plus className="h-4 w-4" />
            Add Student
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, admission no, father's name, phone..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary">Search</Button>
        </form>

        <Select
          value={classFilter}
          onChange={(e) => handleClassChange(e.target.value)}
          className="w-full sm:w-48"
        >
          <option value="">All Classes</option>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>{cls.name}</option>
          ))}
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : students.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          {search || classFilter
            ? 'No students found matching your filters.'
            : 'No students yet. Click "Add Student" to get started.'}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Adm No</th>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Father&apos;s Name</th>
                  <th className="px-4 py-3 text-left font-medium">Class</th>
                  <th className="px-4 py-3 text-left font-medium">Phone</th>
                  <th className="px-4 py-3 text-left font-medium">Transport</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{student.admissionNo}</td>
                    <td className="px-4 py-3 font-medium">{student.name}</td>
                    <td className="px-4 py-3">{student.fatherName}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{student.class.name}</Badge>
                    </td>
                    <td className="px-4 py-3">{student.phone}</td>
                    <td className="px-4 py-3">
                      {student.transportZone ? (
                        <Badge variant="outline">{student.transportZone.name}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => navigate(`/students/${student.id}/edit`)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {user?.role === 'PRINCIPAL' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(student)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {(pagination.page - 1) * pagination.limit + 1}–
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
              {pagination.total} students
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchStudents(pagination.page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchStudents(pagination.page + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
