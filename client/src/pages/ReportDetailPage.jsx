import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { reportAPI } from '../services/api';
import Card from '../components/ui/Card';
import ScoreRing from '../components/ui/ScoreRing';
import Button from '../components/ui/Button';
import { toast } from '../components/ui/Toast';

const scoreColor = (s) => s >= 70 ? 'text-green-400' : s >= 50 ? 'text-yellow-400' : 'text-red-400';
const barColor   = (s) => s >= 70 ? 'bg-green-500'  : s >= 50 ? 'bg-yellow-500'  : 'bg-red-500';

const scoreLabel = (s) => {
  if (s >= 85) return { text: 'Outstanding',      cls: 'text-green-400' };
  if (s >= 70) return { text: 'Proficient',        cls: 'text-green-400' };
  if (s >= 55) return { text: 'Satisfactory',      cls: 'text-yellow-400' };
  if (s >= 40) return { text: 'Needs Improvement', cls: 'text-orange-400' };
  return             { text: 'Insufficient',       cls: 'text-red-400' };
};

const ScoreBar = ({ label, score }) => (
  <div className="flex items-center gap-4">
    <span className="text-sm text-gray-400 w-36 shrink-0">{label}</span>
    <div className="flex-1 bg-white/10 rounded-full h-2">
      <motion.div
        className={`h-full rounded-full ${barColor(score)}`}
        initial={{ width: 0 }}
        animate={{ width: `${score}%` }}
        transition={{ duration: 0.8, delay: 0.2 }}
      />
    </div>
    <span className={`text-sm font-bold w-8 text-right ${scoreColor(score)}`}>{score}</span>
  </div>
);

// ── Answer Card — the core of the report ─────────────────────────────────────
const AnswerCard = ({ qa, index }) => {
  const isStrong   = qa.answerMode === 'refine';
  const framedAnswer = isStrong ? qa.refinedAnswer : qa.idealAnswer;
  const tips = qa.improvementSuggestions || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="border border-white/10 rounded-2xl overflow-hidden bg-white/[0.02]"
    >
      {/* question header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-start gap-3">
        <div className="shrink-0 w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-sm font-bold text-primary-400">
          {index + 1}
        </div>
        <p className="text-sm font-semibold text-white leading-snug pt-1">{qa.question}</p>
      </div>

      <div className="px-5 py-5 space-y-4">

        {/* YOUR ANSWER */}
        <div>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Your Answer</p>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-gray-300 leading-relaxed whitespace-pre-line">
            {qa.answer && qa.answer.trim() ? qa.answer : <span className="italic text-gray-500">No answer recorded</span>}
          </div>
        </div>

        {/* FRAMED ANSWER */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <p className="text-xs font-bold text-green-400 uppercase tracking-widest">
              {isStrong ? '✏️ How You Should Have Said It' : '🎯 Ideal Answer'}
            </p>
            <span className="text-xs text-gray-500">
              {isStrong ? '— your answer, reframed professionally' : '— how a strong candidate would answer'}
            </span>
          </div>
          <div className="bg-gradient-to-br from-green-500/10 to-primary-500/5 border border-green-500/20 rounded-xl p-4 text-sm text-gray-200 leading-7 whitespace-pre-line">
            {framedAnswer || <span className="italic text-gray-500">AI coaching not available for this answer</span>}
          </div>
        </div>

        {/* TIPS */}
        {tips.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tips.map((tip, i) => (
              <span key={i} className="text-xs bg-primary-500/10 text-primary-300 border border-primary-500/20 px-3 py-1.5 rounded-full">
                💡 {tip}
              </span>
            ))}
          </div>
        )}

      </div>
    </motion.div>
  );
};

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ReportDetailPage() {
  const { id } = useParams();
  const [report, setReport]           = useState(null);
  const [loading, setLoading]         = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    reportAPI.getById(id)
      .then(res => setReport(res.data.report))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res  = await reportAPI.download(id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `InterviewVerse_Report_${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Report downloaded!');
    } catch {
      toast.error('Download failed. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!report) return (
    <div className="text-center py-16">
      <p className="text-gray-400">Report not found.</p>
      <Link to="/reports" className="text-primary-400 mt-4 inline-block">← Back to Reports</Link>
    </div>
  );

  const sl = scoreLabel(report.scores?.overall || 0);

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">

      {/* ── Header ── */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <Link to="/reports" className="text-sm text-gray-400 hover:text-white mb-2 inline-block">← All Reports</Link>
          <h1 className="text-2xl font-bold text-white capitalize">
            {report.interviewType} Interview Report
          </h1>
          <p className="text-gray-400 mt-1 text-sm">
            {new Date(report.interviewDate || report.createdAt).toLocaleDateString('en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            })}
          </p>
        </div>
        <Button onClick={handleDownload} loading={downloading} variant="outline">📄 Download PDF</Button>
      </div>

      {/* ── Overall Score ── */}
      <Card className="flex flex-col sm:flex-row items-center gap-8">
        <div className="text-center shrink-0">
          <ScoreRing score={report.scores?.overall || 0} size={110} strokeWidth={8} />
          <p className="text-sm text-gray-400 mt-2">Overall Score</p>
          <p className={`text-sm font-bold mt-1 ${sl.cls}`}>{sl.text}</p>
        </div>
        <div className="flex-1 space-y-3 w-full">
          <ScoreBar label="Technical"       score={report.scores?.technical      || 0} />
          <ScoreBar label="Communication"   score={report.scores?.communication  || 0} />
          <ScoreBar label="Confidence"      score={report.scores?.confidence     || 0} />
          <ScoreBar label="Clarity"         score={report.scores?.clarity        || 0} />
          <ScoreBar label="Problem Solving" score={report.scores?.problemSolving || 0} />
          <ScoreBar label="Leadership"      score={report.scores?.leadership     || 0} />
        </div>
      </Card>

      {/* ── Strengths ── */}
      {report.strengths?.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-green-400 mb-4">💪 Strengths</h2>
          <ul className="space-y-3">
            {report.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 text-xs font-bold mt-0.5">✓</span>
                <p className="text-sm text-gray-300 leading-relaxed">{s}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* ── Weaknesses ── */}
      {report.weaknesses?.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-yellow-400 mb-4">⚠️ Areas to Improve</h2>
          <ul className="space-y-3">
            {report.weaknesses.map((w, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-yellow-500/20 flex items-center justify-center text-yellow-400 text-xs font-bold mt-0.5">!</span>
                <p className="text-sm text-gray-300 leading-relaxed">{w}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* ── Answer Review ── */}
      {report.questionsAnalysis?.length > 0 && (
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-white">📝 Answer Review</h2>
            <p className="text-sm text-gray-400 mt-1">
              Your answer vs how it should have been said — study these to improve fast.
            </p>
          </div>
          <div className="space-y-4">
            {report.questionsAnalysis.map((qa, i) => (
              <AnswerCard key={i} qa={qa} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* ── Recommendations ── */}
      {report.recommendations?.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-primary-400 mb-4">🎯 Recommendations</h2>
          <ul className="space-y-3">
            {report.recommendations.map((r, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 text-xs font-bold mt-0.5">{i + 1}</span>
                <p className="text-sm text-gray-300 leading-relaxed">{r}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* ── Recruiter Perspective ── */}
      {report.recruiterPerspective && (
        <Card>
          <h2 className="text-lg font-bold text-primary-400 mb-3">👔 Recruiter Perspective</h2>
          <div className="bg-white/5 rounded-xl p-5 border border-white/10">
            <p className="text-sm text-gray-300 leading-7 italic">"{report.recruiterPerspective}"</p>
          </div>
        </Card>
      )}

    </div>
  );
}
