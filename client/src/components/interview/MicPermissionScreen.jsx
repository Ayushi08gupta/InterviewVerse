import { motion } from 'framer-motion';

export default function MicPermissionScreen({ status, onRequest, speechSupported }) {
  if (!speechSupported) return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center p-6">
      <div className="glass-card max-w-md text-center">
        <div className="text-5xl mb-4">🌐</div>
        <h2 className="text-xl font-bold text-white mb-2">Browser Not Supported</h2>
        <p className="text-gray-400 text-sm">Voice interviews require Chrome or Edge. Please switch browsers.</p>
      </div>
    </div>
  );

  if (status === 'denied') return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center p-6">
      <div className="glass-card max-w-md text-center">
        <div className="text-5xl mb-4">🎤</div>
        <h2 className="text-xl font-bold text-white mb-2">Microphone Access Denied</h2>
        <p className="text-gray-400 text-sm mb-4">Allow microphone access in your browser settings, then refresh.</p>
        <button onClick={() => window.location.reload()} className="btn-primary">Refresh Page</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card max-w-md text-center"
      >
        <motion.div
          className="text-6xl mb-6"
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          🎤
        </motion.div>
        <h2 className="text-2xl font-bold text-white mb-2">Microphone Required</h2>
        <p className="text-gray-400 text-sm mb-6">
          This is a voice interview. Your mic records spoken answers — no audio is stored, only text transcripts.
        </p>
        <div className="glass p-4 rounded-xl mb-6 text-left space-y-2">
          {['Speak your answers clearly', 'Mic is active only while recording', 'You can re-record any answer'].map((t, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
              <span className="text-green-400">✓</span> {t}
            </div>
          ))}
        </div>
        <button onClick={onRequest} className="btn-primary w-full justify-center">
          Allow Microphone & Start
        </button>
      </motion.div>
    </div>
  );
}
