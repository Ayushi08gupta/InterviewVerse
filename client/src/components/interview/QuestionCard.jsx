import { motion, AnimatePresence } from 'framer-motion';

export default function QuestionCard({ question, index, total }) {
  if (!question) return null;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={index}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3 }}
        className="glass rounded-2xl p-5"
      >
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-xs font-semibold text-primary-400 bg-primary-500/15 px-2.5 py-1 rounded-full">
            Q{index + 1} of {total}
          </span>
          {question.isFollowUp && (
            <span className="text-xs font-semibold text-yellow-400 bg-yellow-500/15 px-2.5 py-1 rounded-full">
              Follow-up
            </span>
          )}
          <span className="text-xs text-gray-500 capitalize ml-auto">{question.difficulty}</span>
        </div>
        <p className="text-white text-base leading-relaxed font-medium">{question.text}</p>
      </motion.div>
    </AnimatePresence>
  );
}
