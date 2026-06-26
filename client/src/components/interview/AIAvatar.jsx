import { motion } from 'framer-motion';

const personas = {
  hr: { name: 'Sarah Mitchell', role: 'HR Manager', emoji: '👩‍💼', color: 'from-blue-500 to-cyan-500' },
  technical: { name: 'David Chen', role: 'Tech Lead', emoji: '👨‍💻', color: 'from-purple-500 to-indigo-500' },
  managerial: { name: 'Priya Sharma', role: 'Hiring Manager', emoji: '👩‍🏫', color: 'from-amber-500 to-orange-500' }
};

export default function AIAvatar({ type, isSpeaking, isWaiting }) {
  const p = personas[type] || personas.hr;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        {/* outer glow ring when speaking */}
        {isSpeaking && (
          <motion.div
            className={`absolute inset-0 rounded-full bg-gradient-to-r ${p.color} opacity-30`}
            animate={{ scale: [1, 1.25, 1] }}
            transition={{ repeat: Infinity, duration: 1.4 }}
          />
        )}

        {/* avatar circle */}
        <motion.div
          className={`relative w-28 h-28 rounded-full bg-gradient-to-br ${p.color} flex items-center justify-center text-5xl shadow-2xl`}
          animate={isSpeaking ? { scale: [1, 1.04, 1] } : { scale: 1 }}
          transition={{ repeat: isSpeaking ? Infinity : 0, duration: 0.8 }}
        >
          {p.emoji}
        </motion.div>

        {/* status dot */}
        <div className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-dark-300 ${isSpeaking ? 'bg-green-400' : isWaiting ? 'bg-yellow-400' : 'bg-gray-500'}`} />
      </div>

      <div className="text-center">
        <p className="font-bold text-white text-base">{p.name}</p>
        <p className="text-xs text-gray-400">{p.role}</p>
        <p className={`text-xs mt-1 font-medium ${isSpeaking ? 'text-green-400' : isWaiting ? 'text-yellow-400' : 'text-gray-500'}`}>
          {isSpeaking ? '🔊 Speaking...' : isWaiting ? '⏳ Thinking...' : '👂 Listening'}
        </p>
      </div>
    </div>
  );
}
