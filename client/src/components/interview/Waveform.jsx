import { motion } from 'framer-motion';

export default function Waveform({ data, isActive }) {
  return (
    <div className="flex items-center justify-center gap-[2px] h-10">
      {data.map((val, i) => (
        <motion.div
          key={i}
          className="w-1 rounded-full"
          style={{ backgroundColor: isActive ? '#6366f1' : '#374151' }}
          animate={{ height: isActive ? Math.max(3, val) : 3 }}
          transition={{ duration: 0.07 }}
        />
      ))}
    </div>
  );
}
