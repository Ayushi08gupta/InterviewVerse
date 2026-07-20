import { motion } from 'framer-motion';
import ScoreRing from '../ui/ScoreRing';

export default function EvaluationCard({ evaluation, onNext, isLast }) {
  const vm = evaluation?.voiceMetrics || {};
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-5 space-y-4"
    >
      <div className="flex items-center gap-4">
        <ScoreRing score={evaluation.score} size={68} strokeWidth={5} />
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Answer Score</p>
          <p className="text-2xl font-black text-white">{evaluation.score}/100</p>
          {vm.wordsPerMinute > 0 && (
            <p className="text-xs text-gray-500 mt-1">{vm.wordsPerMinute} wpm · {vm.wordCount} words</p>
          )}
        </div>
      </div>

      <p className="text-sm text-gray-300 leading-relaxed">{evaluation.feedback}</p>

      <div className="grid grid-cols-2 gap-2">
        {evaluation.strength && (
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3">
            <p className="text-xs text-green-400 font-semibold mb-1">💪 Strength</p>
            <p className="text-xs text-gray-300">{evaluation.strength}</p>
          </div>
        )}
        {evaluation.improvement && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3">
            <p className="text-xs text-yellow-400 font-semibold mb-1">📈 Improve</p>
            <p className="text-xs text-gray-300">{evaluation.improvement}</p>
          </div>
        )}
      </div>

      {vm.fillerCount > 0 && (
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3">
          <p className="text-xs text-orange-400 font-semibold mb-1">
            🗣 {vm.fillerCount} filler word{vm.fillerCount > 1 ? 's' : ''} detected
          </p>
          <p className="text-xs text-gray-400">
            Words like "um", "uh", "like" reduce perceived confidence. Try to pause instead.
          </p>
        </div>
      )}

      <button onClick={onNext} className="btn-primary w-full justify-center">
        {isLast ? '🏁 Finish Interview' : 'Next Question →'}
      </button>
    </motion.div>
  );
}
