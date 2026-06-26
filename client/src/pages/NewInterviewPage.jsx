import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { interviewAPI, resumeAPI } from '../services/api';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { toast } from '../components/ui/Toast';

const INTERVIEW_TYPES = [
  { value: 'hr', label: 'HR Interview', icon: '🤝', desc: 'Behavioral, strengths, weaknesses, teamwork, goals', color: 'blue' },
  { value: 'technical', label: 'Technical Interview', icon: '💻', desc: 'Skills-based questions from your resume and expertise', color: 'purple' },
  { value: 'managerial', label: 'Managerial Interview', icon: '📊', desc: 'Leadership, ownership, communication, decision-making', color: 'amber' }
];

const DIFFICULTIES = [
  { value: 'beginner', label: 'Beginner', icon: '🌱', desc: 'Entry-level, basic concepts' },
  { value: 'intermediate', label: 'Intermediate', icon: '⚡', desc: 'Mid-level, practical knowledge' },
  { value: 'advanced', label: 'Advanced', icon: '🔥', desc: 'Senior-level, deep expertise' }
];

export default function NewInterviewPage() {
  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState({ type: '', difficulty: 'intermediate', jobRole: '', skills: [] });
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    resumeAPI.getMy().then(res => setResume(res.data.resume)).catch(() => {});
  }, []);

  const handleCreate = async () => {
    if (!selected.type) { toast.error('Please select an interview type.'); return; }
    setLoading(true);
    try {
      const res = await interviewAPI.create({
        type: selected.type,
        difficulty: selected.difficulty,
        jobRole: selected.jobRole,
        skills: selected.skills
      });
      toast.success('Interview created! Get ready...');
      setTimeout(() => navigate(`/interview/${res.data.interview._id}`), 500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create interview.');
    } finally {
      setLoading(false);
    }
  };

  const addSkill = (skill) => {
    if (skill && !selected.skills.includes(skill)) {
      setSelected(prev => ({ ...prev, skills: [...prev.skills, skill] }));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">New Interview</h1>
        <p className="text-gray-400 mt-1">Configure your AI-powered mock interview session</p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2">
        {[1, 2, 3].map(s => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= s ? 'bg-primary-500 text-white' : 'bg-white/10 text-gray-500'}`}>
              {s}
            </div>
            {s < 3 && <div className={`flex-1 h-px w-20 ${step > s ? 'bg-primary-500' : 'bg-white/10'}`} />}
          </div>
        ))}
        <div className="ml-4 text-sm text-gray-400">
          {step === 1 ? 'Select Type' : step === 2 ? 'Choose Difficulty' : 'Customize & Start'}
        </div>
      </div>

      {/* Step 1: Interview Type */}
      {step === 1 && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          <h2 className="text-xl font-bold text-white">What type of interview?</h2>
          <div className="grid gap-4">
            {INTERVIEW_TYPES.map(type => (
              <motion.button
                key={type.value}
                whileTap={{ scale: 0.98 }}
                onClick={() => { setSelected(prev => ({ ...prev, type: type.value })); setStep(2); }}
                className={`text-left p-5 rounded-2xl border-2 transition-all duration-200 ${selected.type === type.value ? 'border-primary-500 bg-primary-500/10' : 'border-white/10 hover:border-white/30 glass'}`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-4xl">{type.icon}</span>
                  <div>
                    <p className="font-bold text-white text-lg">{type.label}</p>
                    <p className="text-gray-400 text-sm mt-0.5">{type.desc}</p>
                  </div>
                  <div className="ml-auto">
                    <div className={`w-5 h-5 rounded-full border-2 ${selected.type === type.value ? 'border-primary-500 bg-primary-500' : 'border-gray-500'}`} />
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Step 2: Difficulty */}
      {step === 2 && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          <h2 className="text-xl font-bold text-white">Select difficulty level</h2>
          <div className="grid gap-4">
            {DIFFICULTIES.map(d => (
              <motion.button
                key={d.value}
                whileTap={{ scale: 0.98 }}
                onClick={() => { setSelected(prev => ({ ...prev, difficulty: d.value })); setStep(3); }}
                className={`text-left p-5 rounded-2xl border-2 transition-all duration-200 ${selected.difficulty === d.value ? 'border-primary-500 bg-primary-500/10' : 'border-white/10 hover:border-white/30 glass'}`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-3xl">{d.icon}</span>
                  <div>
                    <p className="font-bold text-white">{d.label}</p>
                    <p className="text-gray-400 text-sm">{d.desc}</p>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
          <button onClick={() => setStep(1)} className="text-gray-400 hover:text-white text-sm">← Back</button>
        </motion.div>
      )}

      {/* Step 3: Customize */}
      {step === 3 && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
          <h2 className="text-xl font-bold text-white">Customize your interview</h2>

          <Card>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Target Role (optional)</label>
                <input
                  className="input-field"
                  placeholder="e.g. Frontend Developer, Product Manager"
                  value={selected.jobRole}
                  onChange={e => setSelected(prev => ({ ...prev, jobRole: e.target.value }))}
                />
              </div>

              {selected.type === 'technical' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Focus Skills (optional)</label>
                  {resume?.parsedData?.skills?.length > 0 ? (
                    <>
                      <p className="text-xs text-gray-500 mb-2">Click skills from your resume or add custom ones:</p>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {resume.parsedData.skills.slice(0, 12).map(skill => (
                          <button
                            key={skill}
                            onClick={() => addSkill(skill)}
                            className={`text-xs px-2.5 py-1 rounded-full border transition-all ${selected.skills.includes(skill) ? 'bg-primary-500 text-white border-primary-500' : 'bg-white/5 text-gray-300 border-white/20 hover:border-primary-500/50'}`}
                          >
                            {skill}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-gray-500 mb-2">Upload a resume to auto-populate skills</p>
                  )}
                  <input
                    className="input-field"
                    placeholder="Add custom skill (press Enter)"
                    onKeyDown={e => { if (e.key === 'Enter') { addSkill(e.target.value); e.target.value = ''; } }}
                  />
                  {selected.skills.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selected.skills.map(s => (
                        <span key={s} className="text-xs bg-primary-500/20 text-primary-300 px-2 py-1 rounded-full flex items-center gap-1">
                          {s}
                          <button onClick={() => setSelected(prev => ({ ...prev, skills: prev.skills.filter(x => x !== s) }))}>×</button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* Summary */}
          <Card glass={false} className="bg-primary-500/10 border border-primary-500/30">
            <h3 className="font-bold text-white mb-3">Interview Summary</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-400">Type:</span> <span className="text-white capitalize">{selected.type}</span></div>
              <div><span className="text-gray-400">Difficulty:</span> <span className="text-white capitalize">{selected.difficulty}</span></div>
              <div><span className="text-gray-400">Questions:</span> <span className="text-white">8 adaptive</span></div>
              <div><span className="text-gray-400">Duration:</span> <span className="text-white">~30 minutes</span></div>
            </div>
          </Card>

          <div className="flex gap-4">
            <button onClick={() => setStep(2)} className="btn-secondary flex-1">← Back</button>
            <Button onClick={handleCreate} loading={loading} className="flex-1 justify-center">
              🚀 Start Interview
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
