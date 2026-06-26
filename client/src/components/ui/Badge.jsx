const colorMap = {
  hr: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
  technical: 'bg-purple-500/20 text-purple-400 border border-purple-500/30',
  managerial: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  completed: 'bg-green-500/20 text-green-400 border border-green-500/30',
  pending: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
  'in-progress': 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
  abandoned: 'bg-red-500/20 text-red-400 border border-red-500/30',
  admin: 'bg-primary-500/20 text-primary-400 border border-primary-500/30',
  candidate: 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
};

export default function Badge({ children, type, className = '' }) {
  return (
    <span className={`badge ${colorMap[type] || 'bg-gray-500/20 text-gray-400'} ${className}`}>
      {children}
    </span>
  );
}
