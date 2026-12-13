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
          path="*"
          element={<Navigate to="/manager" replace />}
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

        <Route
          path="*"
          element={<Navigate to="/employee" replace />}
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
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          <Routes location={location}>
            <Route index element={<MemberDashboard />} />
            <Route path="dashboard" element={<MemberDashboard />} />
            <Route path="scan" element={<MemberScan />} />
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

export default function AnimatedRoutes() {
  const location = useLocation()

  const routeKey = location.pathname.startsWith('/member/')
    ? '/member'
    : location.pathname

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={routeKey}>
        <Route
          path="/"
          element={
            <PageTransition>
              <App />
            </PageTransition>
          }
        />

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

        <Route path="/member/*" element={<MemberRoutes />} />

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

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </AnimatePresence>
  )
}