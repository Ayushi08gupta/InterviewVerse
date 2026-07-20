import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { reportAPI } from '../services/api';
import Card from '../components/ui/Card';
import ScoreRing from '../components/ui/ScoreRing';
import Button from '../components/ui/Button';
import { toast } from '../components/ui/Toast';

// ─── tiny helpers ─────────────────────────────────────────────────────────────

const scoreColor = (s) => s >= 70 ? 'text-green-400' : s >= 50 ? 'text-yellow-400' : 'text-red-400';
const barColor  = (s) => s >= 70 ? 'bg-green-500' : s >= 50 ? 'bg-yellow-500' : 'bg-red-500';

const scoreLabel = (s) => {
  if (s >= 85) return { text: 'Outstanding',        cls: 'text-green-400' };
  if (s >= 70) return { text: 'Proficient',          cls: 'text-green-400' };
  if (s >= 55) return { text: 'Satisfactory',        cls: 'text-yellow-400' };
  if (s >= 40) return { text: 'Needs Improvement',   cls: 'text-orange-400' };
  return             { text: 'Insufficient',         cls: 'text-red-400' };
};

const STATUS = {
  Strong:           { badge: 'bg-green-500/20 text-green-300 border-green-500/30',   icon: '✅' },
  'Needs Refinement':{ badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30', icon: '✏️' },
  Incorrect:        { badge: 'bg-red-500/20 text-red-300 border-red-500/30',          icon: '❌' },
  Incomplete:       { badge: 'bg-orange-500/20 text-orange-300 border-orange-500/30', icon: '⚠️' },
};

// ─── sub-components ───────────────────────────────────────────────────────────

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

const Bullet = ({ items = [], icon, cls }) => (
  <ul className="space-y-1.5">
    {items.map((t, i) => (
      <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
        <span className={`shrink-0 mt-0.5 text-xs ${cls}`}>{icon}</span>
        {t}
      </li>
    ))}
  </ul>
);

// ─── The main coaching card ───────────────────────────────────────────────────

const CoachCard = ({ qa, index }) => {
  const [open, setOpen] = useState(false);
  const sl     = scoreLabel(qa.score || 0);
  const status = STATUS[qa.answerQualityStatus] || STATUS['Needs Refinement'];
  const isRefine = qa.answerMode === 'refine';

  // What we show as the "coach answer"
  const coachAnswer = isRefine ? qa.refinedAnswer : qa.idealAnswer;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="border border-white/10 rounded-2xl overflow-hidden bg-white/[0.02]"
    >
      {/* ── header row ── */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full text-left px-5 py-4 flex items-start gap-4 hover:bg-white/[0.04] transition-colors"
      >
        <div className="shrink-0 w-9 h-9 rounded-full bg-primary-500/20 flex items-center justify-center text-sm font-bold text-primary-400">
          {index + 1}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white leading-snug">{qa.question}</p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${status.badge}`}>
              {status.icon} {qa.answerQualityStatus}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${
              isRefine
                ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
            }`}>
              {isRefine ? '✏️ Your answer, improved' : '🎯 Correct answer provided'}
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right ml-2">
          <p className={`text-lg font-bold ${scoreColor(qa.score || 0)}`}>
            {qa.score || 0}<span className="text-xs text-gray-500">/100</span>
          </p>
          <p className={`text-xs font-medium ${sl.cls}`}>{sl.text}</p>
        </div>
        <span className="text-gray-500 ml-1 mt-1 text-sm">{open ? '▲' : '▼'}</span>
      </button>

      {/* ── expanded coaching panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-6 pt-4 space-y-5 border-t border-white/10">

              {/* 1 — Your answer */}
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">📝 Your Answer</p>
                <div className="bg-white/5 rounded-xl p-4 text-sm text-gray-300 leading-relaxed whitespace-pre-line border border-white/10">
                  {qa.answer || '(no answer recorded)'}
                </div>
              </div>

              {/* 2a — CORRECT mode: show what was wrong + what was expected */}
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

              {/* 2b — REFINE mode: analysis grid */}
              {isRefine && (
                <div className="grid md:grid-cols-3 gap-4">
                  {qa.whatYouDidWell?.length > 0 && (
                    <div className="border-l-4 border-green-500 pl-3">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">✅ What You Did Well</p>
                      <Bullet items={qa.whatYouDidWell} icon="✓" cls="text-green-400" />
                    </div>
                  )}
                  {qa.whatWasMissing?.length > 0 && (
                    <div className="border-l-4 border-yellow-500 pl-3">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">⚠️ What Was Missing</p>
                      <Bullet items={qa.whatWasMissing} icon="✗" cls="text-yellow-400" />
                    </div>
                  )}
                  {qa.mistakes?.length > 0 && (
                    <div className="border-l-4 border-red-500 pl-3">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">🚫 Mistakes</p>
                      <Bullet items={qa.mistakes} icon="!" cls="text-red-400" />
                    </div>
                  )}
                </div>
              )}

              {/* 3 — The coach answer (refined or correct) */}
              {coachAnswer && (
                <div>
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <p className={`text-xs font-bold uppercase tracking-widest ${isRefine ? 'text-blue-400' : 'text-purple-400'}`}>
                      {isRefine ? '✏️ How You Should Have Said It' : '🎯 How a Strong Candidate Would Answer'}
                    </p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      isRefine ? 'bg-blue-500/20 text-blue-300' : 'bg-purple-500/20 text-purple-300'
                    }`}>
                      {isRefine ? 'Based on your answer — reframed professionally' : 'Personalised to your background'}
                    </span>
                  </div>
                  <div className={`rounded-xl p-5 text-sm text-gray-200 leading-7 whitespace-pre-line border ${
                    isRefine
                      ? 'bg-gradient-to-br from-blue-500/10 to-primary-500/5 border-blue-500/20'
                      : 'bg-gradient-to-br from-purple-500/10 to-primary-500/5 border-purple-500/20'
                  }`}>
                    {coachAnswer}
                  </div>
                </div>
              )}

              {/* 4 — Why this is better + how to improve */}
              <div className="grid md:grid-cols-2 gap-4">
                {qa.whyIdealIsBetter?.length > 0 && (
                  <div className="border-l-4 border-green-500 pl-3">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">💡 Why This Answer Is Better</p>
                    <Bullet items={qa.whyIdealIsBetter} icon="✓" cls="text-green-400" />
                  </div>
                )}
                {qa.improvementSuggestions?.length > 0 && (
                  <div className="border-l-4 border-primary-500 pl-3">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">🔧 How to Improve</p>
                    <Bullet items={qa.improvementSuggestions} icon="→" cls="text-primary-400" />
                  </div>
                )}
              </div>

              {/* 5 — Coach reasoning (subtle) */}
              {qa.reasoning && (
                <div className="flex items-start gap-2 p-3 bg-white/5 rounded-xl border border-white/10">
                  <span className="text-gray-500 shrink-0 text-sm">🧠</span>
                  <p className="text-xs text-gray-500 leading-relaxed italic">
                    <span className="font-semibold text-gray-400">Coach note: </span>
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

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ReportDetailPage() {
  const { id } = useParams();
  const [report, setReport]       = useState(null);
  const [loading, setLoading]     = useState(true);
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

  const radarData = [
    { skill: 'Technical',      score: report.scores?.technical      || 0 },
    { skill: 'Communication',  score: report.scores?.communication  || 0 },
    { skill: 'Confidence',     score: report.scores?.confidence     || 0 },
    { skill: 'Clarity',        score: report.scores?.clarity        || 0 },
    { skill: 'Problem Solving',score: report.scores?.problemSolving || 0 },
    { skill: 'Leadership',     score: report.scores?.leadership     || 0 },
  ];

  const sl = scoreLabel(report.scores?.overall || 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">

      {/* header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <Link to="/reports" className="text-sm text-gray-400 hover:text-white mb-2 inline-block">← All Reports</Link>
          <h1 className="text-2xl font-bold text-white capitalize">
            {report.interviewType} Interview — Coaching Report
          </h1>
          <p className="text-gray-400 mt-1">
            {new Date(report.interviewDate || report.createdAt).toLocaleDateString('en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            })}
          </p>
        </div>
        <Button onClick={handleDownload} loading={downloading} variant="outline">📄 Download PDF</Button>
      </div>

      {/* overall score */}
      <Card className="flex flex-col sm:flex-row items-center gap-8">
        <div className="text-center shrink-0">
          <ScoreRing score={report.scores?.overall || 0} size={120} strokeWidth={8} />
          <p className="text-sm text-gray-400 mt-2">Overall Score</p>
          <p className={`text-sm font-bold mt-1 ${sl.cls}`}>{sl.text}</p>
        </div>
        <div className="flex-1 space-y-4 w-full">
          <ScoreBar label="Technical"      score={report.scores?.technical      || 0} />
          <ScoreBar label="Communication"  score={report.scores?.communication  || 0} />
          <ScoreBar label="Confidence"     score={report.scores?.confidence     || 0} />
          <ScoreBar label="Clarity"        score={report.scores?.clarity        || 0} />
          <ScoreBar label="Problem Solving"score={report.scores?.problemSolving || 0} />
          <ScoreBar label="Leadership"     score={report.scores?.leadership     || 0} />
        </div>
      </Card>

      {/* radar + strengths/weaknesses */}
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
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                    <span className="text-green-400 mt-0.5">✓</span> {s}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {report.weaknesses?.length > 0 && (
            <Card>
              <h3 className="font-bold text-yellow-400 mb-3">⚠️ Areas to Improve</h3>
              <ul className="space-y-2">
                {report.weaknesses.map((w, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                    <span className="text-yellow-400 mt-0.5">→</span> {w}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {/* recommendations */}
      {report.recommendations?.length > 0 && (
        <Card>
          <h3 className="font-bold text-primary-400 mb-4">🎯 Recommendations</h3>
          <div className="grid md:grid-cols-3 gap-4">
            {report.recommendations.map((r, i) => (
              <div key={i} className="glass p-4 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-sm font-bold text-primary-400 mb-2">
                  {i + 1}
                </div>
                <p className="text-sm text-gray-300">{r}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Question-by-question coaching ── */}
      {report.questionsAnalysis?.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-xl font-bold text-white">🧠 Answer Coaching</h2>
            <span className="text-xs bg-primary-500/20 text-primary-300 px-3 py-1 rounded-full">
              {report.questionsAnalysis.length} questions
            </span>
          </div>
          <p className="text-sm text-gray-400 mb-4">
            Each card shows your answer, what was missing, and exactly how you should have said it —
            refined from your own words where possible, or a personalised example where needed.
          </p>
          <div className="space-y-3">
            {report.questionsAnalysis.map((qa, i) => (
              <CoachCard key={i} qa={qa} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* learning roadmap */}
      {report.learningRoadmap?.length > 0 && (
        <Card>
          <h3 className="font-bold text-purple-400 mb-4">🗺️ Personalized Learning Roadmap</h3>
          <div className="space-y-3">
            {report.learningRoadmap.map((step, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="shrink-0 w-7 h-7 rounded-full bg-purple-500/20 flex items-center justify-center text-xs font-bold text-purple-400">
                  {i + 1}
                </div>
                <p className="text-sm text-gray-300 pt-1">{step}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* recruiter perspective */}
      {report.recruiterPerspective && (
        <Card>
          <h3 className="font-bold text-primary-400 mb-3">👔 Recruiter Perspective</h3>
          <div className="bg-white/5 rounded-xl p-5 border border-white/10">
            <p className="text-sm text-gray-300 leading-7 italic">"{report.recruiterPerspective}"</p>
          </div>
        </Card>
      )}

      {/* practice areas */}
      {report.practiceAreas?.length > 0 && (
        <Card>
          <h3 className="font-bold text-yellow-400 mb-4">⭐ Recommended Practice Areas</h3>
          <div className="space-y-2">
            {report.practiceAreas.map((area, i) => (
              <div key={i} className="flex items-start gap-3 p-3 glass rounded-xl">
                <span className="text-yellow-400 text-sm mt-0.5">★</span>
                <p className="text-sm text-gray-300">{area}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

    </div>
  );
}
