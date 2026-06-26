import { useState, useEffect, useRef, useCallback } from 'react';

const FILLER_WORDS = ['um', 'uh', 'like', 'you know', 'basically', 'literally', 'actually', 'so', 'right', 'okay'];

export const useVoiceInterview = () => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [waveformData, setWaveformData] = useState(new Array(32).fill(2));
  const [micPermission, setMicPermission] = useState('pending'); // pending | granted | denied
  const [speechSupported, setSpeechSupported] = useState(true);
  const [recognitionError, setRecognitionError] = useState(null);

  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const micStreamRef = useRef(null);
  const animFrameRef = useRef(null);
  const isListeningRef = useRef(false);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.log('[VoiceHook] SpeechRecognition not available');
      setSpeechSupported(false);
      return;
    }
    console.log('[VoiceHook] SpeechRecognition available');
    setSpeechSupported(true);

    return () => {
      // cleanup handles any live recognition
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) { /* ignore */ }
        recognitionRef.current = null;
      }
      stopWaveform();
      synthRef.current?.cancel();
    };
  }, []);

  const requestMicPermission = useCallback(async () => {
    try {
      console.log('[VoiceHook] requesting mic permission via getUserMedia');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      setMicPermission('granted');
      console.log('[VoiceHook] mic permission granted');

      // initialize recognition now that mic access is granted
      try { initRecognition(); } catch (err) { console.warn('[VoiceHook] initRecognition call failed', err); }

      // setup audio analyser for waveform
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      audioContextRef.current = ctx;
      analyserRef.current = analyser;

      return true;
    } catch (err) {
      console.log('[VoiceHook] getUserMedia failed', err);
      setMicPermission('denied');
      return false;
    }
  }, []);

  const startWaveform = useCallback(() => {
    if (!analyserRef.current) return;
    const draw = () => {
      const data = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteFrequencyData(data);
      const normalized = Array.from(data).slice(0, 32).map(v => Math.max(2, (v / 255) * 60));
      setWaveformData(normalized);
      animFrameRef.current = requestAnimationFrame(draw);
    };
    draw();
  }, []);

  const stopWaveform = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setWaveformData(new Array(32).fill(2));
  }, []);

  const initRecognition = useCallback(() => {
    if (recognitionRef.current) return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('[VoiceHook] initRecognition: SpeechRecognition not available');
      setSpeechSupported(false);
      return;
    }
    console.log('[VoiceHook] initRecognition creating recognition instance');
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log('[VoiceHook] recognition.onstart');
    };

    recognition.onresult = (e) => {
      console.log('[VoiceHook] recognition.onresult', e);
      let final = '';
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += text + ' ';
        else interim += text;
      }
      if (final) {
        console.log('[VoiceHook] final chunk:', final);
        setTranscript(prev => {
          console.log('[VoiceHook] setTranscript prev:', prev, ' + final:', final);
          return prev + final;
        });
      }
      setInterimTranscript(interim);
    };

    recognition.onerror = (e) => {
      console.log('[VoiceHook] recognition.onerror', e);
      // Surface error to UI for debugging
      try { setRecognitionError(e?.error || (e?.message ? e.message : JSON.stringify(e))); } catch (ee) { console.warn('[VoiceHook] setRecognitionError failed', ee); }
      if (e.error === 'not-allowed') {
        console.log('[VoiceHook] mic permission denied by browser');
        setMicPermission('denied');
      }
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        console.log('[VoiceHook] non-recoverable recognition error:', e.error);
        setIsListening(false);
        isListeningRef.current = false;
      }
    };

    recognition.onend = () => {
      console.log('[VoiceHook] recognition.onend, shouldRestart=', isListeningRef.current);
      if (isListeningRef.current) {
        try { recognition.start(); console.log('[VoiceHook] recognition restarted'); } catch (err) { console.warn('[VoiceHook] restart failed', err); }
      }
    };

    recognitionRef.current = recognition;
  }, []);

  const speak = useCallback((text, onEnd) => {
    return new Promise((resolve) => {
      console.log('[VoiceHook] speak requested:', text);
      synthRef.current?.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.volume = 1;

      // pick a good voice if available
      const voices = synthRef.current?.getVoices() || [];
      const preferred = voices.find(v =>
        v.name.includes('Google US English') ||
        v.name.includes('Microsoft David') ||
        v.name.includes('Alex') ||
        (v.lang === 'en-US' && !v.localService)
      ) || voices.find(v => v.lang?.startsWith('en'));
      if (preferred) utterance.voice = preferred;

      utterance.onstart = () => { console.log('[VoiceHook] speak.onstart'); setIsSpeaking(true); };
      utterance.onend = () => {
        console.log('[VoiceHook] speak.onend');
        setIsSpeaking(false);
        onEnd?.();
        resolve();
      };
      utterance.onerror = (err) => {
        console.log('[VoiceHook] speak.onerror', err);
        setIsSpeaking(false);
        resolve();
      };

      synthRef.current?.speak(utterance);
    });
  }, []);

  const stopSpeaking = useCallback(() => {
    synthRef.current?.cancel();
    setIsSpeaking(false);
  }, []);

  const startListening = useCallback(() => {
    console.log('[VoiceHook] startListening invoked, recognitionRef=', recognitionRef.current, 'micPermission=', micPermission);
    if (micPermission !== 'granted') { console.warn('[VoiceHook] startListening blocked: micPermission=', micPermission); return; }
    try {
      initRecognition();
    } catch (err) { console.warn('[VoiceHook] initRecognition failed', err); }
    if (!recognitionRef.current) { console.warn('[VoiceHook] startListening: recognition not available after init'); return; }
    console.log('[VoiceHook] startListening - starting recognition');
    setTranscript('');
    setInterimTranscript('');
    isListeningRef.current = true;
    try {
      recognitionRef.current.start();
      setIsListening(true);
      startWaveform();
      console.log('[VoiceHook] recognition.start() called');
    } catch (err) { console.warn('[VoiceHook] recognition.start error', err); isListeningRef.current = false; setIsListening(false); }
  }, [micPermission, startWaveform, initRecognition]);

  const stopListening = useCallback(() => {
    console.log('[VoiceHook] stopListening current transcript=', transcript);
    isListeningRef.current = false;
    try { recognitionRef.current?.stop(); } catch (err) { console.warn('[VoiceHook] recognition.stop error', err); }
    setIsListening(false);
    setInterimTranscript('');
    stopWaveform();
    return transcript;
  }, [transcript, stopWaveform]);

  const analyzeVoiceMetrics = useCallback((text, durationSeconds) => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const wordsPerMinute = durationSeconds > 0 ? Math.round((wordCount / durationSeconds) * 60) : 0;

    const fillerCount = words.filter(w =>
      FILLER_WORDS.includes(w.toLowerCase().replace(/[.,!?]/g, ''))
    ).length;

    const fillerRatio = wordCount > 0 ? fillerCount / wordCount : 0;
    const paceFeedback = wordsPerMinute < 100 ? 'slow' : wordsPerMinute > 180 ? 'fast' : 'good';

    const confidenceScore = Math.max(10, Math.min(100,
      100 - (fillerRatio * 150) - (paceFeedback === 'slow' ? 10 : paceFeedback === 'fast' ? 8 : 0)
    ));

    return {
      wordCount,
      wordsPerMinute,
      fillerCount,
      fillerWords: words.filter(w => FILLER_WORDS.includes(w.toLowerCase().replace(/[.,!?]/g, ''))),
      paceFeedback,
      confidenceScore: Math.round(confidenceScore)
    };
  }, []);

  return {
    isSpeaking,
    isListening,
    transcript,
    interimTranscript,
    waveformData,
    micPermission,
    speechSupported,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
    requestMicPermission,
    analyzeVoiceMetrics,
    setTranscript
  };
};
