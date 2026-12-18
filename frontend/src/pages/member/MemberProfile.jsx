
import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  UserRound,
  Camera,
  Mail,
  Phone,
  ShieldCheck,
  LockKeyhole,
  Bell,
  Save,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Crown,
  CalendarDays,
  X,
  RotateCcw,
} from 'lucide-react'
import { getErrorMessage } from '../service/api'
import {
  changePassword,
  getMe,
  updateCachedMember,
  updateProfile,
} from '../service/memberService'

function getMember() {
  try {
    const saved = localStorage.getItem('birona_member')

    if (saved) {
      return JSON.parse(saved)
    }
  } catch {
    // Gunakan data demo jika data lokal tidak dapat dibaca.
  }

  return {
    name: 'Member BIRONA',
    email: '',
    phone: '',
    tier: 'Bronze',
    points_balance: 0,
  }
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || 'MB'
}

function FormField({
  label,
  value,
  onChange,
  placeholder,
  icon: Icon,
  type = 'text',
  disabled = false,
}) {
  return (
    <div>
      <label className="mb-2 block text-[11px] font-bold text-slate-600">
        {label}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}

        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          className={`h-12 w-full rounded-xl border border-slate-200 bg-slate-50 text-xs text-[#1d1d47] outline-none transition placeholder:text-slate-400 focus:border-[#40369d] focus:bg-white disabled:cursor-not-allowed disabled:opacity-70 ${
            Icon ? 'pl-10 pr-4' : 'px-4'
          }`}
        />
      </div>
    </div>
  )
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked
          ? 'bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] shadow-sm shadow-[#4327c6]/20'
          : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
          checked ? 'left-6' : 'left-1'
        }`}
      />
    </button>
  )
}

export default function MemberProfile() {
  const [member, setMember] = useState(getMember)
  const [formData, setFormData] = useState({
    name: member.name || '',
    email: member.email || '',
    phone: member.phone || '',
  })

  const [profilePhoto, setProfilePhoto] = useState(
    member.profilePhoto || ''
  )

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [notice, setNotice] = useState(null)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [passwordData, setPasswordData] = useState({
    current: '',
    newPassword: '',
    confirm: '',
  })

  const [notifications, setNotifications] = useState({
    promotions: true,
    transactions: true,
    membership: true,
    email: false,
  })

  const fileInputRef = useRef(null)

  useEffect(() => {
    let active = true

    getMe()
      .then((latest) => {
        if (!active) return

        setMember(latest)
        setFormData({
          name: latest.name || '',
          email: latest.email || '',
          phone: latest.phone || '',
        })
        setProfilePhoto(latest.profile_photo_url || '')
        updateCachedMember(latest)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!notice) return

    const timeout = setTimeout(() => {
      setNotice(null)
    }, 3500)

    return () => clearTimeout(timeout)
  }, [notice])

  const updateField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setNotice({
        type: 'error',
        message: 'File harus berupa gambar.',
      })
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setNotice({
        type: 'error',
        message: 'Ukuran foto maksimal 2 MB.',
      })
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      const photo = reader.result

      setProfilePhoto(photo)

      setMember((previous) => ({
        ...previous,
        profilePhoto: photo,
      }))

      try {
        const updated = {
          ...member,
          profilePhoto: photo,
        }

        updateCachedMember(updated)

        setNotice({
          type: 'success',
          message: 'Foto profil berhasil diperbarui.',
        })
      } catch {
        setNotice({
          type: 'error',
          message: 'Foto terlalu besar untuk penyimpanan browser.',
        })
      }
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const handleRemovePhoto = () => {
    setProfilePhoto('')

    const updated = {
      ...member,
      profilePhoto: '',
    }

    setMember(updated)

    try {
      updateCachedMember(updated)
    } catch {
      // Tidak ada tindakan tambahan.
    }

    setNotice({
      type: 'success',
      message: 'Foto profil berhasil dihapus.',
    })
  }

  const handleSaveProfile = async () => {
    const name = formData.name.trim()
    const email = formData.email.trim()
    const phone = formData.phone.trim()

    if (!name || !email || !phone) {
      setNotice({
        type: 'error',
        message: 'Semua informasi profil wajib diisi.',
      })
      return
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(email)) {
      setNotice({
        type: 'error',
        message: 'Format email tidak valid.',
      })
      return
    }

    if (!/^[0-9+\-\s()]{8,20}$/.test(phone)) {
      setNotice({
        type: 'error',
        message: 'Nomor telepon tidak valid.',
      })
      return
    }

    setIsSaving(true)

    try {
      const latest = await updateProfile({ name, phone })
      const updatedMember = {
        ...latest,
        profilePhoto,
      }

      setMember(updatedMember)
      setFormData({
        name: latest.name || name,
        email: latest.email || email,
        phone: latest.phone || phone,
      })
      setIsEditing(false)
      updateCachedMember(updatedMember)

      setNotice({
        type: 'success',
        message: 'Informasi profil berhasil disimpan.',
      })
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error),
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancelEdit = () => {
    setFormData({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
    })

    setIsEditing(false)
  }

  const handlePasswordChange = async (event) => {
    event.preventDefault()

    if (
      !passwordData.current ||
      !passwordData.newPassword ||
      !passwordData.confirm
    ) {
      setNotice({
        type: 'error',
        message: 'Lengkapi semua kolom password.',
      })
      return
    }

    if (passwordData.newPassword.length < 8) {
      setNotice({
        type: 'error',
        message: 'Password baru minimal 8 karakter.',
      })
      return
    }

    if (passwordData.newPassword !== passwordData.confirm) {
      setNotice({
        type: 'error',
        message: 'Konfirmasi password tidak cocok.',
      })
      return
    }

    try {
      await changePassword({
        current_password: passwordData.current,
        new_password: passwordData.newPassword,
      })

      setPasswordData({
        current: '',
        newPassword: '',
        confirm: '',
      })

      setNotice({
        type: 'success',
        message: 'Password berhasil diubah.',
      })
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error),
      })
    }
  }

  const updateNotification = (field, value) => {
    setNotifications((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  const handleSaveNotifications = () => {
    try {
      localStorage.setItem(
        'birona_member_notifications',
        JSON.stringify(notifications)
      )

      setNotice({
        type: 'success',
        message: 'Preferensi notifikasi berhasil disimpan.',
      })
    } catch {
      setNotice({
        type: 'error',
        message: 'Gagal menyimpan preferensi notifikasi.',
      })
    }
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#40369d]">
            Account Management
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[#1d1d47] sm:text-3xl">
            Profil Saya
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Kelola informasi pribadi dan preferensi akun membership Anda.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-[#c7c2f4]/30 bg-[#c7c2f4]/10 px-4 py-3 sm:self-auto">
          <ShieldCheck size={17} className="text-[#40369d]" />
          <span className="text-xs font-bold text-[#8d692c]">
            Member Account
          </span>
        </div>
      </motion.section>

      {/* Notification */}
      {notice && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-200 bg-red-50 text-red-600'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            {notice.type === 'success' ? (
              <CheckCircle2 size={17} />
            ) : (
              <AlertCircle size={17} />
            )}
            {notice.message}
          </div>

          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0"
          >
            <X size={16} />
          </button>
        </motion.div>
      )}

      {/* Profile Overview */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#201670_0%,#2f209a_50%,#4327c6_100%)] p-6 text-white shadow-lg shadow-[#2f209a]/20 sm:p-8"
      >
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -right-5 -top-10 h-48 w-48 rounded-full border border-white/10" />

        <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#c7c2f4]/70 bg-white/10 text-2xl font-extrabold text-[#e5c782]">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt="Foto profil member"
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(member.name)
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#1d1d47] bg-[#c7c2f4] text-[#1d1d47] shadow-md transition hover:bg-[#e5c782]"
              aria-label="Ganti foto profil"
            >
              <Camera size={16} />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold sm:text-2xl">
                {member.name}
              </h2>

              <span className="inline-flex items-center gap-1 rounded-full border border-[#c7c2f4]/30 bg-[#c7c2f4]/15 px-2.5 py-1 text-[9px] font-bold text-[#e5c782]">
                <Crown size={11} />
                {String(member.tier || 'Bronze')
                  .replace(/\s*member$/i, '')}{' '}
                Member
              </span>
            </div>

            <p className="mt-2 text-xs text-blue-100/60">
              {member.email}
            </p>

            <div className="mt-4 flex flex-wrap gap-4">
              <div className="flex items-center gap-2 text-[10px] text-blue-100/70">
                <Mail size={13} />
                Member BIRONA
              </div>

              <div className="flex items-center gap-2 text-[10px] text-blue-100/70">
                <CalendarDays size={13} />
                Bergabung dengan BIRONA
              </div>
            </div>
          </div>

          {profilePhoto && (
            <button
              type="button"
              onClick={handleRemovePhoto}
              className="flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-[10px] font-semibold text-blue-100/70 transition hover:bg-white/10"
            >
              <RotateCcw size={13} />
              Hapus Foto
            </button>
          )}
        </div>

        <p className="relative mt-5 text-[10px] text-blue-100/50">
          Format foto JPG, PNG, atau WEBP. Maksimal ukuran file 2 MB.
        </p>
      </motion.section>

      {/* Profile Information */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="rounded-2xl border border-slate-200/80 bg-white shadow-sm"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] text-white shadow-sm shadow-[#4327c6]/20">
              <UserRound size={19} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#1d1d47]">
                Informasi Pribadi
              </h2>
              <p className="mt-1 text-[10px] text-slate-400">
                Informasi dasar akun membership Anda.
              </p>
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 px-4 text-[11px] font-bold text-[#1d1d47] transition hover:border-[#c7c2f4] hover:bg-[#c7c2f4]/10 sm:self-auto"
            >
              <Pencil size={14} />
              Edit Profil
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <FormField
            label="Nama Lengkap"
            icon={UserRound}
            value={formData.name}
            onChange={(event) => updateField('name', event.target.value)}
            placeholder="Masukkan nama lengkap"
            disabled={!isEditing}
          />

          <FormField
            label="Alamat Email"
            icon={Mail}
            type="email"
            value={formData.email}
            onChange={(event) => updateField('email', event.target.value)}
            placeholder="nama@email.com"
            disabled
          />

          <FormField
            label="Nomor Telepon"
            icon={Phone}
            value={formData.phone}
            onChange={(event) => updateField('phone', event.target.value)}
            placeholder="08xxxxxxxxxx"
            disabled={!isEditing}
          />

          <FormField
            label="Status Membership"
            icon={Crown}
            value={`${String(member.tier || 'Bronze').replace(
              /\s*member$/i,
              ''
            )} Member`}
            disabled
          />
        </div>

        {isEditing && (
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={handleCancelEdit}
              className="h-11 rounded-xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-500 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] px-5 text-xs font-bold text-white shadow-md shadow-[#4327c6]/20 transition hover:brightness-110 disabled:opacity-60"
            >
              <Save size={14} />
              {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        )}
      </motion.section>

      {/* Security */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="rounded-2xl border border-slate-200/80 bg-white shadow-sm"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 p-5 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <ShieldCheck size={19} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#1d1d47]">
              Keamanan Akun
            </h2>
            <p className="mt-1 text-[10px] text-slate-400">
              Pengaturan keamanan dan password akun Anda.
            </p>
          </div>
        </div>

        <form
          onSubmit={handlePasswordChange}
          className="space-y-5 p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-[11px] font-bold text-slate-600">
                Password Saat Ini
              </label>

              <div className="relative">
                <LockKeyhole
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordData.current}
                  onChange={(event) =>
                    setPasswordData((previous) => ({
                      ...previous,
                      current: event.target.value,
                    }))
                  }
                  placeholder="Masukkan password saat ini"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 text-xs outline-none focus:border-[#40369d] focus:bg-white"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-bold text-slate-600">
                Password Baru
              </label>

              <div className="relative">
                <LockKeyhole
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={passwordData.newPassword}
                  onChange={(event) =>
                    setPasswordData((previous) => ({
                      ...previous,
                      newPassword: event.target.value,
                    }))
                  }
                  placeholder="Minimal 8 karakter"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 text-xs outline-none focus:border-[#40369d] focus:bg-white"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-[11px] font-bold text-slate-600">
                Konfirmasi Password Baru
              </label>

              <input
                type="password"
                value={passwordData.confirm}
                onChange={(event) =>
                  setPasswordData((previous) => ({
                    ...previous,
                    confirm: event.target.value,
                  }))
                }
                placeholder="Ulangi password baru"
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs outline-none focus:border-[#40369d] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] leading-relaxed text-slate-400">
              Gunakan minimal 8 karakter untuk password baru.
            </p>

            <button
              type="submit"
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] px-5 text-xs font-bold text-white shadow-md shadow-[#4327c6]/20 transition hover:brightness-110"
            >
              <LockKeyhole size={14} />
              Ubah Password
            </button>
          </div>
        </form>
      </motion.section>

      {/* Notifications */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.15 }}
        className="rounded-2xl border border-slate-200/80 bg-white shadow-sm"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 p-5 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
            <Bell size={19} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#1d1d47]">
              Preferensi Notifikasi
            </h2>
            <p className="mt-1 text-[10px] text-slate-400">
              Atur informasi yang ingin Anda terima.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 px-5 sm:px-6">
          {[
            {
              key: 'promotions',
              title: 'Promo & Penawaran',
              description: 'Informasi diskon, promo, dan penawaran spesial.',
            },
            {
              key: 'transactions',
              title: 'Aktivitas Transaksi',
              description: 'Pemberitahuan mengenai transaksi dan pembayaran.',
            },
            {
              key: 'membership',
              title: 'Membership & Reward',
              description: 'Informasi poin, perubahan tier, dan reward.',
            },
            {
              key: 'email',
              title: 'Notifikasi Email',
              description: 'Terima informasi melalui alamat email terdaftar.',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 py-5"
            >
              <div>
                <h3 className="text-xs font-bold text-[#1d1d47]">
                  {item.title}
                </h3>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </div>

              <Toggle
                checked={notifications[item.key]}
                onChange={(value) =>
                  updateNotification(item.key, value)
                }
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 p-5 sm:px-6">
          <button
            type="button"
            onClick={handleSaveNotifications}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] px-5 text-xs font-bold text-white shadow-md shadow-[#4327c6]/20 transition hover:brightness-110"
          >
            <Save size={14} />
            Simpan Preferensi
          </button>
        </div>
      </motion.section>
    </div>
  )
}
