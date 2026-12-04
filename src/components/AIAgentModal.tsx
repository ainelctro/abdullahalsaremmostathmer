import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Square,
  Sparkles,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  MessageSquare,
  Play,
  Upload,
  RotateCcw,
  Sliders,
  CheckCircle2,
} from 'lucide-react';
import { Language } from '../types';

export interface AgentMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  audioBase64?: string | null;
  ttsError?: string | null;
}

interface AIAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  contextSummary: string;
  userName?: string;
}

const VOICE_OPTIONS = [
  { id: 'Kore', labelAr: 'كوري (دافئ وواضح)', labelEn: 'Kore (Warm & Clear)' },
  { id: 'Zephyr', labelAr: 'زفير (هادئ ومشرق)', labelEn: 'Zephyr (Calm & Bright)' },
  { id: 'Puck', labelAr: 'باك (حيوي وسريع)', labelEn: 'Puck (Lively)' },
  { id: 'Charon', labelAr: 'كارون (رزين وعميق)', labelEn: 'Charon (Deep & Steady)' },
  { id: 'Fenrir', labelAr: 'فنرير (واثق وقوي)', labelEn: 'Fenrir (Confident)' },
];

const VOICE_PROFILE_STORAGE_KEY = 'alsarem_ai_voice_profile';

interface SavedVoiceProfile {
  voiceName: string;
  stylePrompt: string;
  descriptionAr: string;
  descriptionEn: string;
}

function loadSavedVoiceProfile(): SavedVoiceProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(VOICE_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.voiceName === 'string' && typeof parsed.stylePrompt === 'string') {
      return parsed as SavedVoiceProfile;
    }
  } catch {
    // ignore corrupted storage
  }
  return null;
}

export const AIAgentModal: React.FC<AIAgentModalProps> = ({
  isOpen,
  onClose,
  lang,
  contextSummary,
  userName,
}) => {
  const isAr = lang === 'ar';

  const [messages, setMessages] = useState<AgentMessage[]>(() => [
    {
      id: 'welcome_msg',
      role: 'model',
      text: isAr
        ? `أهلاً بك${userName ? ` يا ${userName}` : ''}! أنا وكيل الذكاء الاصطناعي المتكلم. يمكنك التحدث معي بالميكروفون أو كتابة أي استفسار — سواء عن محفظتك الاستثمارية، الأرباح والمستحقين، الفرق، أو أي سؤال عام في أي مجال.`
        : `Welcome${userName ? `, ${userName}` : ''}! I am your speaking AI agent. Talk to me using the microphone or type any question—about your investment portfolio, profits, teams, or any general topic.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [interimText, setInterimText] = useState('');
  const initialProfile = loadSavedVoiceProfile();
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceName, setVoiceName] = useState(() => initialProfile?.voiceName || 'Kore');
  const [voiceStyle, setVoiceStyle] = useState(() => initialProfile?.stylePrompt || '');
  const [voiceProfileDesc, setVoiceProfileDesc] = useState<{ ar: string; en: string } | null>(() =>
    initialProfile
      ? { ar: initialProfile.descriptionAr, en: initialProfile.descriptionEn }
      : null
  );
  const [isPreviewingVoice, setIsPreviewingVoice] = useState(false);
  const [showVoiceSamplePanel, setShowVoiceSamplePanel] = useState(false);
  const [isRecordingSample, setIsRecordingSample] = useState(false);
  const [sampleSeconds, setSampleSeconds] = useState(0);
  const [isAnalyzingSample, setIsAnalyzingSample] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const sampleRecorderRef = useRef<MediaRecorder | null>(null);
  const sampleChunksRef = useRef<Blob[]>([]);
  const sampleStreamRef = useRef<MediaStream | null>(null);
  const sampleFileInputRef = useRef<HTMLInputElement | null>(null);
  const sampleTimerRef = useRef<number | null>(null);
  const cancelSampleRef = useRef<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const transcriptCapturedRef = useRef<string>('');

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Cleanup audio and mic on close
  useEffect(() => {
    if (!isOpen) {
      stopAudio();
      stopListening();
      stopSampleRecording(true);
    }
  }, [isOpen]);

  const stopAudio = () => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
    setSpeakingMsgId(null);
  };

  const playBase64Wav = (base64: string, msgId: string) => {
    stopAudio();
    try {
      const audio = new Audio(`data:audio/wav;base64,${base64}`);
      audioRef.current = audio;
      setSpeakingMsgId(msgId);
      audio.onended = () => {
        setSpeakingMsgId(null);
        audioRef.current = null;
      };
      audio.onerror = () => {
        setSpeakingMsgId(null);
        audioRef.current = null;
        setErrorMsg(isAr ? 'تعذّر تشغيل الصوت في المتصفح.' : 'Could not play audio in browser.');
      };
      audio.play().catch((err) => {
        console.warn('Audio play blocked:', err);
        setSpeakingMsgId(null);
      });
    } catch (err) {
      console.warn('Audio init error:', err);
      setSpeakingMsgId(null);
    }
  };

  const resolveApiUrl = (path: string) => {
    if (typeof window !== 'undefined' && window.location.protocol === 'file:' && path.startsWith('/')) {
      return `https://ais-pre-bape2se4aic4sp4den3yl6-932553455539.europe-west2.run.app${path}`;
    }
    return path;
  };

  const postJsonWithRetry = async (url: string, payload: Record<string, any>): Promise<any> => {
    const targetUrl = resolveApiUrl(url);
    const attempt = async () => {
      const res = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const rawText = await res.text();
      const trimmed = rawText.trim();
      const looksLikeHtml =
        trimmed.startsWith('<') ||
        /^<!doctype/i.test(trimmed) ||
        /^<html/i.test(trimmed);

      if (looksLikeHtml) {
        const htmlErr: any = new Error(
          isAr
            ? 'تعذّر الاتصال بخادم الذكاء الاصطناعي (استجابة مؤقتة غير صالحة). يرجى المحاولة مرة أخرى.'
            : 'Temporary server connection issue while contacting the AI service. Please try again.'
        );
        htmlErr.isHtmlFallback = true;
        throw htmlErr;
      }

      let data: any = null;
      try {
        data = trimmed ? JSON.parse(trimmed) : {};
      } catch {
        throw new Error(
          isAr
            ? 'استجابة غير متوقعة من الخادم. يرجى المحاولة مرة أخرى.'
            : 'Unexpected response format from server. Please try again.'
        );
      }

      if (!res.ok) {
        const err: any = new Error(data?.error || `HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }

      return data;
    };

    try {
      return await attempt();
    } catch (firstErr: any) {
      if (firstErr?.isHtmlFallback || firstErr?.status === 502 || firstErr?.status === 504) {
        await new Promise((r) => setTimeout(r, 900));
        return await attempt();
      }
      throw firstErr;
    }
  };

  const sendQuery = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    stopAudio();

    const userMsg: AgentMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputText('');
    setInterimText('');
    setIsLoading(true);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome_msg')
        .slice(0, -1)
        .map((m) => ({ role: m.role, text: m.text }));

      const data = await postJsonWithRetry('/api/ai/chat', {
        message: trimmed,
        history: historyPayload,
        contextSummary,
        lang,
        speak: false,
        voiceName,
        voiceStyle: voiceStyle || undefined,
      });

      const botMsgId = `m_${Date.now()}`;
      const botMsg: AgentMessage = {
        id: botMsgId,
        role: 'model',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        audioBase64: null,
        ttsError: null,
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsLoading(false);

      if (autoSpeak && data.reply) {
        setSpeakingMsgId(botMsgId);
        try {
          const ttsData = await postJsonWithRetry('/api/ai/tts', {
            text: data.reply,
            lang,
            voiceName,
            voiceStyle: voiceStyle || undefined,
          });
          if (ttsData.audioBase64) {
            setMessages((prev) =>
              prev.map((m) => (m.id === botMsgId ? { ...m, audioBase64: ttsData.audioBase64 } : m))
            );
            playBase64Wav(ttsData.audioBase64, botMsgId);
          } else {
            setSpeakingMsgId(null);
          }
        } catch (ttsErr: any) {
          setSpeakingMsgId(null);
          setErrorMsg(
            isAr
              ? `تم الرد نصياً، لكن تعذّر تشغيل الصوت مؤقتاً: ${ttsErr?.message || ''}`
              : `Text reply succeeded, but voice failed: ${ttsErr?.message || ''}`
          );
        }
      }
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          (isAr ? 'حدث خطأ أثناء الاتصال بوكيل الذكاء الاصطناعي.' : 'Failed to contact AI agent.')
      );
      setIsLoading(false);
    }
  };

  const handleReplaySpeech = async (msg: AgentMessage) => {
    if (speakingMsgId === msg.id) {
      stopAudio();
      return;
    }

    if (msg.audioBase64) {
      playBase64Wav(msg.audioBase64, msg.id);
      return;
    }

    setErrorMsg(null);
    setSpeakingMsgId(msg.id);
    try {
      const data = await postJsonWithRetry('/api/ai/tts', {
        text: msg.text,
        lang,
        voiceName,
        voiceStyle: voiceStyle || undefined,
      });
      if (data.audioBase64) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, audioBase64: data.audioBase64 } : m))
        );
        playBase64Wav(data.audioBase64, msg.id);
      } else {
        setSpeakingMsgId(null);
      }
    } catch (err: any) {
      setSpeakingMsgId(null);
      setErrorMsg(err?.message || (isAr ? 'فشل تشغيل الصوت.' : 'Failed to synthesize speech.'));
    }
  };

  const handlePreviewVoiceSample = async () => {
    if (speakingMsgId === 'voice_preview') {
      stopAudio();
      return;
    }
    if (isPreviewingVoice) return;

    setErrorMsg(null);
    stopAudio();
    setIsPreviewingVoice(true);

    const selectedVoice = VOICE_OPTIONS.find((v) => v.id === voiceName);
    const sampleText = isAr
      ? `مرحباً بك في منصة عبدالله الصارم الاستثمارية. هذه عينة مباشرة من صوت الوكيل الذكي بنبرة ${
          voiceStyle ? 'مخصصة وفق عينتك الصوتية' : selectedVoice?.labelAr || voiceName
        }. كيف يمكنني مساعدتك اليوم؟`
      : `Welcome to Abdullah Al-Sarem Investment platform. This is a live sample of your AI agent speaking with ${
          voiceStyle ? 'your custom tailored voice style' : selectedVoice?.labelEn || voiceName
        }. How can I assist you today?`;

    try {
      const data = await postJsonWithRetry('/api/ai/tts', {
        text: sampleText,
        lang,
        voiceName,
        voiceStyle: voiceStyle || undefined,
      });
      if (data.audioBase64) {
        playBase64Wav(data.audioBase64, 'voice_preview');
      } else {
        throw new Error(isAr ? 'لم يتم استلام صوت من الخادم.' : 'No audio returned.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || (isAr ? 'تعذّر تشغيل العينة الصوتية.' : 'Failed to preview voice sample.'));
    } finally {
      setIsPreviewingVoice(false);
    }
  };

  const analyzeVoiceSampleBlob = async (blob: Blob, rawMimeType: string) => {
    setIsAnalyzingSample(true);
    setErrorMsg(null);
    stopAudio();

    try {
      const base64: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = String(reader.result || '');
          resolve(result.split(',')[1] || '');
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const normalizedMime =
        rawMimeType === 'audio/x-m4a' || rawMimeType === 'audio/m4a'
          ? 'audio/mp4'
          : rawMimeType || 'audio/webm';

      const data = await postJsonWithRetry('/api/ai/voice-profile', {
        audioBase64: base64,
        mimeType: normalizedMime,
        lang,
      });

      const profile: SavedVoiceProfile = {
        voiceName: data.voiceName || 'Kore',
        stylePrompt: data.stylePrompt || '',
        descriptionAr: data.descriptionAr || 'تم تحليل العينة وتصميم نبرة صوتية مطابقة.',
        descriptionEn: data.descriptionEn || 'Voice sample analyzed and vocal style tailored.',
      };

      setVoiceName(profile.voiceName);
      setVoiceStyle(profile.stylePrompt);
      setVoiceProfileDesc({ ar: profile.descriptionAr, en: profile.descriptionEn });

      try {
        window.localStorage.setItem(VOICE_PROFILE_STORAGE_KEY, JSON.stringify(profile));
      } catch {
        // ignore storage quota
      }

      if (data.previewAudioBase64) {
        playBase64Wav(data.previewAudioBase64, 'voice_preview');
      }
    } catch (err: any) {
      setErrorMsg(
        err?.message || (isAr ? 'تعذّر تحليل العينة الصوتية.' : 'Failed to analyze voice sample.')
      );
    } finally {
      setIsAnalyzingSample(false);
    }
  };

  const stopSampleRecording = (cancel = false) => {
    cancelSampleRef.current = cancel;
    if (sampleTimerRef.current !== null) {
      window.clearInterval(sampleTimerRef.current);
      sampleTimerRef.current = null;
    }
    if (sampleRecorderRef.current && sampleRecorderRef.current.state !== 'inactive') {
      try {
        sampleRecorderRef.current.stop();
      } catch {
        // ignore
      }
    } else if (sampleStreamRef.current) {
      sampleStreamRef.current.getTracks().forEach((t) => t.stop());
      sampleStreamRef.current = null;
    }
    setIsRecordingSample(false);
    setSampleSeconds(0);
  };

  const toggleSampleRecording = async () => {
    if (isRecordingSample) {
      stopSampleRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg(
        isAr
          ? 'الميكروفون غير مدعوم هنا. يمكنك رفع ملف صوتي بدلاً من ذلك.'
          : 'Microphone unavailable. Please upload an audio file instead.'
      );
      return;
    }

    setErrorMsg(null);
    stopAudio();
    stopListening();
    cancelSampleRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      sampleStreamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      sampleChunksRef.current = [];
      sampleRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          sampleChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        sampleStreamRef.current = null;
        if (sampleTimerRef.current !== null) {
          window.clearInterval(sampleTimerRef.current);
          sampleTimerRef.current = null;
        }
        setIsRecordingSample(false);
        setSampleSeconds(0);

        if (cancelSampleRef.current) return;
        const blob = new Blob(sampleChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 800) {
          setErrorMsg(
            isAr ? 'العينة قصيرة جداً. يرجى التحدث لمدة 3 ثوانٍ على الأقل.' : 'Sample too short. Speak for at least 3 seconds.'
          );
          return;
        }
        await analyzeVoiceSampleBlob(blob, recorder.mimeType || 'audio/webm');
      };

      recorder.start();
      setIsRecordingSample(true);
      setSampleSeconds(0);
      sampleTimerRef.current = window.setInterval(() => {
        setSampleSeconds((prev) => {
          if (prev >= 11) {
            stopSampleRecording(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setIsRecordingSample(false);
      setErrorMsg(
        isAr
          ? 'تعذّر الوصول للميكروفون. تأكد من منح الإذن أو ارفع ملفاً صوتياً.'
          : 'Could not access microphone. Allow permission or upload an audio file.'
      );
    }
  };

  const handleSampleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg(
        isAr ? 'حجم الملف كبير جداً (الحد الأقصى 10 ميجابايت).' : 'Audio file is too large (max 10 MB).'
      );
      return;
    }

    let mimeType = file.type;
    if (!mimeType) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.mp3')) mimeType = 'audio/mpeg';
      else if (lower.endsWith('.wav')) mimeType = 'audio/wav';
      else if (lower.endsWith('.m4a') || lower.endsWith('.mp4')) mimeType = 'audio/mp4';
      else if (lower.endsWith('.ogg')) mimeType = 'audio/ogg';
      else mimeType = 'audio/webm';
    }

    await analyzeVoiceSampleBlob(file, mimeType);
  };

  const clearCustomVoiceProfile = () => {
    stopAudio();
    setVoiceStyle('');
    setVoiceProfileDesc(null);
    try {
      window.localStorage.removeItem(VOICE_PROFILE_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsRecording(false);
  };

  const startMediaRecorder = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg(
        isAr
          ? 'الميكروفون غير مدعوم في هذا المتصفح. يمكنك الكتابة مباشرة.'
          : 'Microphone is not supported in this browser. Please type your inquiry.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 500) return;

        setIsTranscribing(true);
        setErrorMsg(null);
        try {
          const reader = new FileReader();
          const base64: string = await new Promise((resolve, reject) => {
            reader.onloadend = () => {
              const result = String(reader.result || '');
              resolve(result.split(',')[1] || '');
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const data = await postJsonWithRetry('/api/ai/transcribe', {
            audioBase64: base64,
            mimeType: recorder.mimeType || 'audio/webm',
            lang,
          });
          if (data.transcript) {
            await sendQuery(data.transcript);
          } else {
            setErrorMsg(isAr ? 'لم يتم التقاط كلام واضح، حاول مرة أخرى.' : 'No clear speech captured.');
          }
        } catch (err: any) {
          setErrorMsg(err?.message || (isAr ? 'فشل تحويل الصوت إلى نص.' : 'Audio transcription failed.'));
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch (err: any) {
      setIsRecording(false);
      setErrorMsg(
        isAr
          ? 'تعذّر الوصول للميكروفون. تأكد من منح إذن الميكروفون أو اكتب سؤالك.'
          : 'Could not access microphone. Please allow mic permission or type your question.'
      );
    }
  };

  const toggleVoiceInput = () => {
    setErrorMsg(null);
    stopAudio();

    if (isRecording) {
      stopListening();
      return;
    }

    const SpeechRecognition =
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

    if (SpeechRecognition) {
      try {
        const recog = new SpeechRecognition();
        recog.continuous = false;
        recog.interimResults = true;
        recog.lang = isAr ? 'ar-SA' : 'en-US';
        transcriptCapturedRef.current = '';

        recog.onresult = (e: any) => {
          let finalStr = '';
          let interimStr = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) {
              finalStr += e.results[i][0].transcript;
            } else {
              interimStr += e.results[i][0].transcript;
            }
          }
          if (finalStr) {
            transcriptCapturedRef.current += (transcriptCapturedRef.current ? ' ' : '') + finalStr;
            setInterimText(transcriptCapturedRef.current);
          } else if (interimStr) {
            setInterimText(
              (transcriptCapturedRef.current ? transcriptCapturedRef.current + ' ' : '') + interimStr
            );
          }
        };

        recog.onend = () => {
          setIsRecording(false);
          recognitionRef.current = null;
          const captured = transcriptCapturedRef.current.trim();
          transcriptCapturedRef.current = '';
          if (captured) {
            sendQuery(captured);
          }
        };

        recog.onerror = (err: any) => {
          console.warn('SpeechRecognition fallback to MediaRecorder:', err?.error);
          setIsRecording(false);
          recognitionRef.current = null;
          if (err?.error === 'not-allowed') {
            setErrorMsg(
              isAr
                ? 'تم رفض إذن الميكروفون. يرجى السماح به من إعدادات المتصفح.'
                : 'Microphone permission denied.'
            );
          } else {
            startMediaRecorder();
          }
        };

        recognitionRef.current = recog;
        recog.start();
        setIsRecording(true);
      } catch {
        startMediaRecorder();
      }
    } else {
      startMediaRecorder();
    }
  };

  if (!isOpen) return null;

  const quickPrompts = isAr
    ? [
        'أعطني ملخصاً عن المحفظة المالية اليوم',
        'من هم المستثمرون المستحقون للصرف هذا الشهر؟',
        'اشرح لي آلية احتساب الأرباح وسندات الصرف الحرة',
        'ما هي أفضل النصائح لتنويع الاستثمارات؟',
      ]
    : [
        'Give me a summary of today’s portfolio',
        'Who is eligible for payout this month?',
        'Explain how profit calculation and unrestricted vouchers work',
        'Give me practical investment diversification advice',
      ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 bg-black/70 backdrop-blur-xs"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-2xl h-[94dvh] sm:h-[88dvh] max-h-[780px] shadow-2xl border border-[#c9a227]/30 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-3 sm:p-5 bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] text-white flex items-center justify-between gap-2 sm:gap-3 shrink-0 border-b border-[#c9a227]/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-11 h-11 rounded-2xl bg-[#c9a227] text-[#07261d] flex items-center justify-center shadow-md shrink-0">
              <Bot className="w-6 h-6" />
              {speakingMsgId && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#0d3b2e] animate-ping" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-black text-base sm:text-lg truncate">
                  {isAr ? 'الوكيل الذكي المتكلم' : 'Speaking AI Agent'}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#c9a227]/20 text-[#fbf5e2] border border-[#c9a227]/50 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#c9a227]" />
                  <span>{isAr ? 'يرد بالصوت والنص' : 'Voice & Chat'}</span>
                </span>
              </div>
              <p className="text-[11px] text-emerald-100/80 truncate mt-0.5">
                {isAr
                  ? 'اسأل بصوتك أو كتابةً عن بيانات المحفظة أو أي استفسار عام'
                  : 'Ask by voice or text about your portfolio or any general inquiry'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1 cursor-pointer ${
                autoSpeak
                  ? 'bg-[#c9a227] text-[#07261d] border-[#c9a227]'
                  : 'bg-white/10 text-white/80 border-white/20 hover:bg-white/20'
              }`}
              title={isAr ? 'تفعيل/تعطيل الرد الصوتي التلقائي' : 'Toggle auto voice reply'}
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isAr ? (autoSpeak ? 'ناطق' : 'صامت') : autoSpeak ? 'Voice On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopAudio();
                setMessages((prev) => prev.slice(0, 1));
                setErrorMsg(null);
              }}
              className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title={isAr ? 'مسح المحادثة' : 'Clear chat'}
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Voice Selector, Sample Preview & Custom Sample Bar */}
        <div className="px-4 py-2.5 bg-[#fafbfa] border-b border-gray-200 space-y-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-gray-600">{isAr ? 'نبرة صوت الوكيل:' : 'Voice:'}</span>
              <select
                value={voiceName}
                onChange={(e) => setVoiceName(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-gray-300 bg-white text-gray-800 font-bold text-xs focus:border-[#0d3b2e] focus:outline-hidden"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {isAr ? v.labelAr : v.labelEn}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handlePreviewVoiceSample}
                disabled={isPreviewingVoice || isAnalyzingSample}
                className={`px-2.5 py-1 rounded-lg font-bold text-xs border transition flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                  speakingMsgId === 'voice_preview'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 border-emerald-200'
                }`}
                title={isAr ? 'تشغيل عينة صوتية مباشرة للوكيل' : 'Play a live sample of this voice'}
              >
                {isPreviewingVoice ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : speakingMsgId === 'voice_preview' ? (
                  <Square className="w-3 h-3 fill-red-600" />
                ) : (
                  <Play className="w-3 h-3 fill-[#0d3b2e]" />
                )}
                <span>
                  {speakingMsgId === 'voice_preview'
                    ? isAr
                      ? 'إيقاف العينة'
                      : 'Stop Sample'
                    : isAr
                    ? 'سماع عينة'
                    : 'Preview Sample'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowVoiceSamplePanel((v) => !v)}
                className={`px-2.5 py-1 rounded-lg font-bold text-xs border transition flex items-center gap-1 cursor-pointer ${
                  showVoiceSamplePanel || voiceStyle
                    ? 'bg-[#fbf5e2] text-[#7a5b08] border-[#c9a227]/60'
                    : 'bg-white text-gray-700 hover:bg-gray-100 border-gray-300'
                }`}
                title={isAr ? 'تسجيل أو رفع عينة صوتية لتخصيص نبرة الوكيل' : 'Record or upload a voice sample'}
              >
                <Sliders className="w-3.5 h-3.5 text-[#c9a227]" />
                <span>{isAr ? 'تخصيص بعينة صوتية' : 'Voice Sample'}</span>
              </button>
            </div>

            {speakingMsgId && speakingMsgId !== 'voice_preview' && (
              <button
                type="button"
                onClick={stopAudio}
                className="px-3 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 font-bold text-xs flex items-center gap-1.5 animate-pulse cursor-pointer"
              >
                <Square className="w-3 h-3 fill-red-600" />
                <span>{isAr ? 'إيقاف التحدث' : 'Stop Speaking'}</span>
              </button>
            )}
          </div>

          {voiceStyle && voiceProfileDesc && (
            <div className="px-3 py-1.5 rounded-xl bg-[#fbf5e2]/70 border border-[#c9a227]/40 flex items-center justify-between gap-2 text-[11px] text-[#5e4606]">
              <div className="flex items-center gap-1.5 min-w-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0d3b2e] shrink-0" />
                <span className="truncate font-bold">
                  {isAr ? `النبرة المخصصة: ${voiceProfileDesc.ar}` : `Custom tone: ${voiceProfileDesc.en}`}
                </span>
              </div>
              <button
                type="button"
                onClick={clearCustomVoiceProfile}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 hover:bg-white text-gray-700 border border-gray-300 font-bold shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isAr ? 'افتراضي' : 'Reset'}</span>
              </button>
            </div>
          )}

          {showVoiceSamplePanel && (
            <div className="p-3 rounded-2xl bg-white border border-gray-200 shadow-xs space-y-2.5">
              <p className="text-[11px] text-gray-600 leading-relaxed">
                {isAr
                  ? 'سجّل جملة بصوتك (3–12 ثانية) أو ارفع مقطعاً صوتياً قصيراً، وسيقوم الذكاء الاصطناعي بتحليل النبرة والإيقاع وتصميم صوت وكيل مقارب لها وتجربته فوراً.'
                  : 'Record a short voice clip (3–12s) or upload an audio file. The AI will analyze the vocal tone and pace, design a matching agent voice, and play a sample.'}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleSampleRecording}
                  disabled={isAnalyzingSample}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
                    isRecordingSample
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-[#0d3b2e] text-white hover:bg-[#12503d]'
                  }`}
                >
                  {isRecordingSample ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-white" />
                      <span>
                        {isAr ? `إيقاف وإرسال (${sampleSeconds}ث)` : `Stop & Analyze (${sampleSeconds}s)`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-[#c9a227]" />
                      <span>{isAr ? 'تسجيل عينة صوتية' : 'Record Voice Sample'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => sampleFileInputRef.current?.click()}
                  disabled={isAnalyzingSample || isRecordingSample}
                  className="px-3 py-1.5 rounded-xl font-bold text-xs bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 text-[#0d3b2e]" />
                  <span>{isAr ? 'رفع ملف صوتي' : 'Upload Audio'}</span>
                </button>

                <input
                  ref={sampleFileInputRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg"
                  onChange={handleSampleFileUpload}
                  className="hidden"
                />

                {isAnalyzingSample && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d3b2e]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{isAr ? 'جاري تحليل العينة وتجهيز الصوت...' : 'Analyzing sample & generating voice...'}</span>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#f5f7f6]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isSpeakingThis = speakingMsgId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs font-black text-xs ${
                    isUser
                      ? 'bg-[#0d3b2e] text-[#c9a227]'
                      : 'bg-gradient-to-br from-[#c9a227] to-[#b18b1b] text-[#07261d]'
                  }`}
                >
                  {isUser ? <MessageSquare className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`max-w-[88%] sm:max-w-[82%] rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 shadow-xs text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#0d3b2e] text-white rounded-tr-none'
                      : 'bg-white text-gray-800 border border-gray-200/80 rounded-tl-none'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.text}</div>

                  <div
                    className={`mt-2 pt-1.5 border-t flex items-center justify-between gap-3 text-[10px] ${
                      isUser ? 'border-white/15 text-emerald-200' : 'border-gray-100 text-gray-400'
                    }`}
                  >
                    <span>{msg.timestamp}</span>

                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => handleReplaySpeech(msg)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-bold transition cursor-pointer ${
                          isSpeakingThis
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        {isSpeakingThis ? (
                          <>
                            <Square className="w-2.5 h-2.5 fill-red-600" />
                            <span>{isAr ? 'إيقاف' : 'Stop'}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3 text-[#c9a227]" />
                            <span>{isAr ? 'استماع للرد' : 'Listen'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {(isLoading || isTranscribing) && (
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#c9a227] to-[#b18b1b] text-[#07261d] flex items-center justify-center shrink-0 shadow-xs">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-none px-4 py-3 text-xs text-gray-600 flex items-center gap-2 shadow-xs">
                <Loader2 className="w-4 h-4 animate-spin text-[#0d3b2e]" />
                <span className="font-bold">
                  {isTranscribing
                    ? isAr
                      ? 'جاري تحويل صوتك إلى نص...'
                      : 'Transcribing your voice...'
                    : isAr
                    ? 'جاري التفكير وتجهيز الرد الصوتي...'
                    : 'Thinking and preparing voice reply...'}
                </span>
              </div>
            </div>
          )}

          {isRecording && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center justify-between gap-2 animate-pulse">
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-red-600" />
                <span className="font-bold">
                  {interimText || (isAr ? 'تحدث الآن... جاري الاستماع لصوتك' : 'Listening... Speak now')}
                </span>
              </div>
              <button
                type="button"
                onClick={stopListening}
                className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold text-[11px] cursor-pointer"
              >
                {isAr ? 'إنهاء وإرسال' : 'Finish'}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts */}
        {messages.length <= 2 && (
          <div className="px-4 py-2.5 bg-white border-t border-gray-100 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {quickPrompts.map((prompt, i) => (
              <button
                key={i}
                type="button"
                disabled={isLoading}
                onClick={() => sendQuery(prompt)}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200 text-[11px] font-bold whitespace-nowrap transition cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar with Mic + Text + Send */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(inputText);
          }}
          className="p-3 sm:p-4 bg-white border-t border-gray-200 flex items-center gap-2 shrink-0"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            disabled={isLoading || isTranscribing}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition shadow-sm cursor-pointer disabled:opacity-50 ${
              isRecording
                ? 'bg-red-600 text-white animate-pulse ring-4 ring-red-100'
                : 'bg-gradient-to-br from-[#c9a227] to-[#b18b1b] text-[#07261d] hover:brightness-105'
            }`}
            title={isAr ? 'تحدث بالميكروفون' : 'Speak with microphone'}
          >
            {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isLoading || isRecording}
            placeholder={
              isAr
                ? 'اكتب أي سؤال أو اضغط الميكروفون للتحدث...'
                : 'Type any question or tap the mic to speak...'
            }
            className="flex-1 px-4 py-2.5 rounded-2xl border border-gray-300 focus:border-[#0d3b2e] focus:outline-hidden text-xs sm:text-sm bg-gray-50 focus:bg-white transition"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className="px-4 h-11 rounded-2xl bg-[#0d3b2e] text-white hover:bg-[#12503d] disabled:opacity-40 transition flex items-center justify-center gap-1.5 font-bold text-xs sm:text-sm shrink-0 shadow-sm cursor-pointer"
          >
            <Send className="w-4 h-4 text-[#c9a227]" />
            <span className="hidden sm:inline">{isAr ? 'إرسال' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
