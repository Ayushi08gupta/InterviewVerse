import { motion } from 'framer-motion';

export function MicButton({ isListening, disabled, onStart, onStop }) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      onClick={isListening ? onStop : onStart}
      disabled={disabled}
      title={isListening ? 'Stop recording' : 'Start recording'}
      className={`relative w-16 h-16 rounded-full flex items-center justify-center text-2xl shadow-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
        isListening
          ? 'bg-red-500 hover:bg-red-600 shadow-red-500/40'
          : 'bg-primary-500 hover:bg-primary-600 shadow-primary-500/40'
      }`}
    >
      {isListening && (
        <motion.div
          className="absolute inset-0 rounded-full bg-red-400 opacity-30"
          animate={{ scale: [1, 1.5, 1] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
        />
      )}
      <span className="relative z-10">{isListening ? '⏹' : '🎤'}</span>
    </motion.button>
  );
}

export function QuestionTimer({ seconds }) {
  const m    = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s    = (seconds % 60).toString().padStart(2, '0');
  const warn = seconds > 120;
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full glass ${warn ? 'border border-red-500/30' : ''}`}>
      <span className="text-sm">{warn ? '⏰' : '⏱'}</span>
      <span className={`font-mono font-bold text-sm ${warn ? 'text-red-400' : 'text-white'}`}>{m}:{s}</span>
    </div>
  );
}
