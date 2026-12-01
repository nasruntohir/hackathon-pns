import { motion } from 'motion/react'

const pageVariants = {
  initial: {
    opacity: 0,
    y: 10,
    filter: 'blur(3px)',
  },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
  },
  exit: {
    opacity: 0,
    y: -6,
    filter: 'blur(2px)',
  },
}

export default function PageTransition({ children }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{
        duration: 0.32,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="min-h-full w-full"
    >
      {children}
    </motion.div>
  )
}
