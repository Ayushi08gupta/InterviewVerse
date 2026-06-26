import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const icons = {
  success: '✅',
  error: '❌',
  info: 'ℹ️',
  warning: '⚠️'
};

const colors = {
  success: 'border-green-500/50 bg-green-500/10',
  error: 'border-red-500/50 bg-red-500/10',
  info: 'border-blue-500/50 bg-blue-500/10',
  warning: 'border-yellow-500/50 bg-yellow-500/10'
};

const toastStore = {
  listeners: [],
  notify(t) { this.listeners.forEach(l => l(t)); }
};

export const toast = {
  success: (msg) => toastStore.notify({ type: 'success', message: msg, id: Date.now() }),
  error: (msg) => toastStore.notify({ type: 'error', message: msg, id: Date.now() }),
  info: (msg) => toastStore.notify({ type: 'info', message: msg, id: Date.now() }),
  warning: (msg) => toastStore.notify({ type: 'warning', message: msg, id: Date.now() })
};

export default function Toast() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handler = (t) => {
      setToasts(prev => [...prev, t]);
      setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 3500);
    };
    toastStore.listeners.push(handler);
    return () => {
      toastStore.listeners = toastStore.listeners.filter(l => l !== handler);
    };
  }, []);

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 50, scale: 0.9 }}
            className={`glass border ${colors[t.type]} rounded-xl px-4 py-3 flex items-center gap-3 min-w-[280px] shadow-xl pointer-events-auto`}
          >
            <span>{icons[t.type]}</span>
            <p className="text-sm text-white">{t.message}</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
