import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import ProtectedRoute from '@/components/ProtectedRoute'
import AdminLayout from '@/layouts/AdminLayout'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import StudentsPage from '@/pages/StudentsPage'
import StudentFormPage from '@/pages/StudentFormPage'
import ImportStudentsPage from '@/pages/ImportStudentsPage'
import FeesPage from '@/pages/FeesPage'
import FeeStructurePage from '@/pages/FeeStructurePage'
import RecordPaymentPage from '@/pages/RecordPaymentPage'
import PaymentsListPage from '@/pages/PaymentsListPage'
import DefaultersPage from '@/pages/DefaultersPage'
import AnnouncementsPage from '@/pages/AnnouncementsPage'

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate)

  useEffect(() => {
    hydrate()
  }, [hydrate])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/students/new" element={<StudentFormPage />} />
            <Route path="/students/:id/edit" element={<StudentFormPage />} />
            <Route path="/students/import" element={<ImportStudentsPage />} />
            <Route path="/fees" element={<FeesPage />} />
            <Route element={<ProtectedRoute allowedRoles={['PRINCIPAL']} />}>
              <Route path="/fees/structure" element={<FeeStructurePage />} />
            </Route>
            <Route path="/fees/record-payment" element={<RecordPaymentPage />} />
            <Route path="/fees/payments" element={<PaymentsListPage />} />
            <Route path="/fees/defaulters" element={<DefaultersPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
