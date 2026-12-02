
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'

import PageTransition from './PageTransition'
import App from '../../App'

// Authentication
import Login from '../../pages/auth/Login'
import Register from '../../pages/auth/Register'
import SelectRole from '../../pages/auth/SelectRole'

// Manager & Employee
import DashboardLayout from '../../layouts/DashboardLayout'
import DashboardOverview from '../../pages/dashboard/DashboardOverview'
import ModulePlaceholder from '../../pages/dashboard/ModulePlaceholder'

// Member
import MemberLayout from '../../layouts/MemberLayout'
import MemberLogin from '../../pages/member/MemberLogin'
import MemberRegister from '../../pages/member/MemberRegister'
import MemberDashboard from '../../pages/member/MemberDashboard'
import MemberOrders from '../../pages/member/MemberOrders'
import MemberBenefits from '../../pages/member/MemberBenefits'
import MemberProfile from '../../pages/member/MemberProfile'

function ManagerRoutes() {
  return (
    <DashboardLayout role="manager">
      <Routes>
        <Route index element={<DashboardOverview role="manager" />} />

        <Route
          path="shift"
          element={
            <ModulePlaceholder
              title="Atur Shift"
              description="Kelola jadwal kerja karyawan, pembagian shift, jam masuk, dan jam pulang."
            />
          }
        />

        <Route
          path="attendance"
          element={
            <ModulePlaceholder
              title="Kehadiran Karyawan"
              description="Pantau aktivitas kehadiran karyawan, status masuk, keterlambatan, dan ketidakhadiran."
            />
          }
        />

        <Route
          path="sop"
          element={
            <ModulePlaceholder
              title="Manajemen SOP"
              description="Buat, perbarui, dan kelola standar operasional yang akan digunakan oleh karyawan."
            />
          }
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
      </Routes>
    </DashboardLayout>
  )
}

function EmployeeRoutes() {
  return (
    <DashboardLayout role="employee">
      <Routes>
        <Route index element={<DashboardOverview role="employee" />} />

        <Route
          path="attendance"
          element={
            <ModulePlaceholder
              title="Absensi"
              description="Lakukan absensi menggunakan kamera dan lokasi sesuai ketentuan."
            />
          }
        />

        <Route
          path="sop"
          element={
            <ModulePlaceholder
              title="Standar Operasional"
              description="Lihat panduan dan prosedur kerja yang telah diterbitkan manager."
            />
          }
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
      </Routes>
    </DashboardLayout>
  )
}

// Member: layout tetap, hanya konten halaman yang berganti.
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
          transition={{
            duration: 0.22,
            ease: 'easeOut',
          }}
        >
          <Routes location={location}>
            <Route index element={<MemberDashboard />} />
            <Route path="dashboard" element={<MemberDashboard />} />
            <Route path="orders" element={<MemberOrders />} />
            <Route path="benefits" element={<MemberBenefits />} />
            <Route path="profile" element={<MemberProfile />} />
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

export default function AnimatedRoutes() {
  const location = useLocation()

  // Semua URL Member menggunakan key yang sama.
  // Ini mencegah seluruh layout Member dibuat ulang saat navigasi.
  const routeKey = location.pathname.startsWith('/member/')
    ? '/member'
    : location.pathname

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={routeKey}>
        {/* Landing Page */}
        <Route
          path="/"
          element={
            <PageTransition>
              <App />
            </PageTransition>
          }
        />

        {/* Manager & Employee Authentication */}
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

        {/* Member Authentication */}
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

        {/* Member Dashboard */}
        <Route path="/member/*" element={<MemberRoutes />} />

        {/* Manager Dashboard */}
        <Route
          path="/manager/*"
          element={
            <PageTransition>
              <ManagerRoutes />
            </PageTransition>
          }
        />

        {/* Employee Dashboard */}
        <Route
          path="/employee/*"
          element={
            <PageTransition>
              <EmployeeRoutes />
            </PageTransition>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}
