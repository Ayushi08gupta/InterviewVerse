import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { reportAPI } from '../services/api';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import ScoreRing from '../components/ui/ScoreRing';
import Button from '../components/ui/Button';
import { toast } from '../components/ui/Toast';

const ScoreBar = ({ label, score }) => {
  const color = score >= 70 ? 'bg-green-500' : score >= 50 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-4">
      <span className="text-sm text-gray-400 w-36 shrink-0">{label}</span>
      <div className="flex-1 bg-white/10 rounded-full h-2">
        <motion.div className={`h-full rounded-full ${color}`} initial={{ width: 0 }} animate={{ width: `${score}%` }} transition={{ duration: 0.8, delay: 0.2 }} />
      </div>
      <span className="text-sm font-bold text-white w-8 text-right">{score}</span>
    </div>
  );
};

const scoreLabel = (s) => {
  if (s >= 85) return { text: 'Outstanding', cls: 'text-green-400' };
  if (s >= 70) return { text: 'Proficient', cls: 'text-green-400' };
  if (s >= 55) return { text: 'Satisfactory', cls: 'text-yellow-400' };
  if (s >= 40) return { text: 'Needs Improvement', cls: 'text-orange-400' };
  return { text: 'Insufficient', cls: 'text-red-400' };
};

const scoreClass = (s) => s >= 70 ? 'text-green-400' : s >= 50 ? 'text-yellow-400' : 'text-red-400';

const Section = ({ title, icon, children, accent = 'border-primary-500' }) => (
  <div className={`border-l-4 ${accent} pl-4`}>
    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{icon} {title}</h4>
    {children}
  </div>
);

const List = ({ items = [], icon, iconCls }) => (
  <ul className="space-y-1.5">
    {items.map((item, i) => (
      <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
        <span className={`mt-0.5 text-xs shrink-0 ${iconCls}`}>{icon}</span>
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

const STATUS_CONFIG = {
  'Strong':           { badge: 'bg-green-500/20 text-green-300 border-green-500/30',  icon: '✅', label: 'Strong' },
  'Needs Refinement': { badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30', icon: '✏️', label: 'Needs Refinement' },
  'Incorrect':        { badge: 'bg-red-500/20 text-red-300 border-red-500/30',         icon: '❌', label: 'Incorrect' },
  'Incomplete':       { badge: 'bg-orange-500/20 text-orange-300 border-orange-500/30', icon: '⚠️', label: 'Incomplete' },
};

const QuestionCoachCard = ({ qa, index }) => {
  const [open, setOpen] = useState(false);
  const sl = scoreLabel(qa.score || 0);
  const isRefine = qa.answerMode === 'refine';
  const status = STATUS_CONFIG[qa.answerQualityStatus] || STATUS_CONFIG['Needs Refinement'];
  const processedAnswer = isRefine ? qa.refinedAnswer : qa.idealAnswer;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="border border-white/10 rounded-2xl overflow-hidden bg-white/[0.03]"
    >
      {/* ── Header ─────────────────────────────────────── */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full text-left px-5 py-4 flex items-start gap-4 hover:bg-white/[0.04] transition-colors"
      >
        <div className="shrink-0 w-9 h-9 rounded-full bg-primary-500/20 flex items-center justify-center text-sm font-bold text-primary-400">
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white leading-snug">{qa.question}</p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {/* Quality status badge */}
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${status.badge}`}>
              {status.icon} {status.label}
            </span>
            {/* Mode badge */}
            <span className={`text-xs px-2 py-0.5 rounded-full border ${
              isRefine
                ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
            }`}>
              {isRefine ? '✏️ Refined Answer' : '🎯 Correct Answer'}
            </span>
          </div>
        </div>
        <div className="shrink-0 text-right ml-2">
          <p className={`text-lg font-bold ${scoreClass(qa.score || 0)}`}>
            {qa.score || 0}<span className="text-xs text-gray-500">/100</span>
          </p>
          <p className={`text-xs font-medium ${sl.cls}`}>{sl.text}</p>
        </div>
        <span className="text-gray-500 ml-1 mt-1 text-sm">{open ? '▲' : '▼'}</span>
      </button>

      {/* ── Expanded coaching panel ─────────────────── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-6 space-y-5 border-t border-white/10">

              {/* Your full answer */}
              <div className="mt-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">📝 Your Answer</p>
                <div className="bg-white/5 rounded-xl p-4 text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                  {qa.answer || '(no answer recorded)'}
                </div>
              </div>

              {/* ── CORRECT MODE: issue + what was expected ── */}
              {!isRefine && (
                <div className="space-y-3">
                  {qa.issueExplanation && (
                    <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                      <span className="text-red-400 text-lg shrink-0">🚫</span>
                      <div>
                        <p className="text-xs font-bold text-red-400 uppercase tracking-widest mb-1">Issue Identified</p>
                        <p className="text-sm text-red-200 leading-relaxed">{qa.issueExplanation}</p>
                      </div>
                    </div>
                  )}
                  {qa.whatInterviewerExpected && (
                    <div className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                      <span className="text-blue-400 text-lg shrink-0">🎙️</span>
                      <div>
                        <p className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-1">What the Interviewer Expected</p>
                        <p className="text-sm text-blue-200 leading-relaxed">{qa.whatInterviewerExpected}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── REFINE MODE: analysis grid ── */}
              {isRefine && (
                <div className="grid md:grid-cols-3 gap-4">
                  {qa.whatYouDidWell?.length > 0 && (
                    <Section title="What You Did Well" icon="✅" accent="border-green-500">
                      <List items={qa.whatYouDidWell} icon="✓" iconCls="text-green-400" />
                    </Section>
                  )}
                  {qa.whatWasMissing?.length > 0 && (
                    <Section title="What Was Missing" icon="⚠️" accent="border-yellow-500">
                      <List items={qa.whatWasMissing} icon="✗" iconCls="text-yellow-400" />
                    </Section>
                  )}
                  {qa.mistakes?.length > 0 && (
                    <Section title="Mistakes Identified" icon="🚫" accent="border-red-500">
                      <List items={qa.mistakes} icon="!" iconCls="text-red-400" />
                    </Section>
                  )}
                </div>
              )}

              {/* ── Processed answer (refined or correct) ── */}
              {processedAnswer && (
                <div>
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <span className={`text-xs font-bold uppercase tracking-widest ${
                      isRefine ? 'text-blue-400' : 'text-purple-400'
                    }`}>
                      {isRefine ? '✏️ Refined Interview-Ready Answer' : '🎯 Correct Interview-Ready Answer'}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      isRefine
                        ? 'bg-blue-500/20 text-blue-300'
                        : 'bg-purple-500/20 text-purple-300'
                    }`}>
                      {isRefine ? 'Your answer, improved' : 'Authoritative answer'}
                    </span>
                  </div>
                  <div className={`border rounded-xl p-5 text-sm text-gray-200 leading-7 whitespace-pre-line ${
                    isRefine
                      ? 'bg-gradient-to-br from-blue-500/10 to-primary-500/10 border-blue-500/20'
                      : 'bg-gradient-to-br from-purple-500/10 to-primary-500/10 border-purple-500/20'
                  }`}>
                    {processedAnswer}
                  </div>
                </div>
              )}

              {/* ── Why better + improvements ── */}
              <div className="grid md:grid-cols-2 gap-4">
                {qa.whyIdealIsBetter?.length > 0 && (
                  <Section title="Why This Answer Is Better" icon="💡" accent="border-green-500">
                    <List items={qa.whyIdealIsBetter} icon="✓" iconCls="text-green-400" />
                  </Section>
                )}
                {qa.improvementSuggestions?.length > 0 && (
                  <Section title="How to Improve" icon="🔧" accent="border-primary-500">
                    <List items={qa.improvementSuggestions} icon="→" iconCls="text-primary-400" />
                  </Section>
                )}
              </div>

              {/* ── Reasoning ── */}
              {qa.reasoning && (
                <div className="flex items-start gap-3 p-3 bg-white/5 rounded-xl border border-white/10">
                  <span className="text-gray-500 shrink-0 text-sm">🧠</span>
                  <p className="text-xs text-gray-500 leading-relaxed italic">
                    <span className="font-semibold text-gray-400">Coaching logic: </span>
                    {qa.reasoning}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default function ReportDetailPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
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
      const res = await reportAPI.download(id);
      const blob = new Blob([res.data], { type: res.headers['content-type'] || 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `InterviewVerse_CoachReport_${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Coaching report downloaded!');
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

  const radarData = [
    { skill: 'Technical', score: report.scores?.technical || 0 },
    { skill: 'Communication', score: report.scores?.communication || 0 },
    { skill: 'Confidence', score: report.scores?.confidence || 0 },
    { skill: 'Clarity', score: report.scores?.clarity || 0 },
    { skill: 'Problem Solving', score: report.scores?.problemSolving || 0 },
    { skill: 'Leadership', score: report.scores?.leadership || 0 },
  ];

  const sl = scoreLabel(report.scores?.overall || 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <Link to="/reports" className="text-sm text-gray-400 hover:text-white mb-2 inline-block">← All Reports</Link>
          <h1 className="text-2xl font-bold text-white capitalize">{report.interviewType} Interview — Coaching Report</h1>
          <p className="text-gray-400 mt-1">{new Date(report.interviewDate || report.createdAt).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <Button onClick={handleDownload} loading={downloading} variant="outline">📄 Download Full PDF</Button>
      </div>

      {/* ── 1. Overall Evaluation ──────────────────────────────── */}
      <Card className="flex flex-col sm:flex-row items-center gap-8">
        <div className="text-center shrink-0">
          <ScoreRing score={report.scores?.overall || 0} size={120} strokeWidth={8} />
          <p className="text-sm text-gray-400 mt-2">Overall Score</p>
          <p className={`text-sm font-bold mt-1 ${sl.cls}`}>{sl.text}</p>
        </div>
        <div className="flex-1 space-y-4 w-full">
          <ScoreBar label="Technical" score={report.scores?.technical || 0} />
          <ScoreBar label="Communication" score={report.scores?.communication || 0} />
          <ScoreBar label="Confidence" score={report.scores?.confidence || 0} />
          <ScoreBar label="Clarity" score={report.scores?.clarity || 0} />
          <ScoreBar label="Problem Solving" score={report.scores?.problemSolving || 0} />
          <ScoreBar label="Leadership" score={report.scores?.leadership || 0} />
        </div>
      </Card>

      {/* ── 2. Skill Radar + Strengths/Weaknesses ─────────────── */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-bold text-white mb-4">📊 Skill Radar</h3>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(255,255,255,0.1)" />
              <PolarAngleAxis dataKey="skill" tick={{ fill: '#9ca3af', fontSize: 10 }} />
              <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>

        <div className="space-y-4">
          {report.strengths?.length > 0 && (
            <Card>
              <h3 className="font-bold text-green-400 mb-3">💪 Strengths</h3>
              <ul className="space-y-2">
                {report.strengths.map((s, i) => (
                  <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="flex items-start gap-2 text-sm text-gray-300">
                    <span className="text-green-400 mt-0.5">✓</span> {s}
                  </motion.li>
                ))}
              </ul>
            </Card>
          )}
          {report.weaknesses?.length > 0 && (
            <Card>
              <h3 className="font-bold text-yellow-400 mb-3">⚠️ Areas to Improve</h3>
              <ul className="space-y-2">
                {report.weaknesses.map((w, i) => (
                  <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="flex items-start gap-2 text-sm text-gray-300">
                    <span className="text-yellow-400 mt-0.5">→</span> {w}
                  </motion.li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {/* ── 3. Recommendations ────────────────────────────────── */}
      {report.recommendations?.length > 0 && (
        <Card>
          <h3 className="font-bold text-primary-400 mb-4">🎯 Recommendations</h3>
          <div className="grid md:grid-cols-3 gap-4">
            {report.recommendations.map((r, i) => (
              <div key={i} className="glass p-4 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-sm font-bold text-primary-400 mb-2">{i + 1}</div>
                <p className="text-sm text-gray-300">{r}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── 4. Question-by-Question Coaching ──────────────────── */}
      {report.questionsAnalysis?.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-xl font-bold text-white">🧠 Question-by-Question Coaching</h2>
            <span className="text-xs bg-primary-500/20 text-primary-300 px-3 py-1 rounded-full">{report.questionsAnalysis.length} questions</span>
          </div>
          <p className="text-sm text-gray-400 mb-4">Click any question to expand the full coaching analysis, ideal answer, and improvement guide.</p>
          <div className="space-y-3">
            {report.questionsAnalysis.map((qa, i) => (
              <QuestionCoachCard key={i} qa={qa} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* ── 5. Learning Roadmap ────────────────────────────────── */}
      {report.learningRoadmap?.length > 0 && (
        <Card>
          <h3 className="font-bold text-purple-400 mb-4">🗺️ Personalized Learning Roadmap</h3>
          <div className="space-y-3">
            {report.learningRoadmap.map((step, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="flex items-start gap-4">
                <div className="shrink-0 w-7 h-7 rounded-full bg-purple-500/20 flex items-center justify-center text-xs font-bold text-purple-400">{i + 1}</div>
                <p className="text-sm text-gray-300 pt-1">{step}</p>
              </motion.div>
            ))}
          </div>
        </Card>
      )}

      {/* ── 6. Recruiter Perspective ───────────────────────────── */}
      {report.recruiterPerspective && (
        <Card>
          <h3 className="font-bold text-primary-400 mb-3">👔 Recruiter Perspective</h3>
          <div className="bg-white/5 rounded-xl p-5 border border-white/10">
            <p className="text-sm text-gray-300 leading-7 italic">"{report.recruiterPerspective}"</p>
          </div>
        </Card>
      )}

      {/* ── 7. Practice Areas ─────────────────────────────────── */}
      {report.practiceAreas?.length > 0 && (
        <Card>
          <h3 className="font-bold text-yellow-400 mb-4">⭐ Recommended Practice Areas</h3>
          <div className="space-y-2">
            {report.practiceAreas.map((area, i) => (
              <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.08 }} className="flex items-start gap-3 p-3 glass rounded-xl">
                <span className="text-yellow-400 text-sm mt-0.5">★</span>
                <p className="text-sm text-gray-300">{area}</p>
              </motion.div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
