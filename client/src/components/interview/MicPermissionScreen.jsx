import { motion } from 'framer-motion';

export default function MicPermissionScreen({ status, onRequest, speechSupported }) {
  if (!speechSupported) return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center p-6">
      <div className="glass-card max-w-md text-center">
        <div className="text-5xl mb-4">🌐</div>
        <h2 className="text-xl font-bold text-white mb-2">Browser Not Supported</h2>
        <p className="text-gray-400 text-sm">Voice interviews require Chrome or Edge. Please switch browsers to continue.</p>
      </div>
    </div>
  );

  if (status === 'denied') return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center p-6">
      <div className="glass-card max-w-md text-center">
        <div className="text-5xl mb-4">🎤</div>
        <h2 className="text-xl font-bold text-white mb-2">Microphone Access Denied</h2>
        <p className="text-gray-400 text-sm mb-4">Please allow microphone access in your browser settings, then refresh the page.</p>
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
        <h2 className="text-2xl font-bold text-white mb-2">Microphone Permission Needed</h2>
        <p className="text-gray-400 text-sm mb-6">
          This is a voice interview. Your microphone is required to record your answers.
          We don't store audio — only text transcripts.
        </p>
        <div className="space-y-2 text-left glass p-4 rounded-xl mb-6">
          {['Speak your answers clearly', 'Mic stays active only while recording', 'You can re-record any answer'].map((t, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
              <span className="text-green-400">✓</span> {t}
            </div>
          ))}
        </div>
        <button onClick={onRequest} className="btn-primary w-full justify-center">
          Allow Microphone & Continue
        </button>
      </motion.div>
    </div>
  );
}
