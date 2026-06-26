import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { reportAPI, analyticsAPI } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import ScoreRing from '../components/ui/ScoreRing';

const StatCard = ({ icon, label, value, sub, color = 'primary' }) => (
  <Card className="flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl bg-${color}-500/20`}>
      {icon}
    </div>
    <div>
      <p className="text-2xl font-black text-white">{value}</p>
      <p className="text-sm text-gray-400">{label}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  </Card>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [skillData, setSkillData] = useState([]);
  const [performanceData, setPerformanceData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, skillRes, perfRes] = await Promise.all([
          reportAPI.getDashboard(),
          analyticsAPI.getSkillBreakdown(),
          analyticsAPI.getPerformance()
        ]);
        setStats(dashRes.data.stats);
        setSkillData(skillRes.data.data);
        setPerformanceData(perfRes.data.data.map(d => ({
          date: new Date(d.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          overall: d.scores?.overall || 0,
          technical: d.scores?.technical || 0,
          communication: d.scores?.communication || 0
        })));
      } catch {
        // silently fail on initial load
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
          <p className="text-gray-400 mt-1">Ready for your next mock interview?</p>
        </div>
        <Link to="/interview/new">
          <motion.button whileTap={{ scale: 0.95 }} className="btn-primary">
            🎯 Start Interview
          </motion.button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🎯" label="Total Interviews" value={stats?.totalInterviews || 0} />
        <StatCard icon="📊" label="Average Score" value={stats?.averageScore || 0} sub="out of 100" />
        <StatCard icon="🏆" label="Highest Score" value={stats?.highestScore || 0} sub="personal best" />
        <StatCard icon="📋" label="Reports" value={stats?.totalInterviews || 0} sub="available" />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-bold text-white mb-4">Performance Trend</h3>
          {performanceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="#6b7280" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                <Line type="monotone" dataKey="overall" stroke="#6366f1" strokeWidth={2} dot={{ fill: '#6366f1', r: 3 }} name="Overall" />
                <Line type="monotone" dataKey="technical" stroke="#a78bfa" strokeWidth={2} dot={{ fill: '#a78bfa', r: 3 }} name="Technical" />
                <Line type="monotone" dataKey="communication" stroke="#34d399" strokeWidth={2} dot={{ fill: '#34d399', r: 3 }} name="Communication" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-[220px] text-gray-500">
              <span className="text-4xl mb-3">📈</span>
              <p>Complete interviews to see your trend</p>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-lg font-bold text-white mb-4">Skill Breakdown</h3>
          {skillData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={skillData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="skill" tick={{ fill: '#9ca3af', fontSize: 11 }} />
                <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
                <Tooltip contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-[220px] text-gray-500">
              <span className="text-4xl mb-3">🎯</span>
              <p>Complete interviews to see breakdown</p>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Reports */}
      <Card>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-white">Recent Interviews</h3>
          <Link to="/reports" className="text-sm text-primary-400 hover:text-primary-300">View All →</Link>
        </div>

        {stats?.recentReports?.length > 0 ? (
          <div className="space-y-3">
            {stats.recentReports.map((report, i) => (
              <motion.div key={report._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                <Link to={`/reports/${report._id}`} className="flex items-center justify-between p-4 glass rounded-xl hover:bg-white/10 transition-all">
                  <div className="flex items-center gap-4">
                    <ScoreRing score={report.scores?.overall || 0} size={48} strokeWidth={4} />
                    <div>
                      <div className="font-semibold text-white capitalize">{report.interviewType} Interview</div>
                      <div className="text-xs text-gray-500">{new Date(report.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <Badge type={report.interviewType}>{report.interviewType}</Badge>
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <span className="text-5xl mb-3 block">🎯</span>
            <p className="font-medium">No interviews yet</p>
            <p className="text-sm mt-1">Start your first mock interview to see results here</p>
            <Link to="/interview/new" className="inline-block mt-4 btn-primary text-sm py-2">
              Start Interview
            </Link>
          </div>
        )}
      </Card>

      {/* Score by type */}
      {stats?.scoresByType && Object.keys(stats.scoresByType).length > 0 && (
        <div className="grid md:grid-cols-3 gap-4">
          {Object.entries(stats.scoresByType).map(([type, data]) => (
            <Card key={type} className="text-center">
              <Badge type={type} className="mb-3">{type.toUpperCase()}</Badge>
              <div className="text-3xl font-black text-white mt-2">{data.average}</div>
              <div className="text-sm text-gray-400 mt-1">{data.count} interview{data.count !== 1 ? 's' : ''}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
