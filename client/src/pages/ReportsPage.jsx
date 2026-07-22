import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { reportAPI } from '../services/api';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import ScoreRing from '../components/ui/ScoreRing';

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [fetchKey, setFetchKey] = useState(0);

  // force re-fetch every time this page is visited
  useEffect(() => { setFetchKey(k => k + 1); }, []);

  useEffect(() => {
    if (fetchKey === 0) return;
    setLoading(true);
    reportAPI.getAll({ page, limit: 10 })
      .then(res => {
        setReports(res.data.reports);
        setTotalPages(res.data.pages);
      })
      .finally(() => setLoading(false));
  }, [page, fetchKey]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Interview Reports</h1>
          <p className="text-gray-400 mt-1">All your interview performance reports</p>
        </div>
        <Link to="/interview/new" className="btn-primary text-sm py-2">+ New Interview</Link>
      </div>

      {reports.length === 0 ? (
        <Card className="text-center py-16">
          <div className="text-6xl mb-4">📋</div>
          <h3 className="text-xl font-bold text-white mb-2">No Reports Yet</h3>
          <p className="text-gray-400 mb-6">Complete your first interview to generate a detailed performance report.</p>
          <Link to="/interview/new" className="btn-primary inline-block">Start Interview</Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {reports.map((report, i) => (
            <motion.div key={report._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link to={`/reports/${report._id}`}>
                <div className="glass-card hover:bg-white/10 transition-all duration-200 cursor-pointer">
                  <div className="flex items-center gap-5">
                    <ScoreRing score={report.scores?.overall || 0} size={64} strokeWidth={5} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-bold text-white capitalize">{report.interviewType} Interview</h3>
                        <Badge type={report.interviewType}>{report.interviewType}</Badge>
                      </div>
                      <p className="text-sm text-gray-400">
                        {new Date(report.createdAt).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                      {report.strengths?.length > 0 && (
                        <p className="text-xs text-gray-500 mt-1 truncate">💪 {report.strengths[0]}</p>
                      )}
                    </div>
                    <div className="hidden md:grid grid-cols-3 gap-4 text-center">
                      {[
                        ['Technical', report.scores?.technical],
                        ['Communication', report.scores?.communication],
                        ['Leadership', report.scores?.leadership]
                      ].map(([label, score]) => (
                        <div key={label}>
                          <p className="text-lg font-bold text-white">{score || 0}</p>
                          <p className="text-xs text-gray-500">{label}</p>
                        </div>
                      ))}
                    </div>
                    <span className="text-gray-500 ml-2">→</span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm py-2 disabled:opacity-40">← Prev</button>
          <span className="text-gray-400 text-sm">{page} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm py-2 disabled:opacity-40">Next →</button>
        </div>
      )}
    </div>
  );
}
