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

// Member
import MemberLayout from '../../layouts/MemberLayout'
import MemberLogin from '../../pages/member/MemberLogin'
import MemberRegister from '../../pages/member/MemberRegister'
import MemberDashboard from '../../pages/member/MemberDashboard'
import MemberOrders from '../../pages/member/MemberOrders'
import MemberBenefits from '../../pages/member/MemberBenefits'
import MemberProfile from '../../pages/member/MemberProfile'
import MemberMenu from '../../pages/member/MemberMenu'
import MemberCart from '../../pages/member/MemberCart'
import MemberCheckout from '../../pages/member/MemberCheckout'
import MemberOrderSuccess from '../../pages/member/MemberOrderSuccess'
import EmployeeSOP from '../../pages/employee/SOP'

// ==========================================
// MANAGER ROUTES
// ==========================================

function ManagerRoutes() {
  return (
    <DashboardLayout role="manager">
      <Routes>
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
          element={
            <ModulePlaceholder
              title="Input Stok"
              description="Tambahkan bahan, barang, dan persediaan baru ke dalam sistem."
            />
          }
        />

        <Route
          path="stock"
          element={
            <ModulePlaceholder
              title="Persediaan Barang"
              description="Pantau jumlah stok, barang menipis, dan kebutuhan pembelian."
            />
          }
        />

        <Route
          path="menu"
          element={<ManagerMenu />}
        />

        <Route
          path="orders"
          element={
            <ModulePlaceholder
              title="Pesanan Online"
              description="Pantau pesanan Member BIRONA dan kelola status pesanan yang masuk."
            />
          }
        />

        <Route
          path="reports"
          element={
            <ModulePlaceholder
              title="Laporan Operasional"
              description="Analisis penjualan, prediksi kebutuhan bahan, dan perhitungan belanja."
            />
          }
        />

        <Route
          path="hpp"
          element={
            <ModulePlaceholder
              title="Harga Pokok Produksi"
              description="Hitung biaya produksi setiap item berdasarkan bahan dan kebutuhan produksi."
            />
          }
        />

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
    </DashboardLayout>
  )
}

// ==========================================
// EMPLOYEE ROUTES
// ==========================================

function EmployeeRoutes() {
  return (
    <DashboardLayout role="employee">
      <Routes>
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
          path="input-stock"
          element={
            <ModulePlaceholder
              title="Input Stok"
              description="Masukkan data persediaan bahan dan barang."
            />
          }
        />

        <Route
          path="stock"
          element={
            <ModulePlaceholder
              title="Lihat Stok"
              description="Lihat ketersediaan barang dan ajukan kebutuhan pembelian."
            />
          }
        />

        <Route
          path="*"
          element={<Navigate to="/employee" replace />}
        />
      </Routes>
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
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          <Routes location={location}>
            <Route index element={<MemberDashboard />} />
            <Route path="dashboard" element={<MemberDashboard />} />
            <Route path="orders" element={<MemberOrders />} />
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

export default function AnimatedRoutes() {
  const location = useLocation()

  const routeKey = location.pathname.startsWith('/member/')
    ? '/member'
    : location.pathname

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
