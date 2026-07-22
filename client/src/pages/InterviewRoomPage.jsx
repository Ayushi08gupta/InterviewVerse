import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import { useVoiceInterview } from '../hooks/useVoiceInterview';
import { interviewAPI } from '../services/api';
import Toast, { toast } from '../components/ui/Toast';
import AIAvatar from '../components/interview/AIAvatar';
import Waveform from '../components/interview/Waveform';
import WebcamPreview from '../components/interview/WebcamPreview';
import QuestionCard from '../components/interview/QuestionCard';
import TranscriptBox from '../components/interview/TranscriptBox';
import MicPermissionScreen from '../components/interview/MicPermissionScreen';
import { MicButton, QuestionTimer } from '../components/interview/MicControls';

// phase: loading | permission | ready | speaking | listening | evaluating | evaluated | completing
export default function InterviewRoomPage() {
  const { id }       = useParams();
  const navigate     = useNavigate();
  const { user }     = useAuth();

  const [interview,   setInterview]   = useState(null);
  const [phase,       setPhase]       = useState('loading');
  const [currentIdx,  setCurrentIdx]  = useState(0);
  const [totalTimer,  setTotalTimer]  = useState(0);
  const [qTimer,      setQTimer]      = useState(0);
  const [qTimerOn,    setQTimerOn]    = useState(false);

  const qStartRef    = useRef(Date.now());
  const totalRef     = useRef(null);
  const qRef         = useRef(null);
  const currentIdxRef = useRef(0);   // always in sync with currentIdx
  const completingRef = useRef(false);

  const {
    isSpeaking, isListening,
    transcript, interimTranscript,
    waveformData, micPermission, speechSupported,
    speak, stopSpeaking,
    startListening, stopListening,
    requestMicPermission, analyzeVoiceMetrics,
    setTranscript,
  } = useVoiceInterview();

  // ── load interview ────────────────────────────────────────────────────────
  useEffect(() => {
    interviewAPI.getById(id)
      .then(res => {
        const iv = res.data.interview;
        if (iv.status === 'completed') { navigate('/reports'); return; }
        setInterview(iv);
        setPhase('permission');
      })
      .catch(() => { toast.error('Interview not found.'); navigate('/dashboard'); });
  }, [id]);

  // ── total timer ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase === 'speaking' || phase === 'listening' || phase === 'evaluated') {
      totalRef.current = setInterval(() => setTotalTimer(t => t + 1), 1000);
    }
    return () => clearInterval(totalRef.current);
  }, [phase]);

  // ── per-question timer ────────────────────────────────────────────────────
  useEffect(() => {
    if (qTimerOn) {
      qRef.current = setInterval(() => setQTimer(t => t + 1), 1000);
    } else {
      clearInterval(qRef.current);
    }
    return () => clearInterval(qRef.current);
  }, [qTimerOn]);

  // keep ref in sync with state
  useEffect(() => { currentIdxRef.current = currentIdx; }, [currentIdx]);

  // ── helpers ───────────────────────────────────────────────────────────────
  const currentQuestion = interview?.questions?.[currentIdx];
  const totalQuestions  = interview?.questions?.length || 0;
  const progress        = totalQuestions > 0 ? (currentIdx / totalQuestions) * 100 : 0;
  const wordCount       = (transcript + interimTranscript).trim().split(/\s+/).filter(Boolean).length;

  const fmtTime = (s) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  // ── mic permission granted → start interview ──────────────────────────────
  const handlePermissionGranted = async () => {
    const ok = await requestMicPermission();
    if (!ok) return;
    try {
      await interviewAPI.start(id);
      setPhase('ready');
    } catch {
      toast.error('Failed to start interview.');
    }
  };

  // ── speak question then auto-start listening ──────────────────────────────
  const askQuestion = async (question) => {
    setPhase('speaking');
    setTranscript('');
    setQTimer(0);
    setQTimerOn(false);
    await speak(question.text);
    setPhase('listening');
    setQTimerOn(true);
    qStartRef.current = Date.now();
    startListening();
  };

  const handleStart = () => askQuestion(currentQuestion);

  // ── stop recording & submit ───────────────────────────────────────────────
  const handleStopAndSubmit = async () => {

  const finalTranscript = stopListening();

  setQTimerOn(false);


  const answer = (finalTranscript || transcript).trim();


  if (!answer || answer.split(/\s+/).length < 3) {

    toast.warning(
      'Answer too short. Please speak a bit more.'
    );

    setPhase('listening');
    startListening();
    return;
  }


  const duration =
    Math.floor(
      (Date.now() - qStartRef.current) / 1000
    );


  const voiceMetrics =
    analyzeVoiceMetrics(
      answer,
      duration
    );


  try {


    await interviewAPI.submitAnswer(id, {

      questionIndex: currentIdx,

      answer,

      timeSpent: duration,

      voiceMetrics

    });



    setInterview(prev => {

      const updated = {
        ...prev,
        questions:[
          ...prev.questions
        ]
      };


      updated.questions[currentIdx] = {

        ...updated.questions[currentIdx],

        answer

      };


      return updated;

    });



    // directly move to next question

    setTimeout(() => {

      handleNext();

    },700);



  } catch(error) {


    console.log(
      "submit answer error",
      error
    );


    toast.error(
      "Failed to submit answer"
    );


    setPhase('listening');

    startListening();

  }

};

  // ── next question or finish ─────────────────────────────────────────────
  const handleComplete = async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    stopSpeaking();
    setPhase('completing');
    try {
      const res = await interviewAPI.complete(id);
      const reportId = res.data?.report?._id;
      if (reportId) {
        navigate(`/reports/${reportId}`, { replace: true });
      } else {
        navigate('/reports', { replace: true });
      }
    } catch (err) {
      console.error('completeInterview error:', err?.response?.data || err.message);
      toast.error('Failed to complete interview.');
      completingRef.current = false;
      setPhase('evaluated');
    }
  };

  const handleNext = async () => {
    const updatedInterview = await interviewAPI.getById(id)
      .then(r => r.data.interview)
      .catch(() => interview);

    // use ref — never stale even inside setTimeout callbacks
    const nextIdx = currentIdxRef.current + 1;

    if (nextIdx >= updatedInterview.questions.length) {
      handleComplete();
      return;
    }

    setInterview(updatedInterview);
    setCurrentIdx(nextIdx);
    currentIdxRef.current = nextIdx;
    setTranscript('');
    setTimeout(() => askQuestion(updatedInterview.questions[nextIdx]), 800);
  };

  const handleAbandon = async () => {
    stopSpeaking();
    stopListening();
    await interviewAPI.abandon(id).catch(() => {});
    navigate('/dashboard');
  };

  // ── permission screen ─────────────────────────────────────────────────────
  if (phase === 'loading') return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400">Loading interview...</p>
      </div>
    </div>
  );

  if (phase === 'permission') return (
    <MicPermissionScreen
      status={micPermission}
      speechSupported={speechSupported}
      onRequest={handlePermissionGranted}
    />
  );

  if (phase === 'completing') return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center">
      <div className="text-center">
        <div className="text-6xl mb-4 animate-bounce">🏁</div>
        <p className="text-white font-bold text-xl">Generating your report...</p>
        <p className="text-gray-400 mt-2">Analysing all your answers</p>
      </div>
    </div>
  );

  // ── main interview room ───────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-dark-400 flex flex-col">

      {/* ── top bar ── */}
      <div className="bg-dark-200/90 backdrop-blur border-b border-white/5 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-primary-500 flex items-center justify-center text-base">⚡</div>
          <div>
            <p className="font-bold text-white text-sm capitalize">{interview?.type} Interview</p>
            <p className="text-xs text-gray-500 capitalize">{interview?.difficulty} · {totalQuestions} questions</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-mono text-sm font-bold text-white">{fmtTime(totalTimer)}</span>
          <span className="text-sm text-gray-400">{currentIdx + 1}/{totalQuestions}</span>
          <button
            onClick={handleAbandon}
            className="text-red-400 hover:text-red-300 text-sm transition-colors"
          >
            Exit
          </button>
        </div>
      </div>

      {/* ── progress bar ── */}
      <div className="h-1 bg-white/5">
        <motion.div
          className="h-full bg-gradient-to-r from-primary-500 to-purple-500"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* ── main content ── */}
      <div className="flex-1 grid lg:grid-cols-3 gap-0 overflow-hidden">

        {/* LEFT — AI avatar */}
        <div className="lg:col-span-1 border-r border-white/5 p-6 flex flex-col items-center justify-center gap-6">
          <AIAvatar
            type={interview?.type}
            isSpeaking={isSpeaking}
            isWaiting={phase === 'evaluating'}
          />

          {/* AI waveform when speaking */}
          {isSpeaking && (
            <div className="w-full">
              <Waveform data={new Array(32).fill(0).map(() => Math.random() * 40 + 5)} isActive />
            </div>
          )}

          {/* question navigator dots */}
          <div className="flex flex-wrap gap-1.5 justify-center">
            {interview?.questions?.map((q, i) => (
              <div
                key={i}
                className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center transition-all ${
                  i === currentIdx
                    ? 'bg-primary-500 text-white'
                    : q.answer
                    ? 'bg-green-500/30 text-green-400'
                    : 'bg-white/10 text-gray-500'
                }`}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>

        {/* CENTER — question + transcript + controls */}
        <div className="lg:col-span-1 p-6 flex flex-col gap-4 border-r border-white/5">

          {/* ready state */}
          {phase === 'ready' && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex-1 flex flex-col items-center justify-center text-center gap-6"
            >
              <div className="glass-card w-full">
                <div className="text-5xl mb-4">🎯</div>
                <h2 className="text-xl font-bold text-white mb-2">Ready to Begin?</h2>
                <p className="text-gray-400 text-sm mb-4">
                  The AI will speak each question aloud. Answer verbally — no typing needed.
                </p>
                <div className="grid grid-cols-3 gap-3 text-center text-sm mb-5">
                  {[
                    [totalQuestions, 'Questions'],
                    [interview?.type, 'Type'],
                    [interview?.difficulty, 'Level'],
                  ].map(([val, label]) => (
                    <div key={label} className="glass p-3 rounded-xl">
                      <p className="font-bold text-white capitalize">{val}</p>
                      <p className="text-gray-500 text-xs">{label}</p>
                    </div>
                  ))}
                </div>
                <button onClick={handleStart} className="btn-primary w-full">
                  🚀 Start Interview
                </button>
              </div>
            </motion.div>
          )}

          {/* active interview */}
          {phase !== 'ready' && (
            <>
              <QuestionCard
                question={currentQuestion}
                index={currentIdx}
                total={totalQuestions}
              />

              <AnimatePresence mode="wait">

<motion.div
key="transcript"
initial={{opacity:0}}
animate={{opacity:1}}
className="flex flex-col gap-3 flex-1"
>

<TranscriptBox
 transcript={transcript}
 interim={interimTranscript}
 isListening={isListening}
 wordCount={wordCount}
/>


{phase === 'speaking' && (

<div className="flex items-center gap-3 glass rounded-xl p-4">

<span className="text-lg">
🔊
</span>


<p className="text-sm text-gray-300">
AI is asking the question — listen carefully.
</p>


</div>

)}


{phase === 'completing' && (

<div className="flex items-center gap-3 glass rounded-xl p-4">

<div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"/>


<p className="text-sm text-gray-300">
Generating report...
</p>


</div>

)}


</motion.div>

</AnimatePresence>
            </>
          )}
        </div>

        {/* RIGHT — webcam + mic controls */}
        <div className="lg:col-span-1 p-6 flex flex-col gap-4">
          <WebcamPreview userName={user?.name} />

          {/* mic controls */}
          {(phase === 'listening' || phase === 'speaking') && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-2xl p-5 flex flex-col items-center gap-4"
            >
              <Waveform data={waveformData} isActive={isListening} />

              <div className="flex items-center gap-6">
                <QuestionTimer seconds={qTimer} />
                <MicButton
                  isListening={isListening}
                  disabled={phase === 'speaking' || phase === 'evaluating'}
                  onStart={() => { setPhase('listening'); startListening(); }}
                  onStop={handleStopAndSubmit}
                />
                <div className="text-center">
                  <p className="text-xs text-gray-500">{wordCount} words</p>
                </div>
              </div>

              <p className="text-xs text-gray-500 text-center">
                {isListening
                  ? 'Speaking... press ⏹ when done'
                  : phase === 'speaking'
                  ? 'Wait for the question to finish'
                  : 'Press 🎤 to start answering'}
              </p>

              {/* re-record option */}
              {isListening && transcript.trim().length > 0 && (
                <button
                  onClick={() => { setTranscript(''); }}
                  className="text-xs text-gray-500 hover:text-yellow-400 transition-colors"
                >
                  🔄 Clear & re-record
                </button>
              )}
            </motion.div>
          )}

         

          {phase === 'evaluated' && (
            <div className="glass rounded-2xl p-4 text-center">
              <p className="text-xs text-gray-400">Answer submitted ✓</p>
              <p className="text-xs text-gray-500 mt-1">Click "Next Question" to continue</p>
            </div>
          )}
        </div>
      </div>

      <Toast />
    </div>
  );
}
