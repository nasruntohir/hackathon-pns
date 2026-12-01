
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'

import PageTransition from './PageTransition'
import App from '../../App'

import Login from '../../pages/auth/Login'
import Register from '../../pages/auth/Register'
import SelectRole from '../../pages/auth/SelectRole'

import DashboardLayout from '../../layouts/DashboardLayout'
import DashboardOverview from '../../pages/dashboard/DashboardOverview'
import ModulePlaceholder from '../../pages/dashboard/ModulePlaceholder'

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

export default function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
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
          path="/manager/*"
          element={
            <PageTransition>
              <ManagerRoutes />
            </PageTransition>
          }
        />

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
    