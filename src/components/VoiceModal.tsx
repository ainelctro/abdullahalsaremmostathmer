import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, Sparkles, Check, AlertCircle } from 'lucide-react';
import { Language } from '../types';
import { parseVoiceCommand, speakText } from '../lib/voice';

interface VoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onExecuteCommand: (result: ReturnType<typeof parseVoiceCommand>) => void;
}

export const VoiceModal: React.FC<VoiceModalProps> = ({
  isOpen,
  onClose,
  lang,
  onExecuteCommand,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [recognition, setRecognition] = useState<any>(null);
  const [supportSpeech, setSupportSpeech] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSupportSpeech(false);
      return;
    }

    const recog = new SpeechRecognition();
    recog.continuous = false;
    recog.interimResults = true;
    recog.lang = lang === 'ar' ? 'ar-SA' : 'en-US';

    recog.onresult = (e: any) => {
      let final = '';
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          final += e.results[i][0].transcript;
        } else {
          interim += e.results[i][0].transcript;
        }
      }
      if (final) {
        setTranscript(final);
        setInterimTranscript('');
      } else {
        setInterimTranscript(interim);
      }
    };

    recog.onend = () => {
      setIsListening(false);
    };

    recog.onerror = (err: any) => {
      console.warn('Speech recognition error:', err);
      setIsListening(false);
    };

    setRecognition(recog);
  }, [lang]);

  if (!isOpen) return null;

  const toggleListening = () => {
    if (!recognition) return;
    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      setInterimTranscript('');
      try {
        recognition.start();
        setIsListening(true);
      } catch (e) {
        console.warn(e);
      }
    }
  };

  const handleApply = (textToUse = transcript) => {
    if (!textToUse.trim()) return;
    const res = parseVoiceCommand(textToUse);
    onExecuteCommand(res);
    onClose();
  };

  const quickExamples = [
    'توريد محمد عبدالله مائة ألف دولار',
    'توريد سعد القحطاني 50000',
    'كشف حساب محمد عبدالله',
    'قائمة المستحقين للصرف',
    'صرف أرباح هذا الشهر',
    'عرض التقارير',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-gray-200 overflow-hidden my-6">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mic className="w-5 h-5 text-[#c9a227]" />
            <h3 className="font-extrabold text-base sm:text-lg">الإدخال والأوامر الصوتية الذكية</h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white p-1">
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {!supportSpeech ? (
            <div className="p-4 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs">
              متصفحك الحالي لا يدعم Web Speech API تلقائياً. يمكنك الضغط على أحد الأوامر السريعة بالأسفل مباشرة.
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-4">
              <button
                type="button"
                onClick={toggleListening}
                className={`relative w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 ${
                  isListening
                    ? 'bg-red-600 text-white animate-pulse ring-8 ring-red-100'
                    : 'bg-[#0d3b2e] text-[#c9a227] hover:bg-[#12503d]'
                }`}
              >
                {isListening ? <Mic className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
              </button>

              <span className="text-xs font-bold text-gray-600 mt-3">
                {isListening ? 'جاري الاستماع الآن… تكلّم' : 'اضغط على الميكروفون لبدء التحدث'}
              </span>
            </div>
          )}

          {/* Transcript Box */}
          <div className="min-h-20 p-3.5 rounded-2xl bg-gray-50 border border-gray-200 text-sm leading-relaxed text-gray-800">
            {transcript || interimTranscript ? (
              <span>
                <strong className="text-[#0d3b2e]">{transcript}</strong>
                <span className="text-gray-400 italic"> {interimTranscript}</span>
              </span>
            ) : (
              <span className="text-gray-400 text-xs">
                الكلام الذي تقوله سيظهر هنا مباشرة… (مثال: "كشف حساب محمد" أو "توريد سعد مائة ألف دولار")
              </span>
            )}
          </div>

          {/* Quick Examples Buttons */}
          <div>
            <span className="text-xs font-bold text-gray-500 block mb-2">أوامر سريعة بنقرة واحدة:</span>
            <div className="flex flex-wrap gap-1.5">
              {quickExamples.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setTranscript(ex);
                    handleApply(ex);
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-emerald-50 text-[#0d3b2e] border border-emerald-200 hover:bg-emerald-100 transition"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <button
            onClick={() => speakText('نظام عبدالله الصارم الاستثمارية يرحب بكم، تفضل بالتحدث.', 'ar')}
            className="flex items-center gap-1 text-xs text-[#0d3b2e] font-bold hover:underline"
          >
            <Volume2 className="w-4 h-4 text-[#c9a227]" />
            <span>تجربة الصوت</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100"
            >
              إلغاء
            </button>
            <button
              onClick={() => handleApply()}
              disabled={!transcript.trim()}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] disabled:opacity-50"
            >
              تنفيذ الأمر
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
