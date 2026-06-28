import { useNavigate } from 'react-router-dom'
import { Settings2, CreditCard, AlertTriangle, ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { useAuthStore } from '@/store/authStore'

export default function FeesPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Fee Management</h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {user?.role === 'PRINCIPAL' && (
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/fees/structure')}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Settings2 className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-base">Fee Structure</CardTitle>
                  <CardDescription>Set fee amounts per class</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" className="w-full">Configure</Button>
            </CardContent>
          </Card>
        )}

        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/fees/record-payment')}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-950">
                <CreditCard className="h-5 w-5 text-green-700 dark:text-green-400" />
              </div>
              <div>
                <CardTitle className="text-base">Record Payment</CardTitle>
                <CardDescription>Collect fees from students</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" className="w-full">Record</Button>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/fees/payments')}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-950">
                <ClipboardList className="h-5 w-5 text-blue-700 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-base">Payment History</CardTitle>
                <CardDescription>View all collected payments</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" className="w-full">View</Button>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/fees/defaulters')}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-950">
                <AlertTriangle className="h-5 w-5 text-orange-700 dark:text-orange-400" />
              </div>
              <div>
                <CardTitle className="text-base">Defaulters</CardTitle>
                <CardDescription>Students with unpaid fees</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" className="w-full">Check</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
