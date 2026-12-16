
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { getMe, updateCachedMember } from '../service/memberService'
import { getMyOrders } from '../service/orderService'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Crown,
  Gift,
  History,
  Medal,
  QrCode,
  Sparkles,
  TicketPercent,
  Wallet,
} from 'lucide-react'

const orderStatusLabel = {
  waiting: 'Menunggu',
  processing: 'Diproses',
  ready: 'Siap',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

// Aktivitas terbaru diambil dari riwayat pesanan asli (bukan data demo).
function toTransaction(order) {
  const points = Number(order.points) || 0

  return {
    id: order.id,
    title:
      (order.items || []).map((item) => item.menu_name).join(', ') ||
      'Pesanan Menu',
    date: order.created_at
      ? new Date(order.created_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '-',
    points: `${points > 0 ? '+' : ''}${points}`,
    amount: currencyFormatter.format(Number(order.total) || 0),
    type: points < 0 ? 'redeemed' : 'earned',
    status: orderStatusLabel[order.status] || 'Menunggu',
  }
}

const rewards = [
  {
    id: 1,
    title: 'Voucher Diskon 10%',
    description: 'Potongan untuk transaksi berikutnya.',
    points: 300,
    icon: TicketPercent,
    color: 'bg-amber-50 text-amber-700',
  },
  {
    id: 2,
    title: 'Voucher Rp25.000',
    description: 'Nikmati potongan langsung.',
    points: 500,
    icon: Gift,
    color: 'bg-blue-50 text-blue-700',
  },
  {
    id: 3,
    title: 'Exclusive Member Gift',
    description: 'Hadiah spesial untuk member.',
    points: 1000,
    icon: Crown,
    color: 'bg-purple-50 text-purple-700',
  },
]

const tierConfig = {
  Bronze: {
    next: 'Silver',
    currentPoints: 0,
    targetPoints: 1000,
    color: '#b77943',
    description: 'Mulai perjalanan membership Anda.',
  },
  Silver: {
    next: 'Gold',
    currentPoints: 1000,
    targetPoints: 2500,
    color: '#94a3b8',
    description: 'Terus kumpulkan poin untuk naik tier.',
  },
  Gold: {
    next: 'Platinum',
    currentPoints: 2500,
    targetPoints: 3000,
    color: '#c7c2f4',
    description: 'Sedikit lagi menuju pengalaman Platinum.',
  },
  Platinum: {
    next: 'Platinum',
    currentPoints: 3000,
    targetPoints: 3000,
    color: '#64748b',
    description: 'Anda telah mencapai tier tertinggi.',
  },
}

function formatNumber(value) {
  return new Intl.NumberFormat('id-ID').format(value)
}

const todayLabel = new Date().toLocaleDateString('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function getMemberData() {
  try {
    const stored = localStorage.getItem('birona_member')
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

function SectionHeading({ eyebrow, title, action, to }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.17em] text-[#40369d]">
          {eyebrow}
        </p>
        <h2 className="text-lg font-bold text-[#1d1d47] sm:text-xl">
          {title}
        </h2>
      </div>

      {action && (
        <Link
          to={to}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#40369d] transition hover:text-[#1d1d47]"
        >
          {action}
          <ChevronRight size={15} />
        </Link>
      )}
    </div>
  )
}

export default function MemberDashboard() {
  const [member, setMember] = useState(getMemberData)
  const [transactions, setTransactions] = useState([])

  useEffect(() => {
    let active = true

    getMe()
      .then((latest) => {
        if (!active) return

        setMember(latest)
        updateCachedMember(latest)
      })
      .catch(() => {})

    getMyOrders()
      .then((orders) => {
        if (!active) return
        setTransactions(orders.slice(0, 5).map(toTransaction))
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  const memberName = member?.name || 'Member BIRONA'
  const memberTier =
    member?.tier?.replace(/\s*member$/i, '') || 'Bronze'
  const memberPoints = Number(
    member?.points_balance ?? member?.points ?? 0
  )
  const lifetimePoints = Number(
    member?.lifetime_points ?? memberPoints
  )
  const tier = tierConfig[memberTier] || tierConfig.Bronze
  const nextTierPoints =
    Number(member?.next_tier_min_points) || tier.targetPoints

  const progress = useMemo(() => {
    if (Number.isFinite(Number(member?.tier_progress_percent))) {
      return Number(member.tier_progress_percent)
    }

    if (tier.targetPoints === tier.currentPoints) return 100

    return Math.min(
      100,
      Math.max(
        0,
        ((lifetimePoints - tier.currentPoints) /
          (tier.targetPoints - tier.currentPoints)) *
          100
      )
    )
  }, [lifetimePoints, member?.tier_progress_percent, tier])

  const pointsNeeded = Math.max(0, nextTierPoints - lifetimePoints)

  const firstName = memberName.split(' ')[0]

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-400">
              Member Overview
            </p>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1d1d47] sm:text-3xl">
            Selamat datang, {firstName}!
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Senang melihat Anda kembali. Berikut ringkasan membership Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CalendarDays size={15} />
            {todayLabel}
          </div>

          <Link
            to="/member/scan"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1d1d47] px-4 text-xs font-bold text-white transition hover:bg-[#173d6c]"
          >
            <QrCode size={15} />
            Scan QR Meja
          </Link>
        </div>
      </motion.section>

      {/* Membership Card and Points */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]">
        {/* Membership Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative min-h-[240px] overflow-hidden rounded-[24px] bg-[#1d1d47] p-6 text-white shadow-xl shadow-[#1d1d47]/10 sm:p-8"
        >
          <div className="absolute -right-20 -top-28 h-72 w-72 rounded-full border border-white/[0.08]" />
          <div className="absolute -right-5 -top-14 h-52 w-52 rounded-full border border-[#c7c2f4]/15" />
          <div className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-[#c7c2f4]/[0.07] blur-3xl" />

          <div className="relative z-10 flex h-full flex-col justify-between gap-9">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] text-white/45">
                  BIRONA MEMBERSHIP
                </p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-[0.15em]">
                  BIRONA
                </h2>
              </div>

              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: `${tier.color}25`,
                  color: tier.color,
                }}
              >
                <Crown size={26} />
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center gap-2">
                <span
                  className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
                  style={{
                    backgroundColor: tier.color,
                    color: memberTier === 'Silver' ? '#1d1d47' : '#1d1d47',
                  }}
                >
                  {memberTier} Member
                </span>
                <span className="text-[10px] text-white/45">
                  Active Membership
                </span>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{memberName}</p>
                  <p className="mt-1 text-[10px] text-white/40">
                    {member?.email || 'member@birona.id'}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-white/40">
                    Member Since
                  </p>
                  <p className="mt-1 text-xs font-semibold text-white/80">
                    December 2026
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Points Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="flex flex-col justify-between rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-400">
                Available Points
              </p>
              <p className="mt-3 text-4xl font-extrabold tracking-tight text-[#1d1d47]">
                {formatNumber(memberPoints)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Poin yang dapat Anda gunakan
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c7c2f4]/15 text-[#40369d]">
              <Wallet size={23} />
            </div>
          </div>

          <div className="mt-7 rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Status poin
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                <CheckCircle2 size={13} />
                Aktif
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Gunakan poin untuk menukarkan voucher dan berbagai reward
              eksklusif BIRONA.
            </p>
          </div>
        </motion.div>
      </section>

      {/* Tier Progress */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.12 }}
        className="rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Award size={17} className="text-[#40369d]" />
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#40369d]">
                Membership Progress
              </p>
            </div>
            <h2 className="text-xl font-bold text-[#1d1d47]">
              Perjalanan menuju {tier.next}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {tier.description}
            </p>
          </div>

          <div className="rounded-xl bg-[#c7c2f4]/15 px-4 py-2.5 text-right">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#9a7331]">
              Tier sekarang
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[#8d692c]">
              {memberTier}
            </p>
          </div>
        </div>

        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">
              {formatNumber(lifetimePoints)} poin
            </span>
            <span className="text-slate-400">
              Target {formatNumber(nextTierPoints)}
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
              className="h-full rounded-full bg-gradient-to-r from-[#40369d] to-[#e7c77e]"
            />
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c7c2f4]/20 text-[#40369d]">
                <Medal size={16} />
              </div>
              <div>
                <p className="text-xs font-bold text-[#1d1d47]">
                  {memberTier}
                </p>
                <p className="text-[10px] text-slate-400">Current Tier</p>
              </div>
            </div>

            <div className="text-center">
              <p className="text-sm font-extrabold text-[#1d1d47]">
                {Math.round(progress)}%
              </p>
              <p className="text-[10px] text-slate-400">Progress</p>
            </div>

            <div className="flex items-center gap-2 text-right">
              <div>
                <p className="text-xs font-bold text-[#1d1d47]">
                  {tier.next}
                </p>
                <p className="text-[10px] text-slate-400">Next Tier</p>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <Crown size={16} />
              </div>
            </div>
          </div>

          {pointsNeeded > 0 && (
            <div className="mt-6 flex items-center gap-2 rounded-xl border border-[#c7c2f4]/20 bg-[#c7c2f4]/[0.08] p-3.5">
              <Sparkles size={16} className="shrink-0 text-[#40369d]" />
              <p className="text-xs text-slate-600">
                Kumpulkan{' '}
                <strong className="text-[#8d692c]">
                  {formatNumber(pointsNeeded)} poin lagi
                </strong>{' '}
                untuk mencapai tier {tier.next}.
              </p>
            </div>
          )}

          {pointsNeeded === 0 && (
            <div className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 size={16} />
              Selamat! Anda telah mencapai tier tertinggi.
            </div>
          )}
        </div>
      </motion.section>

      {/* Rewards */}
      <section>
        <SectionHeading
          eyebrow="Exclusive Rewards"
          title="Reward pilihan untuk Anda"
          action="Lihat semua reward"
          to="/member/benefits"
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {rewards.map((reward, index) => {
            const Icon = reward.icon
            const canRedeem = memberPoints >= reward.points

            return (
              <motion.div
                key={reward.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.07 }}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${reward.color}`}>
                    <Icon size={21} />
                  </div>
                  <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-500">
                    {formatNumber(reward.points)} Poin
                  </span>
                </div>

                <h3 className="mt-5 text-sm font-bold text-[#1d1d47]">
                  {reward.title}
                </h3>
                <p className="mt-1 min-h-9 text-xs leading-5 text-slate-400">
                  {reward.description}
                </p>

                <Link
                  to="/member/benefits"
                  className={`mt-4 flex h-10 items-center justify-center gap-2 rounded-xl text-xs font-bold transition ${
                    canRedeem
                      ? 'bg-[#1d1d47] text-white hover:bg-[#173d6c]'
                      : 'border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {canRedeem ? 'Tukar Reward' : 'Lihat Detail'}
                  <ArrowRight size={14} />
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Recent Transactions */}
      <section>
        <SectionHeading
          eyebrow="Recent Activity"
          title="Aktivitas terakhir"
          action="Lihat riwayat"
          to="/member/orders"
        />

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="hidden grid-cols-[1.4fr_1fr_1fr_0.7fr] gap-4 border-b border-slate-100 bg-slate-50/80 px-6 py-4 sm:grid">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Transaksi
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Tanggal
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Poin
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Status
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {transactions.length === 0 && (
              <div className="px-5 py-10 text-center text-xs text-slate-400 sm:px-6">
                Belum ada transaksi. Pesanan Anda akan muncul di sini.
              </div>
            )}

            {transactions.map((transaction) => (
              <div
                key={transaction.id}
                className="grid grid-cols-1 gap-3 px-5 py-5 transition hover:bg-slate-50/70 sm:grid-cols-[1.4fr_1fr_1fr_0.7fr] sm:items-center sm:gap-4 sm:px-6"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      transaction.type === 'earned'
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-amber-50 text-amber-600'
                    }`}
                  >
                    {transaction.type === 'earned' ? (
                      <ArrowDownLeft size={19} />
                    ) : (
                      <Gift size={19} />
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-bold text-[#1d1d47]">
                      {transaction.title}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {transaction.id}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:block">
                  <CalendarDays size={13} className="text-slate-400 sm:hidden" />
                  <span className="text-[11px] text-slate-500">
                    {transaction.date}
                  </span>
                </div>

                <div className="flex items-center gap-2 sm:block">
                  <span
                    className={`text-xs font-extrabold ${
                      transaction.type === 'earned'
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }`}
                  >
                    {transaction.points} Poin
                  </span>
                  <span className="text-[10px] text-slate-400 sm:mt-1 sm:block">
                    {transaction.amount}
                  </span>
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                    <CheckCircle2 size={12} />
                    {transaction.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Information */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <History size={21} />
          </div>
          <div className="flex-1">
            <h3 className="text-xs font-bold text-[#1d1d47]">
              Pantau transaksi Anda
            </h3>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">
              Semua aktivitas poin dan pesanan tercatat di satu tempat.
            </p>
          </div>
          <Link
            to="/member/orders"
            aria-label="Buka riwayat pesanan"
            className="text-slate-400 hover:text-[#1d1d47]"
          >
            <ArrowUpRight size={19} />
          </Link>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <CircleHelp size={21} />
          </div>
          <div className="flex-1">
            <h3 className="text-xs font-bold text-[#1d1d47]">
              Butuh bantuan?
            </h3>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">
              Pelajari cara mendapatkan dan menukarkan poin BIRONA.
            </p>
          </div>
          <Link
            to="/member/benefits"
            aria-label="Buka informasi benefit"
            className="text-slate-400 hover:text-[#1d1d47]"
          >
            <ArrowUpRight size={19} />
          </Link>
        </div>
      </section>
    </div>
  )
}
