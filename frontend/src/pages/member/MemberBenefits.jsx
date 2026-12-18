
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  Crown,
  Gift,
  LockKeyhole,
  Sparkles,
  Star,
  TicketPercent,
  Wallet,
  X,
  Info,
} from 'lucide-react'
import { getErrorMessage } from '../service/api'
import {
  getMe,
  getMyVouchers,
  getVoucherCatalog,
  redeemVoucher,
  updateCachedMember,
} from '../service/memberService'

const rewardIcons = {
  percent: TicketPercent,
  fixed: Wallet,
  free_item: Gift,
  exclusive: Crown,
}

const rewardColors = [
  'bg-blue-50 text-blue-700',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-700',
  'bg-purple-50 text-purple-700',
  'bg-rose-50 text-rose-700',
  'bg-indigo-50 text-indigo-700',
]

// Katalog reward berasal dari voucher backend (bukan data demo).
function toReward(voucher, index) {
  const isVoucher = voucher.type === 'percent' || voucher.type === 'fixed'

  return {
    id: voucher.id,
    name: voucher.name,
    description: voucher.description || 'Reward eksklusif BIRONA.',
    points: Number(voucher.points_cost) || 0,
    category: isVoucher
      ? 'Voucher'
      : voucher.type === 'free_item'
        ? 'Menu Gratis'
        : 'Exclusive',
    icon: rewardIcons[voucher.type] || Sparkles,
    color: rewardColors[index % rewardColors.length],
    tag: `${voucher.min_tier || 'Bronze'} Member`,
    minTier: voucher.min_tier || 'Bronze',
    validity: voucher.validity_days
      ? `Berlaku ${voucher.validity_days} hari setelah ditukar`
      : 'Sesuai periode program reward',
    canRedeem: Boolean(voucher.can_redeem),
    tierEligible: voucher.tier_eligible !== false,
    pointsEnough: voucher.points_enough !== false,
  }
}

const tiers = [
  {
    name: 'Bronze',
    minimum: 0,
    color: '#a8754d',
    benefits: [
      'Akses program membership',
      'Pengumpulan poin transaksi',
      'Promo khusus member',
    ],
  },
  {
    name: 'Silver',
    minimum: 1000,
    color: '#8494a7',
    benefits: [
      'Semua benefit Bronze',
      'Promo eksklusif bulanan',
      'Bonus poin pada program tertentu',
    ],
  },
  {
    name: 'Gold',
    minimum: 2500,
    color: '#c7c2f4',
    benefits: [
      'Semua benefit Silver',
      'Bonus poin transaksi',
      'Akses reward eksklusif',
      'Prioritas promo member',
    ],
  },
  {
    name: 'Platinum',
    minimum: 3000,
    color: '#596b91',
    benefits: [
      'Semua benefit Gold',
      'Undangan program VIP',
      'Reward spesial Platinum',
      'Benefit prioritas tertinggi',
    ],
  },
]

const categories = ['Semua', 'Voucher', 'Menu Gratis', 'Exclusive']

function formatPoints(value) {
  return new Intl.NumberFormat('id-ID').format(value)
}

function getMember() {
  try {
    const saved = localStorage.getItem('birona_member')
    if (saved) {
      return JSON.parse(saved)
    }
  } catch {
    // Gunakan data demo jika localStorage tidak tersedia.
  }

  return {
    name: 'Member BIRONA',
    email: '',
    tier: 'Bronze',
    points_balance: 0,
    lifetime_points: 0,
  }
}

function getTierName(value) {
  return String(value || 'Bronze')
    .replace(/\s*member$/i, '')
    .trim()
}

function RewardCard({ reward, memberPoints, onRedeem, index }) {
  const Icon = reward.icon
  const canRedeem = reward.canRedeem ?? memberPoints >= reward.points

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.045 }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative flex h-36 items-center justify-center overflow-hidden bg-[#f5f6f8]">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full border border-[#c7c2f4]/20" />
        <div className="absolute -bottom-12 -left-6 h-32 w-32 rounded-full border border-[#c7c2f4]/20" />

        <div className={`relative flex h-16 w-16 items-center justify-center rounded-2xl ${reward.color} shadow-sm transition duration-300 group-hover:scale-110`}>
          <Icon size={30} strokeWidth={1.7} />
        </div>

        <span className="absolute left-4 top-4 rounded-md bg-white/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#40369d] shadow-sm">
          {reward.tag}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
            {reward.category}
          </span>
          <span className="flex items-center gap-1 text-[10px] font-bold text-[#40369d]">
            <Star size={11} fill="currentColor" />
            Reward
          </span>
        </div>

        <h3 className="mt-3 text-sm font-bold text-[#1d1d47]">
          {reward.name}
        </h3>

        <p className="mt-2 min-h-[38px] text-[11px] leading-relaxed text-slate-500">
          {reward.description}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-[9px] text-slate-400">Biaya penukaran</p>
            <p className="mt-1 text-sm font-extrabold text-[#1d1d47]">
              {formatPoints(reward.points)} <span className="text-[10px] font-semibold text-[#40369d]">Poin</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onRedeem(reward)}
            disabled={!canRedeem}
            className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-[10px] font-bold transition ${
              canRedeem
                ? 'bg-[#1d1d47] text-white hover:bg-[#1b416f]'
                : 'cursor-not-allowed bg-slate-100 text-slate-400'
            }`}
          >
            {canRedeem ? 'Tukar' : <><LockKeyhole size={12} /> {reward.tierEligible === false ? 'Tier Kurang' : 'Kurang Poin'}</>}
            {canRedeem && <ChevronRight size={13} />}
          </button>
        </div>

        {!canRedeem && (
          <p className="mt-2 text-[9px] text-slate-400">
            {reward.tierEligible === false
              ? `Butuh tier ${reward.minTier} untuk menukar reward ini`
              : `Kurang ${formatPoints(reward.points - memberPoints)} poin lagi`}
          </p>
        )}
      </div>
    </motion.article>
  )
}

function RedeemModal({ reward, memberPoints, onClose, onConfirm }) {
  const [confirmed, setConfirmed] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  if (!reward) return null

  const handleConfirm = async () => {
    setIsSubmitting(true)
    setSubmitError('')

    try {
      await onConfirm(reward)
      setConfirmed(true)
    } catch (error) {
      setSubmitError(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#07172d]/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.97 }}
        className="my-auto w-full max-w-[420px] overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#40369d]">
              Reward Redemption
            </p>
            <h3 className="mt-1 text-base font-bold text-[#1d1d47]">
              {confirmed ? 'Penukaran Berhasil' : 'Konfirmasi Penukaran'}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
          >
            <X size={17} />
          </button>
        </div>

        <div className="p-6">
          {confirmed ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={34} />
              </div>
              <h4 className="mt-5 text-lg font-bold text-[#1d1d47]">
                Reward berhasil ditukar!
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {reward.name} sudah masuk ke daftar reward Anda.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 h-11 w-full rounded-xl bg-[#1d1d47] text-xs font-bold text-white hover:bg-[#1b416f]"
              >
                Selesai
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-xl bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#c7c2f4]/15 text-[#40369d]">
                    <Gift size={23} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#1d1d47]">
                      {reward.name}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {reward.category}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
                  {reward.description}
                </p>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Poin saat ini</span>
                  <span className="font-bold text-[#1d1d47]">
                    {formatPoints(memberPoints)} Poin
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Biaya penukaran</span>
                  <span className="font-bold text-amber-600">
                    -{formatPoints(reward.points)} Poin
                  </span>
                </div>
                <div className="border-t border-dashed border-slate-200 pt-3">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold text-[#1d1d47]">
                      Sisa poin
                    </span>
                    <span className="text-sm font-extrabold text-emerald-600">
                      {formatPoints(memberPoints - reward.points)} Poin
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 p-3">
                <Info size={15} className="mt-0.5 shrink-0 text-amber-600" />
                <p className="text-[10px] leading-relaxed text-amber-800">
                  Poin akan langsung dipotong setelah penukaran berhasil.
                </p>
              </div>

              {submitError && (
                <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[10px] leading-relaxed text-red-600">
                  {submitError}
                </div>
              )}

              <div className="mt-6 flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="h-11 flex-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-50 disabled:opacity-60"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={isSubmitting}
                  className="h-11 flex-1 rounded-xl bg-[#1d1d47] text-xs font-bold text-white hover:bg-[#1b416f] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? 'Memproses...' : 'Konfirmasi Tukar'}
                </button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default function MemberBenefits() {
  const [member, setMember] = useState(getMember)
  const [catalog, setCatalog] = useState([])
  const [activeCategory, setActiveCategory] = useState('Semua')
  const [selectedReward, setSelectedReward] = useState(null)
  const [redeemedRewards, setRedeemedRewards] = useState([])

  const memberPoints = Number(
    member.points_balance ?? member.points ?? 0
  )
  const lifetimePoints = Number(
    member.lifetime_points ?? memberPoints
  )
  const tierName = getTierName(member.tier)

  useEffect(() => {
    let active = true

    Promise.all([
      getMe(),
      getVoucherCatalog().catch(() => []),
      getMyVouchers().catch(() => []),
    ])
      .then(([latestMember, catalogData, vouchers]) => {
        if (!active) return

        setMember(latestMember)
        updateCachedMember(latestMember)
        setCatalog(catalogData.map(toReward))

        const mappedVouchers = vouchers.map((voucher) => ({
          id: voucher.id,
          name: voucher.name,
          description: voucher.description,
          code: voucher.code,
          redeemedAt: voucher.redeemed_at
            ? new Date(voucher.redeemed_at).toLocaleDateString('id-ID')
            : '-',
        }))

        setRedeemedRewards(mappedVouchers)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  const currentTier = useMemo(() => {
    return tiers.find(
      (tier) => tier.name.toLowerCase() === tierName.toLowerCase()
    ) || tiers[0]
  }, [tierName])

  const nextTier = tiers.find(
    (tier) => tier.minimum > currentTier.minimum
  )

  const nextTierPoints =
    Number(member.next_tier_min_points) || nextTier?.minimum

  const tierProgress = nextTier
    ? Number.isFinite(Number(member.tier_progress_percent))
      ? Number(member.tier_progress_percent)
      : Math.min(
          100,
          Math.max(
            0,
            ((lifetimePoints - currentTier.minimum) /
              (nextTier.minimum - currentTier.minimum)) *
              100
          )
        )
    : 100

  const filteredRewards = catalog.filter(
    (reward) =>
      activeCategory === 'Semua' || reward.category === activeCategory
  )

  const handleRedeem = (reward) => {
    if (!(reward.canRedeem ?? memberPoints >= reward.points)) return
    setSelectedReward(reward)
  }

  const handleConfirmRedeem = async (reward) => {
    const result = await redeemVoucher(reward.id)
    const [latestMember, latestCatalog] = await Promise.all([
      getMe(),
      getVoucherCatalog().catch(() => []),
    ])

    setMember(latestMember)
    updateCachedMember(latestMember)
    setCatalog(latestCatalog.map(toReward))

    setRedeemedRewards((previous) => {
      if (previous.some((item) => item.code === result.code)) {
        return previous
      }

      return [
        {
          ...reward,
          code: result.code,
          redeemedAt: new Date().toLocaleDateString('id-ID'),
        },
        ...previous,
      ]
    })
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#40369d]">
            Membership Experience
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1d1d47] sm:text-3xl">
            Benefit & Rewards
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Nikmati berbagai keuntungan dan tukarkan poin membership Anda.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-[#c7c2f4]/30 bg-[#c7c2f4]/10 px-4 py-3 sm:self-auto">
          <Crown size={17} className="text-[#40369d]" />
          <span className="text-xs font-bold text-[#8d692c]">
            {currentTier.name} Member
          </span>
        </div>
      </motion.section>

      {/* Points Card */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#201670_0%,#2f209a_50%,#4327c6_100%)] p-6 text-white shadow-xl shadow-[#2f209a]/20 sm:p-8"
      >
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -right-4 -top-12 h-52 w-52 rounded-full border border-white/10" />
        <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[#c7c2f4]/10 blur-3xl" />

        <div className="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-[#e5c782]">
              <Sparkles size={16} />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em]">
                Your Reward Balance
              </span>
            </div>

            <p className="mt-5 text-xs text-blue-100/60">
              Total poin tersedia
            </p>

            <div className="mt-1 flex items-end gap-3">
              <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
                {formatPoints(memberPoints)}
              </h2>
              <span className="mb-1.5 text-sm font-semibold text-[#e5c782]">
                Poin
              </span>
            </div>

            <p className="mt-3 max-w-sm text-xs leading-relaxed text-blue-100/60">
              Kumpulkan poin dari setiap transaksi dan tukarkan dengan reward menarik dari BIRONA.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] text-blue-100/60">
                  Membership Level
                </p>
                <h3 className="mt-1 text-xl font-bold text-[#e5c782]">
                  {currentTier.name}
                </h3>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#c7c2f4]/15 text-[#e5c782]">
                <Crown size={25} />
              </div>
            </div>

            {nextTier ? (
              <>
                <div className="mt-6 flex justify-between text-[10px]">
                  <span className="text-blue-100/60">
                    Progress ke {nextTier.name}
                  </span>
                  <span className="font-bold text-[#e5c782]">
                    {Math.round(tierProgress)}%
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${tierProgress}%` }}
                    transition={{ duration: 0.8 }}
                    className="h-full rounded-full bg-[#c7c2f4]"
                  />
                </div>

                <p className="mt-3 text-[10px] text-blue-100/60">
                  {formatPoints(Math.max(0, nextTierPoints - lifetimePoints))} poin lagi menuju {nextTier.name}
                </p>
              </>
            ) : (
              <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#e5c782]">
                <CheckCircle2 size={15} />
                Anda telah mencapai tier tertinggi!
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* Tier Benefits */}
      <section>
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#40369d]">
            Membership Program
          </p>
          <h2 className="mt-1 text-lg font-bold text-[#1d1d47]">
            Level Membership
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Semakin aktif bertransaksi, semakin banyak benefit yang bisa dinikmati.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiers.map((tier, index) => {
            const isCurrent =
              tier.name.toLowerCase() === currentTier.name.toLowerCase()
            const isUnlocked = lifetimePoints >= tier.minimum

            return (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                  isCurrent
                    ? 'border-[#c7c2f4] ring-1 ring-[#c7c2f4]/30'
                    : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${tier.color}18`,
                      color: tier.color,
                    }}
                  >
                    <Award size={23} />
                  </div>

                  {isCurrent && (
                    <span className="rounded-md bg-[#c7c2f4]/15 px-2 py-1 text-[9px] font-bold text-[#8d692c]">
                      CURRENT
                    </span>
                  )}

                  {!isCurrent && isUnlocked && (
                    <CheckCircle2 size={17} className="text-emerald-500" />
                  )}

                  {!isCurrent && !isUnlocked && (
                    <LockKeyhole size={16} className="text-slate-300" />
                  )}
                </div>

                <h3 className="mt-4 text-base font-extrabold text-[#1d1d47]">
                  {tier.name}
                </h3>
                <p className="mt-1 text-[10px] text-slate-400">
                  {formatPoints(tier.minimum)} poin minimum
                </p>

                <div className="my-4 border-t border-slate-100" />

                <div className="space-y-2.5">
                  {tier.benefits.map((benefit) => (
                    <div
                      key={benefit}
                      className="flex items-start gap-2 text-[10px] leading-relaxed text-slate-500"
                    >
                      <Check size={12} className="mt-0.5 shrink-0 text-emerald-500" />
                      {benefit}
                    </div>
                  ))}
                </div>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Reward Catalog */}
      <section>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#40369d]">
              Exclusive Collection
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#1d1d47]">
              Katalog Reward
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Pilih reward favorit dan tukarkan dengan poin Anda.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`rounded-lg px-3.5 py-2.5 text-[10px] font-bold transition ${
                  activeCategory === category
                    ? 'bg-[#1d1d47] text-white'
                    : 'border border-slate-200 bg-white text-slate-500 hover:border-[#c7c2f4]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <motion.div
          layout
          className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filteredRewards.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                  <Gift size={23} />
                </div>
                <p className="mt-3 text-xs font-bold text-[#1d1d47]">
                  Belum ada reward tersedia
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  Katalog reward akan tampil di sini setelah ditambahkan.
                </p>
              </div>
            )}

            {filteredRewards.map((reward, index) => (
              <RewardCard
                key={reward.id}
                reward={reward}
                memberPoints={memberPoints}
                onRedeem={handleRedeem}
                index={index}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      </section>

      {/* Redeemed Rewards */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-sm font-bold text-[#1d1d47]">
              Reward Saya
            </h2>
            <p className="mt-1 text-[10px] text-slate-400">
              Reward yang berhasil Anda tukarkan.
            </p>
          </div>
          <span className="self-start rounded-lg bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-slate-500 sm:self-auto">
            {redeemedRewards.length} Reward
          </span>
        </div>

        {redeemedRewards.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {redeemedRewards.map((reward) => (
              <div
                key={reward.code}
                className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Gift size={19} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#1d1d47]">
                      {reward.name}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {reward.code} · {reward.redeemedAt}
                    </p>
                  </div>
                </div>

                <span className="flex items-center gap-1.5 self-start rounded-lg bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700 sm:self-auto">
                  <CheckCircle2 size={13} />
                  Berhasil ditukar
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <Gift size={23} />
            </div>
            <p className="mt-3 text-xs font-bold text-[#1d1d47]">
              Belum ada reward
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              Reward yang Anda tukarkan akan muncul di sini.
            </p>
          </div>
        )}
      </section>

      {/* Redemption Modal */}
      <AnimatePresence>
        {selectedReward && (
          <RedeemModal
            reward={selectedReward}
            memberPoints={memberPoints}
            onClose={() => setSelectedReward(null)}
            onConfirm={handleConfirmRedeem}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
