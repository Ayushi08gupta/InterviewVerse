import { motion } from 'framer-motion';

export default function Card({ children, className = '', hover = false, glass = true, ...props }) {
  const base = glass ? 'glass-card' : 'bg-dark-100 rounded-2xl p-6';
  return (
    <motion.div
      className={`${base} ${hover ? 'card-hover cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
