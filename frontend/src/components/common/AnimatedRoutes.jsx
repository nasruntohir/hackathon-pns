import { useEffect } from 'react'
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'

import PageTransition from './PageTransition'
import RequireRole from './RequireRole'
import App from '../../App'

// Authentication
import Login from '../../pages/auth/Login'
import Register from '../../pages/auth/Register'
import SelectRole from '../../pages/auth/SelectRole'

// Manager & Employee
import DashboardLayout from '../../layouts/DashboardLayout'
import DashboardOverview from '../../pages/dashboard/DashboardOverview'
import ModulePlaceholder from '../../pages/dashboard/ModulePlaceholder'
import ManagerMenu from '../../pages/dashboard/ManagerMenu'
import ManagerShift from '../../pages/dashboard/ManagerShift'
import Attendance from '../../pages/dashboard/Attendance'
import ManagerEmployees from '../../pages/dashboard/ManagerEmployees'
import ManagerAttendance from '../../pages/dashboard/ManagerAttendance'
import ManagerSOP from '../../pages/dashboard/ManagerSOP'
import InventoryWorkspace from '../../pages/dashboard/InventoryWorkspace'
import ManagerHPP from '../../pages/dashboard/ManagerHPP'
import ManagerReports from '../../pages/dashboard/ManagerReports'
import ManagerFinance from '../../pages/dashboard/ManagerFinance'

// Member
import MemberLayout from '../../layouts/MemberLayout'
import MemberLogin from '../../pages/member/MemberLogin'
import MemberRegister from '../../pages/member/MemberRegister'
import MemberDashboard from '../../pages/member/MemberDashboard'
import MemberScan from '../../pages/member/MemberScan'
import MemberOrders from '../../pages/member/MemberOrders'
import MemberBenefits from '../../pages/member/MemberBenefits'
import MemberProfile from '../../pages/member/MemberProfile'
import MemberMenu from '../../pages/member/MemberMenu'
import MemberCart from '../../pages/member/MemberCart'
import MemberCheckout from '../../pages/member/MemberCheckout'
import MemberOrderSuccess from '../../pages/member/MemberOrderSuccess'
import MemberTracking from '../../pages/member/MemberTracking'
import EmployeeSOP from '../../pages/employee/SOP'
import OrderConfirmation from '../../pages/dashboard/OrderConfirmation'

// ==========================================
// MANAGER ROUTES
// ==========================================

function ManagerRoutes() {
  const location = useLocation()

  return (
    <DashboardLayout role="manager">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
      <Routes location={location}>
        <Route index element={<DashboardOverview role="manager" />} />

        <Route
          path="shift"
          element={<ManagerShift />}
        />

        <Route
          path="employees"
          element={<ManagerEmployees />}
        />

        {/* Monitoring Absensi Manager - tahap berikutnya */}
        <Route
          path="attendance"
          element={<ManagerAttendance />}
        />

        <Route
          path="sop"
          element={<ManagerSOP />}
        />

        <Route
          path="input-stock"
          element={<InventoryWorkspace role="manager" mode="input" />}
        />

        <Route
          path="stock"
          element={<InventoryWorkspace role="manager" mode="view" />}
        />

        <Route
          path="menu"
          element={<ManagerMenu />}
        />

        <Route
          path="orders"
          element={<OrderConfirmation />}
        />

        <Route path="reports" element={<ManagerReports />} />

        <Route path="finance" element={<ManagerFinance />} />

        <Route path="hpp" element={<ManagerHPP />} />

        <Route
          path="employees"
          element={
            <ModulePlaceholder
              title="Kelola Karyawan"
              description="Tambah, ubah, dan hapus data karyawan serta atur akses mereka."
            />
          }
        />

        <Route
          path="*"
          element={<Navigate to="/manager" replace />}
        />
      </Routes>
        </motion.div>
      </AnimatePresence>
    </DashboardLayout>
  )
}

// ==========================================
// EMPLOYEE ROUTES
// ==========================================

function EmployeeRoutes() {
  const location = useLocation()

  return (
    <DashboardLayout role="employee">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
      <Routes location={location}>
        <Route
          index
          element={<DashboardOverview role="employee" />}
        />

        {/* ABSENSI KARYAWAN */}
        <Route
          path="attendance"
          element={<Attendance />}
        />

        <Route
          path="sop"
          element={<EmployeeSOP />}
        />

        <Route
          path="menu"
          element={<ManagerMenu />}
        />

        <Route
          path="orders"
          element={<OrderConfirmation />}
        />

        <Route
          path="input-stock"
          element={<InventoryWorkspace role="employee" mode="input" />}
        />

        <Route
          path="stock"
          element={<InventoryWorkspace role="employee" mode="view" />}
        />

        <Route
          path="*"
          element={<Navigate to="/employee" replace />}
        />
      </Routes>
        </motion.div>
      </AnimatePresence>
    </DashboardLayout>
  )
}

// ==========================================
// MEMBER ROUTES
// ==========================================

function MemberRoutes() {
  const location = useLocation()

  return (
    <MemberLayout>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <Routes location={location}>
            <Route index element={<MemberDashboard />} />
            <Route path="dashboard" element={<MemberDashboard />} />
            <Route path="orders" element={<MemberOrders />} />
            <Route path="tracking" element={<MemberTracking />} />
            <Route path="scan" element={<MemberScan />} />
            <Route path="benefits" element={<MemberBenefits />} />
            <Route path="profile" element={<MemberProfile />} />
            <Route path="menu" element={<MemberMenu />} />
            <Route path="cart" element={<MemberCart />} />
            <Route path="checkout" element={<MemberCheckout />} />
            <Route path="order-success" element={<MemberOrderSuccess />} />

            <Route
              path="*"
              element={<Navigate to="/member/dashboard" replace />}
            />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </MemberLayout>
  )
}

// ==========================================
// MAIN ANIMATED ROUTES
// ==========================================

const MEMBER_AUTH_PATHS = ['/member/login', '/member/register']

// Area manager/karyawan/member punya transisi sendiri di dalam layout,
// jadi kunci luar dibuat konstan per area agar sidebar tidak ikut beranimasi.
function getRouteKey(pathname) {
  if (MEMBER_AUTH_PATHS.some((path) => pathname.startsWith(path))) {
    return pathname
  }

  const section = pathname.split('/')[1]

  if (['manager', 'employee', 'member'].includes(section)) {
    return `/${section}`
  }

  return pathname
}

export default function AnimatedRoutes() {
  const location = useLocation()

  const routeKey = getRouteKey(location.pathname)

  // Mulai setiap halaman dari atas supaya transisi tidak terlihat melompat.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={routeKey}>

        {/* LANDING PAGE */}
        <Route
          path="/"
          element={
            <PageTransition>
              <App />
            </PageTransition>
          }
        />

        {/* AUTHENTICATION */}
        <Route
          path="/select-role"
          element={
            <PageTransition>
              <SelectRole />
            </PageTransition>
          }
        />

        <Route
          path="/login/:role"
          element={
            <PageTransition>
              <Login />
            </PageTransition>
          }
        />

        <Route
          path="/register"
          element={
            <PageTransition>
              <Register />
            </PageTransition>
          }
        />

        {/* MEMBER AUTHENTICATION */}
        <Route
          path="/member/login"
          element={
            <PageTransition>
              <MemberLogin />
            </PageTransition>
          }
        />

        <Route
          path="/member/register"
          element={
            <PageTransition>
              <MemberRegister />
            </PageTransition>
          }
        />

        {/* MEMBER */}
        <Route
          path="/member/*"
          element={<MemberRoutes />}
        />

        {/* MANAGER */}
        <Route
          path="/manager/*"
          element={
            <RequireRole allow={['manager', 'admin']}>
              <PageTransition>
                <ManagerRoutes />
              </PageTransition>
            </RequireRole>
          }
        />

        {/* EMPLOYEE */}
        <Route
          path="/employee/*"
          element={
            <RequireRole allow={['karyawan']}>
              <PageTransition>
                <EmployeeRoutes />
              </PageTransition>
            </RequireRole>
          }
        />

        {/* FALLBACK */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </AnimatePresence>
  )
}
