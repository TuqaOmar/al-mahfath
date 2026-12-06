import { useState, useRef, useEffect, useCallback } from 'react';
import { fetchWithAuth } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { getScoringMode } from '../lib/recitationScoring';

const createSessionId = () => globalThis.crypto?.randomUUID?.() || `practice_${Date.now()}_${Math.random().toString(36).slice(2)}`;

export function useRecitationRecorder() {
  const { refreshUserData } = useAuth();
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(null);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);
  const listeningRef = useRef(false);
  const committedTextRef = useRef('');
  const transcriptBufferRef = useRef('');
  const sessionIdRef = useRef(null);
  const textAttemptRef = useRef(null);

  const clearResult = useCallback(() => {
    setAnalysisResult(null);
    setError(null);
    setLiveTranscript('');
    setSaveSuccess(false);
    setDuration(0);
    transcriptBufferRef.current = '';
    sessionIdRef.current = null;
    textAttemptRef.current = null;
  }, []);

  const startRecording = useCallback(async () => {
    sessionIdRef.current = createSessionId();
    setError(null);
    setAnalysisResult(null);
    setLiveTranscript('');
    setSaveSuccess(false);
    setDuration(0);
    transcriptBufferRef.current = '';
    audioChunksRef.current = [];

    // 1. Initialize Web Speech Recognition if available (Arabic).
    // Browsers end recognition after a pause or about a minute; while recording we start a
    // new one and keep the text so far, so a whole page can be recited in one go and the
    // live follow-along view keeps moving.
    listeningRef.current = true;
    committedTextRef.current = '';
    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const startRecognition = () => {
          const recognition = new SpeechRecognition();
          recognition.lang = 'ar-SA';
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.maxAlternatives = 1;

          recognition.onresult = (event) => {
            let currentText = '';
            for (let i = 0; i < event.results.length; i++) {
              currentText += event.results[i][0].transcript + ' ';
            }
            const cleanText = `${committedTextRef.current} ${currentText}`.trim();
            transcriptBufferRef.current = cleanText;
            setLiveTranscript(cleanText);
          };

          recognition.onerror = (e) => {
            console.warn('[RecitationRecorder] SpeechRecognition event:', e.error);
            if (e.error === 'not-allowed' || e.error === 'service-not-allowed') listeningRef.current = false;
          };

          recognition.onend = () => {
            if (!listeningRef.current) return;
            committedTextRef.current = transcriptBufferRef.current;
            try { startRecognition(); } catch (restartErr) { console.warn('[RecitationRecorder] restart notice:', restartErr); }
          };

          recognition.start();
          recognitionRef.current = recognition;
        };
        startRecognition();
      }
    } catch (speechErr) {
      console.warn('[RecitationRecorder] SpeechRecognition start notice:', speechErr);
    }

    // 2. Initialize MediaRecorder for audio recording
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error('المتصفح لا يدعم الوصول المباشر إلى الميكروفون أو يحتاج فتح التطبيق في نافذة مستقلة.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') 
          ? 'audio/webm' 
          : (MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : ''));

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.start(100);
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error starting audio recording:', err);
      let msg = 'تعذر الوصول إلى الميكروفون. يرجى منح إذن الميكروفون من إعدادات المتصفح.';
      if (err.name === 'NotAllowedError') {
        msg = 'تم رفض إذن الميكروفون. يُرجى السماح بالوصول إلى الميكروفون للمتابعة.';
      } else if (err.name === 'NotFoundError') {
        msg = 'لم يتم العثور على ميكروفون متصل بجهازك.';
      }
      setError(msg);
      setIsRecording(false);
      listeningRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(e) {}
      }
    }
  }, []);

  const stopAndAnalyze = useCallback(async (expectedText, meta = {}) => {
    if (!isRecording) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Stop Speech Recognition
    listeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }

    setIsRecording(false);
    setIsAnalyzing(true);
    setError(null);
    setSaveSuccess(false);

    const speechText = transcriptBufferRef.current.trim();

    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;

      const finishAnalysis = async (base64Audio = null) => {
        try {
          const payload = {
            expectedText,
            sessionId: sessionIdRef.current,
            ayahs: meta.ayahs || undefined,
            isFullPage: Boolean(meta.isFullPage),
            spokenText: speechText || undefined,
            audioBase64: base64Audio || undefined,
            autoSave: Boolean(meta.userId),
            userId: meta.userId,
            pageNumber: meta.pageNumber,
            surahNumber: meta.surahNumber,
            surahName: meta.surahName,
            ayahNumber: meta.ayahNumber,
            type: 'voice',
            scoringMode: getScoringMode()
          };

          const request = meta.userId ? fetchWithAuth : fetch;
          const res = await request('/api/ai/recitation-check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.message || 'تعذر تصحيح التلاوة.');
          }

          setAnalysisResult(data);
          setSaveSuccess(Boolean(data.savedSession));
          if (data.savedSession) await refreshUserData();
          setIsAnalyzing(false);

          // Update local review cache for the Quran Map
          if (data.savedSession && meta.pageNumber && meta.userId) {
            try {
              const key = `ma7fath_${meta.userId}_quran_page_reviews`;
              const cached = JSON.parse(localStorage.getItem(key) || '{}');
              cached[meta.pageNumber] = {
                status: data.accuracy >= 90 ? 'excellent' : (data.accuracy >= 75 ? 'review' : 'weak'),
                score: data.accuracy,
                lastReviewed: 'اليوم',
                errorsCount: data.stats?.errorCount || 0
              };
              localStorage.setItem(key, JSON.stringify(cached));
            } catch (e) {}
          }

          resolve(data);
        } catch (apiErr) {
          console.error('API Error during analysis:', apiErr);
          setError(apiErr.message || 'حدث خطأ أثناء التواصل مع خادم تصحيح التلاوة.');
          setIsAnalyzing(false);
          resolve(null);
        }
      };

      if (!recorder || recorder.state === 'inactive') {
        if (speechText) {
          finishAnalysis(null);
        } else {
          setError('لم يتم التقاط صوت كافٍ، يرجى المحاولة والتسميع بوضوح.');
          setIsAnalyzing(false);
          resolve(null);
        }
        return;
      }

      recorder.onstop = async () => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }

        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          if (audioBlob.size > 200) {
            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = () => {
              finishAnalysis(reader.result);
            };
          } else if (speechText) {
            finishAnalysis(null);
          } else {
            throw new Error('التسجيل الصوتي قصير جداً، يرجى التسميع بوضوح والمحاولة ثانية.');
          }
        } catch (err) {
          console.error('Recording processing error:', err);
          if (speechText) {
            finishAnalysis(null);
          } else {
            setError(err.message || 'تعذر معالجة التسجيل الصوتي.');
            setIsAnalyzing(false);
            resolve(null);
          }
        }
      };

      try {
        recorder.stop();
      } catch (e) {
        if (speechText) finishAnalysis(null);
      }
    });
  }, [isRecording, refreshUserData]);

  // Evaluate text recitation directly (e.g. typing or pasting from memory)
  const evaluateTextRecitation = useCallback(async (spokenText, expectedText, meta = {}) => {
    if (!spokenText || !spokenText.trim()) {
      setError('يرجى إدخال النص المنطوق أو المكتوب للمقارنة والتصحيح.');
      return null;
    }

    setIsAnalyzing(true);
    setAnalysisResult(null);
    setError(null);
    setSaveSuccess(false);

    try {
      const fingerprint = JSON.stringify({ spokenText: spokenText.trim(), expectedText, meta, scoringMode: getScoringMode() });
      if (textAttemptRef.current?.fingerprint !== fingerprint) {
        textAttemptRef.current = { fingerprint, sessionId: createSessionId() };
      }
      sessionIdRef.current = textAttemptRef.current.sessionId;
      const payload = {
        expectedText,
        sessionId: sessionIdRef.current,
        ayahs: meta.ayahs || undefined,
        isFullPage: Boolean(meta.isFullPage),
        spokenText: spokenText.trim(),
        autoSave: Boolean(meta.userId),
        userId: meta.userId,
        pageNumber: meta.pageNumber,
        surahNumber: meta.surahNumber,
        surahName: meta.surahName,
        ayahNumber: meta.ayahNumber,
        type: 'text',
        scoringMode: getScoringMode()
      };

      const request = meta.userId ? fetchWithAuth : fetch;
      const res = await request('/api/ai/recitation-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'تعذر فحص التسميع.');
      }

      setAnalysisResult(data);
      setSaveSuccess(Boolean(data.savedSession));
      if (data.savedSession) await refreshUserData();
      setIsAnalyzing(false);

      if (data.savedSession && meta.pageNumber && meta.userId) {
        try {
          const key = `ma7fath_${meta.userId}_quran_page_reviews`;
          const cached = JSON.parse(localStorage.getItem(key) || '{}');
          cached[meta.pageNumber] = {
            status: data.accuracy >= 90 ? 'excellent' : (data.accuracy >= 75 ? 'review' : 'weak'),
            score: data.accuracy,
            lastReviewed: 'اليوم',
            errorsCount: data.stats?.errorCount || 0
          };
          localStorage.setItem(key, JSON.stringify(cached));
        } catch (e) {}
      }

      return data;
    } catch (err) {
      console.error('Evaluate text recitation error:', err);
      setError(err.message || 'حدث خطأ أثناء فحص وتصحيح التسميع.');
      setIsAnalyzing(false);
      return null;
    }
  }, [refreshUserData]);

  // Confirm an existing server-computed attempt; never upload a score.
  const saveCurrentResult = useCallback(async (meta = {}) => {
    if (!analysisResult) return false;
    setIsSaving(true);
    try {
      const sessionId = analysisResult.savedSession?.id;
      if (!sessionId) throw new Error('لا توجد محاولة محفوظة لتأكيدها. أعد إرسال التسميع لحفظه.');
      const payload = { sessionId };

      // Use fetchWithAuth since /api/recitation/save now requires authentication
      const res = await fetchWithAuth('/api/recitation/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'تعذر تأكيد حفظ المحاولة.');
      if (data.success) {
        setSaveSuccess(true);
        await refreshUserData();
        if (meta.pageNumber && meta.userId) {
          try {
            const key = `ma7fath_${meta.userId}_quran_page_reviews`;
            const cached = JSON.parse(localStorage.getItem(key) || '{}');
            cached[meta.pageNumber] = {
              status: analysisResult.accuracy >= 90 ? 'excellent' : (analysisResult.accuracy >= 75 ? 'review' : 'weak'),
              score: analysisResult.accuracy,
              lastReviewed: 'اليوم',
              errorsCount: analysisResult.stats?.errorCount || 0
            };
            localStorage.setItem(key, JSON.stringify(cached));
          } catch (e) {}
        }
      }
      setIsSaving(false);
      return data.success;
    } catch (e) {
      console.error('Failed to save recitation:', e);
      setError(e.message || 'تعذر حفظ محاولة التسميع.');
      setSaveSuccess(false);
      setIsSaving(false);
      return false;
    }
  }, [analysisResult, refreshUserData]);

  const submitCurrentResultForReview = useCallback(async () => {
    const sessionId = analysisResult?.savedSession?.id;
    if (!sessionId) throw new Error('لا توجد جلسة محفوظة لإرسالها.');
    const response = await fetchWithAuth(`/api/recitation/sessions/${encodeURIComponent(sessionId)}/submit`, { method: 'POST' });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'تعذر إرسال الجلسة للمعلم.');
    setAnalysisResult(current => ({ ...current, savedSession: data.session }));
    return data.session;
  }, [analysisResult]);

  const cancelRecording = useCallback(() => {
    listeningRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch (e) {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
    setIsAnalyzing(false);
    setDuration(0);
    setLiveTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      listeningRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return {
    isRecording,
    isAnalyzing,
    isSaving,
    duration,
    error,
    liveTranscript,
    analysisResult,
    saveSuccess,
    startRecording,
    stopAndAnalyze,
    evaluateTextRecitation,
    saveCurrentResult,
    submitCurrentResultForReview,
    cancelRecording,
    clearResult,
    setAnalysisResult
  };
}
