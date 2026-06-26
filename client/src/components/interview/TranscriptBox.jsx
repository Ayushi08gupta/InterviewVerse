import { motion } from 'framer-motion';

export default function TranscriptBox({ transcript, interim, isListening, wordCount }) {
  const empty = !transcript && !interim;

  return (
    <div className="glass rounded-xl p-4 min-h-[100px] relative">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-gray-400">Your Answer (Live Transcript)</span>
        <div className="flex items-center gap-2">
          {isListening && (
            <motion.div
              className="flex items-center gap-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-red-400"
                  animate={{ scale: [1, 1.5, 1] }}
                  transition={{ repeat: Infinity, delay: i * 0.15, duration: 0.6 }}
                />
              ))}
              <span className="text-xs text-red-400 ml-1">Recording</span>
            </motion.div>
          )}
          <span className="text-xs text-gray-500">{wordCount} words</span>
        </div>
      </div>

      {empty ? (
        <p className="text-gray-600 text-sm italic">
          {isListening ? 'Start speaking... your words will appear here.' : 'Press the mic button to start answering.'}
        </p>
      ) : (
        <p className="text-sm text-gray-200 leading-relaxed">
          {transcript}
          {interim && <span className="text-gray-500 italic">{interim}</span>}
        </p>
      )}
    </div>
  );
}
