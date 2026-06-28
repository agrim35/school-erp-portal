import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import {
  getStudent,
  createStudent,
  updateStudent,
  getClasses,
  getTransportZones,
  getAcademicYears,
} from '@/services/studentService'
import type { SchoolClass, TransportZone, AcademicYear } from '@/types'

const studentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  fatherName: z.string().min(1, "Father's name is required"),
  motherName: z.string().optional(),
  dob: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], { required_error: 'Gender is required' }),
  phone: z.string().min(10, 'Enter a valid phone number'),
  address: z.string().min(1, 'Address is required'),
  classId: z.string().min(1, 'Class is required'),
  academicYearId: z.string().min(1, 'Academic year is required'),
  transportZoneId: z.string().optional(),
  admissionNo: z.string().optional(),
})

type StudentForm = z.infer<typeof studentSchema>

export default function StudentFormPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEditing = Boolean(id)

  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [zones, setZones] = useState<TransportZone[]>([])
  const [years, setYears] = useState<AcademicYear[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StudentForm>({
    resolver: zodResolver(studentSchema),
  })

  useEffect(() => {
    async function loadLookups() {
      try {
        const [cls, tz, ay] = await Promise.all([
          getClasses(),
          getTransportZones(),
          getAcademicYears(),
        ])
        setClasses(cls)
        setZones(tz)
        setYears(ay)

        if (id) {
          const student = await getStudent(id)
          reset({
            name: student.name,
            fatherName: student.fatherName,
            motherName: student.motherName || '',
            dob: student.dob.split('T')[0],
            gender: student.gender,
            phone: student.phone,
            address: student.address,
            classId: student.classId,
            academicYearId: student.academicYearId,
            transportZoneId: student.transportZoneId || '',
            admissionNo: student.admissionNo,
          })
        } else {
          const activeYear = ay.find((y) => y.isActive)
          if (activeYear) {
            reset({ academicYearId: activeYear.id })
          }
        }
      } catch (err) {
        console.error('Failed to load form data:', err)
        setError('Failed to load form data')
      } finally {
        setLoadingData(false)
      }
    }
    loadLookups()
  }, [id, reset])

  async function onSubmit(data: StudentForm) {
    setError('')
    try {
      const payload = {
        ...data,
        transportZoneId: data.transportZoneId || undefined,
        admissionNo: data.admissionNo || undefined,
        motherName: data.motherName || undefined,
      }

      if (isEditing && id) {
        await updateStudent(id, payload)
      } else {
        await createStudent(payload)
      }
      navigate('/students')
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to save student'
      setError(msg)
    }
  }

  if (loadingData) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Button variant="ghost" onClick={() => navigate('/students')}>
        <ArrowLeft className="h-4 w-4" />
        Back to Students
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{isEditing ? 'Edit Student' : 'Add New Student'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Student Name *</Label>
                <Input id="name" placeholder="Full name" {...register('name')} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="admissionNo">Admission No</Label>
                <Input
                  id="admissionNo"
                  placeholder="Auto-generated if empty"
                  {...register('admissionNo')}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fatherName">Father&apos;s Name *</Label>
                <Input id="fatherName" {...register('fatherName')} />
                {errors.fatherName && <p className="text-xs text-destructive">{errors.fatherName.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="motherName">Mother&apos;s Name</Label>
                <Input id="motherName" {...register('motherName')} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="dob">Date of Birth *</Label>
                <Input id="dob" type="date" {...register('dob')} />
                {errors.dob && <p className="text-xs text-destructive">{errors.dob.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender">Gender *</Label>
                <Select id="gender" {...register('gender')}>
                  <option value="">Select</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </Select>
                {errors.gender && <p className="text-xs text-destructive">{errors.gender.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input id="phone" type="tel" placeholder="Parent phone" {...register('phone')} />
                {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address *</Label>
              <Input id="address" placeholder="Full address" {...register('address')} />
              {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="classId">Class *</Label>
                <Select id="classId" {...register('classId')}>
                  <option value="">Select class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </Select>
                {errors.classId && <p className="text-xs text-destructive">{errors.classId.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="academicYearId">Academic Year *</Label>
                <Select id="academicYearId" {...register('academicYearId')}>
                  <option value="">Select year</option>
                  {years.map((yr) => (
                    <option key={yr.id} value={yr.id}>
                      {yr.name} {yr.isActive ? '(Current)' : ''}
                    </option>
                  ))}
                </Select>
                {errors.academicYearId && <p className="text-xs text-destructive">{errors.academicYearId.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="transportZoneId">Transport Zone</Label>
                <Select id="transportZoneId" {...register('transportZoneId')}>
                  <option value="">No transport</option>
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name} ({zone.distanceRange})
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditing ? 'Update Student' : 'Add Student'}
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate('/students')}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
