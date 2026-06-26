import { motion } from 'framer-motion';

export default function Waveform({ data, isActive, color = '#6366f1' }) {
  return (
    <div className="flex items-center justify-center gap-[2px] h-12">
      {data.map((val, i) => (
        <motion.div
          key={i}
          className="w-1 rounded-full"
          style={{ backgroundColor: isActive ? color : '#374151' }}
          animate={{ height: isActive ? Math.max(4, val) : 4 }}
          transition={{ duration: 0.08 }}
        />
      ))}
    </div>
  );
}
