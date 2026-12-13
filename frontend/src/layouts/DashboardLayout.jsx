import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

// Gelombang biru dekoratif di pojok kanan halaman (di belakang kartu)
function PageWaves() {
  return (
    <>
      <svg
        viewBox="0 0 400 160"
        preserveAspectRatio="xMaxYMax meet"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 z-0 w-[70vw] max-w-[640px] sm:w-[46vw]"
      >
        <defs>
          <linearGradient id="dwPale" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#e6eff8" stopOpacity="0" />
            <stop offset="1" stopColor="#c9dcf0" />
          </linearGradient>
          <linearGradient id="dwMid" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#7fb0e0" stopOpacity="0.2" />
            <stop offset="1" stopColor="#4a86c3" />
          </linearGradient>
          <linearGradient id="dwDeep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#3b78b8" stopOpacity="0" />
            <stop offset="1" stopColor="#2a5ba6" />
          </linearGradient>
        </defs>
        <path d="M0 160C80 100 210 62 400 18V160Z" fill="url(#dwPale)" />
        <path d="M70 160C150 122 270 98 400 72V160Z" fill="url(#dwMid)" />
        <path d="M200 160C270 142 340 128 400 120V160Z" fill="url(#dwDeep)" />
      </svg>
      <svg
        viewBox="0 0 200 60"
        preserveAspectRatio="xMaxYMin meet"
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-[4.5rem] z-0 hidden w-[22vw] max-w-[320px] md:block"
      >
        <defs>
          <linearGradient id="dwTop" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#9dc0e8" stopOpacity="0.1" />
            <stop offset="1" stopColor="#4a86c3" />
          </linearGradient>
        </defs>
        <path d="M0 60C50 24 120 8 200 12V60Z" fill="url(#dwTop)" opacity="0.85" />
      </svg>
    </>
  )
}

export default function DashboardLayout({ role = 'manager', children }) {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)

  // Tutup drawer saat pindah halaman
  useEffect(() => {
    setDrawer(false)
  }, [location.pathname])

  // Kunci scroll + Esc saat drawer terbuka
  useEffect(() => {
    if (!drawer) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && setDrawer(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [drawer])

  return (
    <div className="font-body flex min-h-screen bg-white text-[#1c1463]">
      {/* Sidebar desktop: sticky, jadi tetap diam saat halaman di-scroll.
          (position: fixed tidak dipakai karena rusak kalau ada induk yang memakai transform / animasi halaman) */}
      <div className="sticky top-0 hidden h-screen shrink-0 self-start lg:block">
        <Sidebar role={role} collapsed={collapsed} setCollapsed={setCollapsed} />
      </div>

      {/* Drawer mobile: di-portal ke <body> supaya selalu menempel ke layar */}
      {createPortal(
        <AnimatePresence>
          {drawer && (
            <>
              <motion.div
                key="backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawer(false)}
                className="fixed inset-0 z-40 bg-[#0e0a3a]/60 lg:hidden"
              />
              <motion.div
                key="drawer"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="fixed left-0 top-0 z-50 h-full max-w-[85vw] lg:hidden"
              >
                <Sidebar role={role} mobile onClose={() => setDrawer(false)} />
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body,
      )}

      <div className="relative flex min-h-screen min-w-0 flex-1 flex-col">
        <Topbar role={role} onOpenMenu={() => setDrawer(true)} />
        <PageWaves />
        <main className="relative z-10 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">{children}</main>
      </div>
    </div>
  )
}