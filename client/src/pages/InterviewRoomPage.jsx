import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { interviewAPI } from '../services/api';
import { useVoiceInterview } from '../hooks/useVoiceInterview';
import { useAuth } from '../hooks/useAuth';
import Toast, { toast } from '../components/ui/Toast';
import ScoreRing from '../components/ui/ScoreRing';

const PERSONAS = {
  hr:          { name: 'Sarah Mitchell', role: 'HR Manager',           emoji: '👩‍💼', color: 'from-blue-500 to-cyan-500' },
  technical:   { name: 'Rajiv Sharma',   role: 'Senior Engineer',      emoji: '👨‍💻', color: 'from-purple-500 to-indigo-500' },
  managerial:  { name: 'David Chen',     role: 'Engineering Director', emoji: '👨‍💼', color: 'from-amber-500 to-orange-500' },
};

// ── Waveform bars ─────────────────────────────────────────────────────────────
function Waveform({ data, active, color = '#6366f1' }) {
  return (
    <div className="flex items-center justify-center gap-[2px] h-10">
      {data.map((v, i) => (
        <motion.div
          key={i}
          className="w-[3px] rounded-full"
          style={{ backgroundColor: color }}
          animate={{ height: active ? `${Math.max(4, v)}px` : '4px' }}
          transition={{ duration: 0.08 }}
        />
      ))}
    </div>
  );
}

// ── Interview timer ───────────────────────────────────────────────────────────
function Timer({ running }) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setS(p => p + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return <span className="font-mono font-bold text-white tabular-nums">{mm}:{ss}</span>;
}

// ── AI Avatar ────────────────────────────────────────────────────────────────
function AIAvatar({ persona, isSpeaking, isWaiting }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <motion.div
          className={`w-24 h-24 rounded-full bg-gradient-to-br ${persona.color} flex items-center justify-center text-5xl shadow-2xl`}
          animate={isSpeaking ? { scale: [1, 1.06, 1] } : { scale: 1 }}
          transition={{ repeat: isSpeaking ? Infinity : 0, duration: 0.7 }}
        >
          {persona.emoji}
        </motion.div>
        {/* status ring */}
        <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-dark-400 flex items-center justify-center text-xs ${isSpeaking ? 'bg-green-500' : isWaiting ? 'bg-yellow-500' : 'bg-gray-600'}`}>
          {isSpeaking ? '🔊' : isWaiting ? '⏳' : '💤'}
        </div>
      </div>
      <div className="text-center">
        <p className="font-bold text-white text-sm">{persona.name}</p>
        <p className="text-xs text-gray-400">{persona.role}</p>
      </div>
      {isSpeaking && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-xs text-green-400 font-medium"
        >
          Speaking...
        </motion.p>
      )}
    </div>
  );
}

// ── Webcam preview ────────────────────────────────────────────────────────────
function WebcamPreview({ userName }) {
  const videoRef = useRef(null);
  const [camOn, setCamOn] = useState(false);

  const startCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCamOn(true);
    } catch {
      toast.info('Camera unavailable — continuing without video.');
    }
  };

  useEffect(() => { startCam(); }, []);

  return (
    <div className="relative w-full aspect-video bg-dark-300 rounded-2xl overflow-hidden border border-white/10">
      <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
      {!camOn && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
          <div className="w-14 h-14 rounded-full bg-primary-500/20 flex items-center justify-center text-2xl font-black text-primary-400">
            {userName?.charAt(0).toUpperCase()}
          </div>
          <p className="text-xs text-gray-500">Camera off</p>
        </div>
      )}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/50 rounded-full px-2 py-1">
        <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
        <span className="text-xs text-white">{userName}</span>
      </div>
    </div>
  );
}

// ── Mic permission screen ─────────────────────────────────────────────────────
function MicPermissionScreen({ onGrant, onDeny }) {
  return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card max-w-md w-full text-center"
      >
        <div className="text-6xl mb-4">🎙️</div>
        <h2 className="text-2xl font-bold text-white mb-2">Microphone Required</h2>
        <p className="text-gray-400 mb-6 text-sm leading-relaxed">
          InterviewVerse needs microphone access to conduct your voice interview.
          Your audio is processed locally — nothing is stored.
        </p>
        <button onClick={onGrant} className="btn-primary w-full mb-3">Allow Microphone</button>
        <button onClick={onDeny} className="text-sm text-gray-500 hover:text-white transition-colors">
          Skip (use text fallback)
        </button>
      </motion.div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function InterviewRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [interview, setInterview]           = useState(null);
  const [currentIdx, setCurrentIdx]         = useState(0);
  const [phase, setPhase]                   = useState('loading'); // loading|permission|ready|speaking|listening|evaluated|completing
  const [evaluation, setEvaluation]         = useState(null);
  const [answers, setAnswers]               = useState([]);        // {transcript, voiceMetrics, evaluation}
  const [questionTimer, setQuestionTimer]   = useState(0);
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [fallbackText, setFallbackText]     = useState('');
  const [showFallback, setShowFallback]     = useState(false);

  const questionTimerRef  = useRef(null);
  const questionStartRef  = useRef(Date.now());
  const silenceTimer      = useRef(null);

  const {
    isSpeaking, isListening, transcript, interimTranscript,
    waveformData, micPermission, speechSupported, recognitionError,
    speak, stopSpeaking, startListening, stopListening,
    requestMicPermission, analyzeVoiceMetrics, setTranscript
  } = useVoiceInterview();

  // ── load interview ──────────────────────────────────────────────────────────
  useEffect(() => {
    interviewAPI.getById(id)
      .then(res => {
        console.log('[InterviewRoom] loaded interview', res.data.interview);
        if (res.data.interview.status === 'completed') { navigate('/reports'); return; }
        setInterview(res.data.interview);
        setPhase('permission');
      })
      .catch((err) => { console.error('[InterviewRoom] getById error', err); toast.error('Interview not found.'); navigate('/dashboard'); });
  }, [id]);

  // ── question timer ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase === 'listening') {
      questionTimerRef.current = setInterval(() => setQuestionTimer(p => p + 1), 1000);
      questionStartRef.current = Date.now();
    } else {
      clearInterval(questionTimerRef.current);
      setQuestionTimer(0);
    }
    return () => clearInterval(questionTimerRef.current);
  }, [phase, currentIdx]);

  // Silence auto-submit disabled — manual Submit Answer required per UX
  useEffect(() => {
    // Keep effect to update UI/cleanup timers only. No auto-submit.
    return () => clearTimeout(silenceTimer.current);
  }, []);

  // ── mic permission ──────────────────────────────────────────────────────────
  const handleGrantMic = async () => {
    const ok = await requestMicPermission();
    if (ok) setPhase('ready');
    else toast.error('Microphone denied. Using text fallback.');
  };

  const handleDenyMic = () => {
    toast.error('Microphone is required for a voice interview. Please allow microphone access to continue.');
    setPhase('permission');
  };

  // ── start interview ─────────────────────────────────────────────────────────
  const startInterview = async () => {
    try {
      await interviewAPI.start(id);
      setInterviewStarted(true);
      setPhase('speaking');
      await speakQuestion(interview.questions[0].text);
    } catch {
      toast.error('Failed to start interview.');
    }
  };

  // ── speak a question then begin listening ───────────────────────────────────
  const speakQuestion = useCallback(async (text) => {
    setPhase('speaking');
    await speak(text);
    // After AI finishes speaking, show ready-to-answer state so candidate controls start
    setPhase('readyToAnswer');
  }, [speak]);

  const startAnswer = useCallback(() => {
    // Candidate explicitly starts recording
    questionStartRef.current = Date.now();
    if (micPermission === 'granted') startListening();
    setPhase('listening');
  }, [micPermission, startListening]);

  // Wrapper handlers (explicit names for debugging & wiring)
  const handleStartRecording = () => {
    console.log('[InterviewRoom] handleStartRecording clicked');
    startAnswer();
  };

  const handleStopRecording = () => {
    console.log('[InterviewRoom] handleStopRecording clicked');
    stopListening();
  };

  // ── submit answer ───────────────────────────────────────────────────────────
  const handleSubmitAnswer = async () => {
    clearTimeout(silenceTimer.current);
    const finalText = stopListening();
    if (!finalText.trim()) { toast.warning('Please say something first.'); return; }

    const duration = Math.floor((Date.now() - questionStartRef.current) / 1000);
    const metrics  = analyzeVoiceMetrics(finalText, duration);

    setPhase('evaluated');
    try {
      console.log('[InterviewRoom] submitting answer', { questionIndex: currentIdx, answer: finalText, timeSpent: duration, voiceMetrics: metrics });
      const res = await interviewAPI.submitAnswer(id, {
        questionIndex: currentIdx,
        answer: finalText,
        timeSpent: duration,
        voiceMetrics: metrics
      });
      console.log('[InterviewRoom] submitAnswer response', res.data);

      const evalData = res.data.evaluation;
      const improvement = res.data.improvement || null;
      setEvaluation(evalData);
      setAnswers(prev => [...prev, { question: interview.questions[currentIdx].text, transcript: finalText, metrics, evaluation: evalData, improvement }]);

      // insert follow-up if added
      if (res.data.followUpAdded && res.data.nextQuestion) {
        setInterview(prev => {
          const updated = { ...prev, questions: [...prev.questions] };
          updated.questions.splice(currentIdx + 1, 0, res.data.nextQuestion);
          return updated;
        });
      }

    } catch (err) {
      console.error('[InterviewRoom] submitAnswer error', err);
      toast.error('Failed to submit answer.');
      setPhase('listening');
    }
  };

  // ── next question ───────────────────────────────────────────────────────────
  const handleNext = async () => {
    const nextIdx = currentIdx + 1;
    if (nextIdx >= interview.questions.length) {
      await finishInterview();
      return;
    }
    setCurrentIdx(nextIdx);
    setEvaluation(null);
    setTranscript('');
    await speakQuestion(interview.questions[nextIdx].text);
  };

  // ── complete ────────────────────────────────────────────────────────────────
  const finishInterview = async () => {
    setPhase('completing');
    try {
      const res = await interviewAPI.complete(id);
      navigate(`/reports/${res.data.report._id}`);
    } catch {
      toast.error('Failed to complete. Try again.');
      setPhase('evaluated');
    }
  };

  // ── re-record ───────────────────────────────────────────────────────────────
  const reRecord = () => {
    setTranscript('');
    setEvaluation(null);
    setPhase('listening');
    if (micPermission === 'granted') startListening();
  };

  // ── exit ────────────────────────────────────────────────────────────────────
  const handleExit = async () => {
    stopSpeaking();
    stopListening();
    await interviewAPI.abandon(id).catch(() => {});
    navigate('/dashboard');
  };

  // ── guards ──────────────────────────────────────────────────────────────────
  if (phase === 'loading' || !interview) return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400 text-sm">Setting up your interview room...</p>
      </div>
    </div>
  );

  if (!speechSupported) return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Speech Recognition is not supported in this browser.</h2>
        <p className="text-gray-400 text-sm">Please use a supported browser (Chrome / Edge) or use the text fallback.</p>
      </div>
    </div>
  );

  if (phase === 'permission') return (
    <MicPermissionScreen onGrant={handleGrantMic} onDeny={handleDenyMic} />
  );

  if (phase === 'completing') return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center">
      <div className="text-center">
        <div className="text-6xl mb-4">🏁</div>
        <h2 className="text-2xl font-bold text-white mb-2">Generating Your Report...</h2>
        <p className="text-gray-400 text-sm">Analyzing your answers, calculating scores.</p>
      </div>
    </div>
  );

  const persona    = PERSONAS[interview.type];
  const question   = interview.questions[currentIdx];
  const totalQ     = interview.questions.length;
  const progress   = ((currentIdx + (phase === 'evaluated' ? 1 : 0)) / totalQ) * 100;
  const qTimer     = `${String(Math.floor(questionTimer / 60)).padStart(2,'0')}:${String(questionTimer % 60).padStart(2,'0')}`;

  return (
    <div className="min-h-screen bg-dark-400 flex flex-col overflow-hidden">

      {/* ── Top bar ── */}
      <div className="bg-dark-200/90 backdrop-blur border-b border-white/5 px-5 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center text-sm">⚡</div>
          <div>
            <p className="text-sm font-bold text-white capitalize">{interview.type} Interview</p>
            <p className="text-xs text-gray-500 capitalize">{interview.difficulty} · {totalQ} questions</p>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <Timer running={interviewStarted} />
          <span className="text-sm text-gray-400">{currentIdx + 1}/{totalQ}</span>
          <button onClick={handleExit} className="text-red-400 hover:text-red-300 text-sm transition-colors">
            End Interview
          </button>
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="h-1 bg-white/5 shrink-0">
        <motion.div className="h-full bg-gradient-to-r from-primary-500 to-purple-500"
          animate={{ width: `${progress}%` }} transition={{ duration: 0.5 }} />
      </div>

      {/* ── Main body ── */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">

        {/* LEFT — AI panel */}
        <div className="lg:w-64 bg-dark-300/40 border-r border-white/5 flex flex-col items-center justify-center gap-6 p-6 shrink-0">
          <AIAvatar persona={persona} isSpeaking={isSpeaking} isWaiting={phase === 'listening'} />
          <Waveform data={waveformData} active={isSpeaking} color="#6366f1" />
          {phase === 'speaking' && (
            <div className="text-xs text-center text-gray-500 px-2">
              AI is reading the question aloud...
            </div>
          )}
        </div>

        {/* CENTER — Main content */}
        <div className="flex-1 flex flex-col p-5 gap-4 min-h-0 overflow-y-auto">

          {/* Ready screen */}
          {phase === 'ready' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex-1 flex items-center justify-center">
              <div className="glass-card max-w-lg w-full text-center">
                <div className="text-5xl mb-4">🎯</div>
                <h2 className="text-2xl font-bold text-white mb-2">Ready to Begin?</h2>
                <p className="text-gray-400 text-sm mb-6">
                  {persona.name} will ask you <strong className="text-white">{totalQ} questions</strong> via voice.
                  Answer verbally — the AI will evaluate your responses in real time.
                </p>
                <div className="grid grid-cols-3 gap-3 mb-6">
                  {[['Type', interview.type], ['Level', interview.difficulty], ['Questions', totalQ]].map(([l, v]) => (
                    <div key={l} className="glass rounded-xl p-3 text-center">
                      <p className="font-bold text-white capitalize">{v}</p>
                      <p className="text-xs text-gray-500">{l}</p>
                    </div>
                  ))}
                </div>
                <button onClick={startInterview} className="btn-primary w-full">🚀 Start Interview</button>
              </div>
            </motion.div>
          )}

          {/* Speaking / Listening / Evaluated */}
          {['speaking', 'listening', 'evaluated', 'readyToAnswer'].includes(phase) && (
            <>
              {/* Question card */}
              <AnimatePresence mode="wait">
                <motion.div key={currentIdx}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="glass rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    {question?.isFollowUp && <span className="text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2 py-0.5 rounded-full">Follow-up</span>}
                    <span className="text-xs text-gray-500 capitalize">{question?.category} · {question?.difficulty}</span>
                    {phase === 'listening' && (
                      <span className="ml-auto text-xs font-mono text-primary-400">{qTimer}</span>
                    )}
                  </div>
                  <p className="text-white text-base leading-relaxed font-medium">{question?.text}</p>
                </motion.div>
              </AnimatePresence>

              {/* Ready to answer */}
              {phase === 'readyToAnswer' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-4 flex-1 flex flex-col gap-3 items-center justify-center">
                  <div className="text-center">
                    <div className="w-28 h-28 rounded-full bg-red-500 flex items-center justify-center text-5xl mb-3 shadow-lg animate-pulse">🎤</div>
                    <p className="text-lg font-semibold text-white mb-2">Ready to Answer</p>
                    <p className="text-sm text-gray-400 mb-4">Click Start Answer when you're ready to speak. Recording will not stop automatically.</p>
                    <div className="flex gap-3">
                      <button onClick={handleStartRecording} className="btn-primary text-lg py-3 px-6">Start Answer 🎙️</button>
                      <button onClick={() => { setPhase('speaking'); speakQuestion(question.text); }} className="btn-secondary text-sm py-3 px-4">Replay Question</button>
                      <button onClick={handleSubmitAnswer} disabled={!transcript.trim()} className="btn-primary text-lg py-3 px-6 disabled:opacity-50">Submit Answer ✓</button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Listening state */}
              {phase === 'listening' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-4 flex-1 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-red-500 flex items-center justify-center text-2xl shadow-lg animate-pulse">🎤</div>
                    <div>
                      <p className="text-sm font-semibold text-white">Listening...</p>
                      <p className="text-xs text-gray-400">{qTimer} · {(transcript).trim().split(/\s+/).filter(Boolean).length} words</p>
                    </div>
                    <div className="ml-auto text-xs text-gray-500">{isListening ? 'Recording...' : 'Recording Stopped'}</div>
                  </div>

                  <Waveform data={waveformData} active={isListening} color="#ef4444" />

                  {/* Editable transcript */}
                  <textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} className="flex-1 bg-black/20 rounded-xl p-3 min-h-[120px] text-sm text-gray-300" />
                  <div className="text-xs text-gray-500 italic">{interimTranscript}</div>
                  {recognitionError && <div className="text-xs text-red-400 mt-2">Speech error: {recognitionError}</div>}

                  <div className="flex gap-3">
                    <button onClick={handleStopRecording} className="btn-secondary text-sm py-2">Stop Recording</button>
                    <button onClick={reRecord} className="btn-secondary text-sm py-2">🔄 Re-record</button>
                    <button
                      onClick={handleSubmitAnswer}
                      disabled={!(transcript.trim() || fallbackText.trim())}
                      className="btn-primary text-sm py-2 flex-1 disabled:opacity-40"
                    >
                      Submit Answer ✓
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Evaluation state */}
              {phase === 'evaluated' && evaluation && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
                  {/* Score */}
                  <div className="glass rounded-2xl p-4 flex items-center gap-5">
                    <ScoreRing score={evaluation.score} size={72} strokeWidth={5} />
                    <div>
                      <p className="text-2xl font-black text-white">{evaluation.score}<span className="text-base text-gray-400">/100</span></p>
                      <p className="text-sm text-gray-300 mt-1">{evaluation.feedback}</p>
                    </div>
                  </div>

                  {/* Voice metrics */}
                  {evaluation.voiceMetrics && (
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        ['Pace', evaluation.voiceMetrics.paceFeedback, evaluation.voiceMetrics.paceFeedback === 'good' ? '✅' : '⚠️'],
                        ['WPM', evaluation.voiceMetrics.wordsPerMinute, '💬'],
                        ['Fillers', evaluation.voiceMetrics.fillerCount, evaluation.voiceMetrics.fillerCount < 3 ? '✅' : '⚠️']
                      ].map(([l, v, icon]) => (
                        <div key={l} className="glass rounded-xl p-3 text-center">
                          <p className="text-lg">{icon}</p>
                          <p className="text-sm font-bold text-white capitalize">{v}</p>
                          <p className="text-xs text-gray-500">{l}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Strength / Improve */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3">
                      <p className="text-xs text-green-400 font-semibold mb-1">💪 Strength</p>
                      <p className="text-xs text-gray-300">{evaluation.strength}</p>
                    </div>
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3">
                      <p className="text-xs text-yellow-400 font-semibold mb-1">📈 Improve</p>
                      <p className="text-xs text-gray-300">{evaluation.improvement}</p>
                    </div>
                  </div>

                  {/* Transcript review */}
                  <div className="glass rounded-xl p-3">
                    <p className="text-xs text-gray-500 mb-1">Your answer transcript:</p>
                    <textarea value={answers[answers.length - 1]?.transcript || ''} readOnly className="w-full bg-transparent text-sm text-gray-300 resize-none" rows={3} />
                  </div>

                  {/* Ideal answer coaching */}
                  {answers[answers.length - 1]?.improvement && (
                    <div className="glass rounded-xl p-3">
                      <p className="text-xs text-gray-500 mb-2">Ideal Answer (Coach)</p>
                      <p className="text-sm text-gray-300 mb-3">{answers[answers.length - 1].improvement.idealAnswer || answers[answers.length - 1].improvement.analysis}</p>

                      <div className="grid grid-cols-2 gap-3 mt-2">
                        <div>
                          <p className="text-xs text-gray-400 mb-1">Missing Points</p>
                          <ul className="text-xs text-gray-300 list-disc list-inside">
                            {(answers[answers.length - 1].improvement.missingPoints || []).map((m,i) => <li key={i}>{m}</li>)}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 mb-1">Mistakes / Weaknesses</p>
                          <ul className="text-xs text-gray-300 list-disc list-inside">
                            {(answers[answers.length - 1].improvement.weaknesses || []).map((w,i) => <li key={i}>{w}</li>)}
                          </ul>
                        </div>
                      </div>

                      {answers[answers.length - 1].improvement.improvementSuggestions && (
                        <div className="mt-3">
                          <p className="text-xs text-gray-400 mb-1">Improvement Tips</p>
                          <ul className="text-xs text-gray-300 list-disc list-inside">
                            {(answers[answers.length - 1].improvement.improvementSuggestions || []).map((s,i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <button onClick={handleNext} className="btn-primary w-full">
                    {currentIdx >= totalQ - 1 ? '🏁 Finish Interview' : 'Next Question →'}
                  </button>
                </motion.div>
              )}
            </>
          )}

          {/* Question navigator */}
          {phase !== 'ready' && (
            <div className="flex flex-wrap gap-1.5 mt-auto pt-2 shrink-0">
              {interview.questions.map((q, i) => (
                <div key={i}
                  className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${
                    i === currentIdx ? 'bg-primary-500 text-white' :
                    i < currentIdx   ? 'bg-green-500/30 text-green-400' :
                                       'bg-white/10 text-gray-500'
                  }`}>
                  {i + 1}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT — Webcam */}
        <div className="lg:w-56 bg-dark-300/40 border-l border-white/5 p-4 flex flex-col gap-4 shrink-0">
          <WebcamPreview userName={user?.name || 'You'} />
          {/* Mic status */}
          <div className={`glass rounded-xl p-3 text-center ${isListening ? 'border-red-500/40' : 'border-white/10'}`}>
            <p className="text-2xl mb-1">{isListening ? '🎙️' : '🔇'}</p>
            <p className="text-xs font-semibold text-white">{isListening ? 'Listening' : 'Mic Off'}</p>
            <p className="text-xs text-gray-500 mt-0.5">{micPermission === 'granted' ? 'Voice active' : 'No mic'}</p>
          </div>
          {/* Confidence indicator */}
          {phase === 'listening' && (
            <div className="glass rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-2">Live confidence</p>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-green-500 rounded-full"
                  animate={{ width: `${Math.min(100, (transcript.split(' ').length / 80) * 100)}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">{transcript.split(' ').filter(Boolean).length} words</p>
            </div>
          )}
        </div>
      </div>

      <Toast />
    </div>
  );
}
