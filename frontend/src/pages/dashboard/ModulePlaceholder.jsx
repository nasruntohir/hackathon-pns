
import { motion } from 'motion/react'
import { Construction, ArrowUpRight } from 'lucide-react'

export default function ModulePlaceholder({ title, description }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-[400px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-8"
    >
      <div className="max-w-md text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Construction size={28} />
        </div>

        <h2 className="mt-6 text-2xl font-bold text-slate-900">
          {title}
        </h2>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          {description}
        </p>

        <div className="mt-7 inline-flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500">
          Modul sedang dalam tahap pengembangan
          <ArrowUpRight size={15} />
        </div>
      </div>
    </motion.div>
  )
}
