import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { adminAPI } from '../services/api';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';

const StatCard = ({ icon, label, value, color }) => (
  <Card>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-3xl font-black text-white">{value}</p>
        <p className="text-sm text-gray-400 mt-1">{label}</p>
      </div>
      <div className="text-4xl">{icon}</div>
    </div>
  </Card>
);

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getStats()
      .then(res => setStats(res.data.stats))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
        <p className="text-gray-400 mt-1">Platform analytics and user management</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="👥" label="Total Users" value={stats?.totalUsers || 0} />
        <StatCard icon="🎯" label="Total Interviews" value={stats?.totalInterviews || 0} />
        <StatCard icon="✅" label="Completed" value={stats?.completedInterviews || 0} />
        <StatCard icon="🔥" label="Active (7d)" value={stats?.activeUsers || 0} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Daily Activity */}
        <Card>
          <h3 className="font-bold text-white mb-4">Daily Interview Activity (30 days)</h3>
          {stats?.dailyActivity?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.dailyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="_id" tick={{ fill: '#6b7280', fontSize: 10 }} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-gray-500 text-center py-16">No activity data yet</p>}
        </Card>

        {/* Interviews by Type */}
        <Card>
          <h3 className="font-bold text-white mb-4">Interviews by Type</h3>
          {stats?.interviewsByType?.length > 0 ? (
            <div className="space-y-4">
              {stats.interviewsByType.map(item => {
                const total = stats.totalInterviews || 1;
                const pct = Math.round((item.count / total) * 100);
                return (
                  <div key={item._id} className="flex items-center gap-3">
                    <Badge type={item._id} className="w-24 justify-center">{item._id}</Badge>
                    <div className="flex-1 bg-white/10 rounded-full h-2">
                      <motion.div
                        className="h-full rounded-full bg-primary-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8 }}
                      />
                    </div>
                    <span className="text-sm text-gray-400 w-16 text-right">{item.count} ({pct}%)</span>
                  </div>
                );
              })}
            </div>
          ) : <p className="text-gray-500 text-center py-16">No data yet</p>}

          <div className="mt-6 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Average Score</span>
              <span className="text-2xl font-black text-white">{stats?.averageScore || 0}/100</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Users */}
      <Card>
        <h3 className="font-bold text-white mb-4">Recent Users</h3>
        {stats?.recentUsers?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-gray-500">
                  <th className="text-left pb-3">User</th>
                  <th className="text-left pb-3">Email</th>
                  <th className="text-center pb-3">Interviews</th>
                  <th className="text-center pb-3">Avg Score</th>
                  <th className="text-right pb-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {stats.recentUsers.map(user => (
                  <tr key={user._id}>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-xs font-bold text-primary-400">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-white font-medium">{user.name}</span>
                      </div>
                    </td>
                    <td className="py-3 text-gray-400">{user.email}</td>
                    <td className="py-3 text-center text-white">{user.interviewCount}</td>
                    <td className="py-3 text-center">
                      <span className={`font-bold ${user.averageScore >= 70 ? 'text-green-400' : user.averageScore >= 50 ? 'text-yellow-400' : 'text-gray-400'}`}>
                        {Math.round(user.averageScore) || 0}
                      </span>
                    </td>
                    <td className="py-3 text-right text-gray-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-gray-500 text-center py-8">No users yet</p>}
      </Card>
    </div>
  );
}
