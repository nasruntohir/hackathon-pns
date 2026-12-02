import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'

import Sidebar from '../components/layout/Sidebar'
import Navbar from '../components/layout/Navbar'

export default function DashboardLayout({ role, children }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const location = useLocation()

  const pageTitle =
    role === 'manager'
      ? 'Dashboard Manager'
      : 'Dashboard Karyawan'

  return (
    <div className="min-h-screen bg-[#f5f6fa]">

      {/* Sidebar desktop: fixed langsung pada viewport */}
      <Sidebar
        role={role}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />

      {/* Konten utama */}
      <div
        className={`
          min-h-screen min-w-0
          transition-[margin] duration-300 ease-in-out
          ${collapsed ? 'lg:ml-[82px]' : role === 'manager' ? 'lg:ml-[270px]' : 'lg:ml-[260px]'}
        `}
      >
        <Navbar
          role={role}
          title={pageTitle}
          onMenuClick={() => setMobileOpen(true)}
        />

        {/* Hanya konten halaman yang mendapatkan animasi */}
        <main className="min-h-[calc(100vh-76px)] overflow-x-hidden p-5 md:p-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{
                duration: 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {children || <Outlet />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Tutup menu navigasi"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-[#081a30]/60 backdrop-blur-sm lg:hidden"
            />

            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{
                duration: 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`fixed inset-y-0 left-0 z-50 overflow-hidden shadow-2xl lg:hidden ${role === 'manager' ? 'w-[270px]' : 'w-[280px]'}`}
            >
              <Sidebar
                role={role}
                collapsed={false}
                mobile={true}
                setCollapsed={() => setMobileOpen(false)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
