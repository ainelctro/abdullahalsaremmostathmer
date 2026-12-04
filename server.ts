import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getAiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.');
  }
  if (!cachedAi || !cachedTtsAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return { ai: cachedAi, ttsAi: cachedTtsAi };
}

async function generateSpeechWavBase64(
  ttsAi: GoogleGenAI,
  text: string,
  lang: 'ar' | 'en' = 'ar',
  voiceName: string = 'Kore',
  voiceStyle?: string
): Promise<string | null> {
  const cleanText = text
    .replace(/[*_`#>-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1800);

  if (!cleanText) return null;

  const customStyle = voiceStyle?.trim();
  const model = customStyle ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';

  const response = await ttsAi.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: cleanText,
            speechMetadata: {
              style:
                customStyle ||
                (lang === 'ar'
                  ? 'Clear, warm, natural Modern Standard Arabic financial advisor'
                  : 'Clear, warm, articulate assistant'),
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: voiceName || 'Kore',
          },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
}

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err: any = new Error(timeoutMessage);
      err.status = 504;
      reject(err);
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function extractAiErrorInfo(err: any, lang: 'ar' | 'en' = 'ar'): { status: number; message: string } {
  let status = err?.status && Number.isInteger(err.status) ? err.status : 500;
  let rawMessage = typeof err?.message === 'string' ? err.message : String(err || '');

  // Unwrap JSON error payloads returned as strings by the SDK
  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage);
      const inner = parsed?.error || parsed;
      if (inner?.code && Number.isInteger(inner.code)) {
        status = inner.code;
      }
      if (typeof inner?.message === 'string' && inner.message.trim()) {
        rawMessage = inner.message.trim();
      }
    } catch {
      // keep rawMessage
    }
  }

  if (status === 503 || /high demand|unavailable/i.test(rawMessage)) {
    return {
      status: 503,
      message:
        lang === 'ar'
          ? 'خادم الذكاء الاصطناعي مزدحم مؤقتاً. يرجى إعادة المحاولة بعد لحظات.'
          : 'The AI model is temporarily experiencing high demand. Please try again in a moment.',
    };
  }
  if (status === 429 || /quota|rate limit|resource_exhausted/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        lang === 'ar'
          ? 'تم تجاوز الحد المؤقت للطلبات. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.'
          : 'Rate limit reached temporarily. Please wait a moment and try again.',
    };
  }
  if (status === 504 || /timed out|timeout/i.test(rawMessage)) {
    return {
      status: 504,
      message:
        lang === 'ar'
          ? 'استغرقت الاستجابة وقتاً أطول من المعتاد. يرجى المحاولة مرة أخرى.'
          : 'The request took too long to complete. Please try again.',
    };
  }

  return {
    status,
    message: rawMessage || (lang === 'ar' ? 'حدث خطأ غير متوقع في الخادم.' : 'Unexpected server error.'),
  };
}

async function createServer() {
  app.use(express.json({ limit: '15mb' }));

  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // AI Agent Chat + Optional TTS Audio Response
  app.post('/api/ai/chat', async (req, res) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const { ai, ttsAi } = getAiClients();
      const {
        message,
        history = [],
        contextSummary = '',
        speak = false,
        voiceName = 'Kore',
        voiceStyle,
      } = req.body || {};

      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message text is required.' });
      }

      const normalizeAgentNames = (text: string) =>
        text
          .replace(/محمد\s+عبدالله\s+الصارم/g, 'عبدالله الصارم')
          .replace(/Mohammed\s+Abdullah\s+Al-?sarem/gi, 'Abdullah Al-Sarem');

      const sanitizedContext =
        typeof contextSummary === 'string' ? normalizeAgentNames(contextSummary) : '';

      const systemInstruction =
        lang === 'ar'
          ? `أنت وكيل ذكاء اصطناعي متكلم وذكي ومساعد شامل داخل منصة «عبدالله الصارم الاستثمارية».
تجيب على أي استفسار يطرحه المستخدم سواء كان استفساراً مالياً عن بيانات المحفظة، المستثمرين، التوريدات، الصرف، الفرق الاستثمارية، أو أي سؤال عام في أي مجال (تكنولوجيا، دين، ثقافة، رياضيات، نصائح أعمال، ترجمة، وغيرها).
قواعد الرد:
- أجب بالعربية الفصحى السلسة والواضحة والمهذبة (أو بلغة السائل إذا سأل بالإنجليزية).
- اجعل إجاباتك دقيقة ومباشرة ومناسبة للنطق الصوتي (تجنب الرموز الكثيرة مثل ** أو ### إلا عند الضرورة).
- إذا سأل المستخدم عن بيانات داخل التطبيق، اعتمد فقط على البيانات الحية المرفقة أدناه ولا تخترع أرقاماً غير موجودة.
- استخدم دائماً اسم «عبدالله الصارم» بدلاً من «محمد عبدالله الصارم» عند الإشارة إليه في أي رد.
${sanitizedContext ? `\nالبيانات الحية الحالية للنظام:\n${sanitizedContext}` : ''}`
          : `You are an intelligent, articulate speaking AI assistant inside the Abdullah Al-Sarem Investment platform.
Answer any user inquiry—whether about portfolio data, investors, deposits, payouts, teams, or any general knowledge topic.
Keep responses clear, helpful, accurate, and natural for spoken voice output without noisy markdown punctuation.
Always refer to "Abdullah Al-Sarem" (never "Mohammed Abdullah Al-Sarem").
${sanitizedContext ? `\nCurrent live system context:\n${sanitizedContext}` : ''}`;

      const formattedHistory = Array.isArray(history)
        ? history
            .filter((h: any) => h && typeof h.text === 'string' && h.text.trim())
            .slice(-12)
            .map((h: any) => ({
              role: h.role === 'model' ? 'model' : 'user',
              parts: [{ text: normalizeAgentNames(h.text) }],
            }))
        : [];

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: formattedHistory,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await withTimeout(
        chat.sendMessage({ message: normalizeAgentNames(message.trim()) }),
        24000,
        'AI chat request timed out'
      );
      const reply = normalizeAgentNames((response.text || '').trim());

      if (!reply) {
        return res.status(502).json({ error: 'Empty response received from AI model.' });
      }

      let audioBase64: string | null = null;
      let ttsError: string | null = null;

      if (speak) {
        try {
          audioBase64 = await withTimeout(
            generateSpeechWavBase64(ttsAi, reply, lang, voiceName, voiceStyle),
            18000,
            'TTS request timed out'
          );
        } catch (err: any) {
          console.error('TTS generation error:', err);
          ttsError = extractAiErrorInfo(err, lang).message;
        }
      }

      return res.json({
        reply,
        audioBase64,
        audioMimeType: audioBase64 ? 'audio/wav' : null,
        ttsError,
      });
    } catch (err: any) {
      console.error('AI Chat error:', err);
      const info = extractAiErrorInfo(err, lang);
      return res.status(info.status).json({ error: info.message });
    }
  });

  // Standalone TTS endpoint to replay/speak any text or preview a voice sample
  app.post('/api/ai/tts', async (req, res) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const { ttsAi } = getAiClients();
      const { text, voiceName = 'Kore', voiceStyle } = req.body || {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Text is required for speech synthesis.' });
      }
      const audioBase64 = await withTimeout(
        generateSpeechWavBase64(ttsAi, text, lang, voiceName, voiceStyle),
        24000,
        'TTS request timed out'
      );
      if (!audioBase64) {
        return res.status(502).json({ error: 'No audio returned from TTS model.' });
      }
      return res.json({
        audioBase64,
        audioMimeType: 'audio/wav',
      });
    } catch (err: any) {
      console.error('AI TTS error:', err);
      const info = extractAiErrorInfo(err, lang);
      return res.status(info.status).json({ error: info.message });
    }
  });

  // Analyze a user-recorded or uploaded voice sample to design a matching voice persona
  app.post('/api/ai/voice-profile', async (req, res) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const { ai, ttsAi } = getAiClients();
      const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Voice sample audio is required.' });
      }

      const analysisResponse = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
              {
                text:
                  'Listen carefully to this voice sample. Pick the closest matching voice from: Kore, Zephyr, Puck, Charon, Fenrir (where Kore/Zephyr are clearer/higher/softer, Charon/Fenrir are deeper/masculine, Puck is lively/youthful). Write a rich English Voice Design style prompt describing pitch, pace, warmth, cadence, and tone, plus a brief Arabic description and English description of the detected vocal style.',
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                voiceName: {
                  type: Type.STRING,
                  description: 'Must be exactly one of: Kore, Zephyr, Puck, Charon, Fenrir',
                },
                stylePrompt: {
                  type: Type.STRING,
                  description: 'Detailed English vocal delivery style description for TTS speechMetadata.style',
                },
                descriptionAr: {
                  type: Type.STRING,
                  description: 'Short Arabic summary of the detected vocal tone and pace',
                },
                descriptionEn: {
                  type: Type.STRING,
                  description: 'Short English summary of the detected vocal tone and pace',
                },
              },
            },
          },
        }),
        22000,
        'Voice analysis timed out'
      );

      const parsed = JSON.parse((analysisResponse.text || '{}').trim());
      const allowedVoices = ['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir'];
      const matchedVoice = allowedVoices.includes(parsed.voiceName) ? parsed.voiceName : 'Charon';
      const stylePrompt =
        typeof parsed.stylePrompt === 'string' && parsed.stylePrompt.trim()
          ? parsed.stylePrompt.trim()
          : 'Warm, steady, articulate, natural speaker';

      const sampleSentence =
        lang === 'ar'
          ? 'مرحباً بك في منصة عبدالله الصارم الاستثمارية. هذه عينة من صوت الوكيل الذكي المصمم خصيصاً وفق نبرتك وإيقاع حديثك، وأنا جاهز للإجابة عن أي استفسار.'
          : 'Welcome to Abdullah Al-Sarem Investment platform. This is a sample of your tailored AI agent voice, ready to answer any inquiry.';

      const previewAudioBase64 = await withTimeout(
        generateSpeechWavBase64(ttsAi, sampleSentence, lang, matchedVoice, stylePrompt),
        20000,
        'Voice sample preview timed out'
      );

      return res.json({
        voiceName: matchedVoice,
        stylePrompt,
        descriptionAr: parsed.descriptionAr || 'تم تحليل العينة وتصميم نبرة صوتية مطابقة.',
        descriptionEn: parsed.descriptionEn || 'Voice sample analyzed and vocal style tailored.',
        previewAudioBase64,
        sampleSentence,
      });
    } catch (err: any) {
      console.error('Voice profile error:', err);
      const info = extractAiErrorInfo(err, lang);
      return res.status(info.status).json({ error: info.message });
    }
  });

  // Audio transcription endpoint using gemini-3.5-transcribe
  app.post('/api/ai/transcribe', async (req, res) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const { ai } = getAiClients();
      const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Audio data is required.' });
      }

      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
              {
                text:
                  lang === 'ar'
                    ? 'انسخ هذا المقطع الصوتي إلى نص دقيق بنفس اللغة المنطوقة دون إضافات.'
                    : 'Transcribe this audio accurately in the spoken language without extra commentary.',
              },
            ],
          },
        }),
        22000,
        'Audio transcription timed out'
      );

      return res.json({
        transcript: (response.text || '').trim(),
      });
    } catch (err: any) {
      console.error('AI Transcribe error:', err);
      const info = extractAiErrorInfo(err, lang);
      return res.status(info.status).json({ error: info.message });
    }
  });
  // Download endpoint with attachment header for direct downloads
  app.get('/downloads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename);
    const publicPath = path.join(__dirname, 'public', 'downloads', filename);
    const distPath = path.join(__dirname, 'dist', 'downloads', filename);

    const filePath = fs.existsSync(publicPath) ? publicPath : fs.existsSync(distPath) ? distPath : null;

    if (filePath) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      if (filename.endsWith('.apk')) {
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      }
      return res.sendFile(filePath);
    }
    res.status(404).send('File not found');
  });

  // Dedicated clean mobile-ready APK download page
  app.get(['/download', '/apk'], (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تحميل وتثبيت تطبيق عبدالله الصارم الاستثمارية</title>
  <link rel="icon" type="image/svg+xml" href="/icon.svg">
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@500;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Tajawal', sans-serif;
      background: #f4f6f4;
      color: #141a17;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .card {
      background: white;
      max-width: 500px;
      width: 100%;
      border-radius: 28px;
      padding: 32px 24px;
      box-shadow: 0 20px 40px rgba(13, 59, 46, 0.08);
      border: 1px solid #e2e8e5;
      text-align: center;
    }
    .badge {
      display: inline-block;
      background: #e6f4ea;
      color: #0d3b2e;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 800;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 22px;
      font-weight: 900;
      color: #0d3b2e;
      margin-bottom: 8px;
    }
    p {
      font-size: 14px;
      color: #55625b;
      margin-bottom: 24px;
      line-height: 1.6;
    }
    .btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      background: #0d3b2e;
      color: white;
      text-decoration: none;
      padding: 16px 24px;
      border-radius: 18px;
      font-size: 16px;
      font-weight: 800;
      box-shadow: 0 8px 20px rgba(13, 59, 46, 0.25);
      transition: all 0.2s ease;
      margin-bottom: 12px;
      cursor: pointer;
      border: none;
      width: 100%;
    }
    .btn:hover {
      background: #12503d;
      transform: translateY(-2px);
    }
    .btn-gold {
      background: #c9a227;
      color: #07261d;
      box-shadow: 0 8px 20px rgba(201, 162, 39, 0.3);
    }
    .btn-gold:hover {
      background: #dcba44;
    }
    .btn-secondary {
      background: #f0f4f2;
      color: #0d3b2e;
      box-shadow: none;
    }
    .btn-secondary:hover {
      background: #e2e8e5;
    }
    .qr-box {
      margin: 20px 0;
      padding: 16px;
      background: #fafbfa;
      border: 1px dashed #c9a227;
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .qr-box img {
      width: 140px;
      height: 140px;
      border-radius: 12px;
      background: white;
      padding: 6px;
      border: 1px solid #e2e8e5;
    }
    .qr-text {
      font-size: 12px;
      font-weight: 700;
      color: #0d3b2e;
    }
    .steps {
      text-align: right;
      background: #fcfdfc;
      border: 1px solid #e6ece9;
      border-radius: 16px;
      padding: 16px;
      margin-top: 20px;
      font-size: 13px;
      color: #3b4742;
    }
    .steps h3 {
      font-size: 14px;
      color: #0d3b2e;
      margin-bottom: 10px;
      font-weight: 800;
    }
    .steps ol {
      padding-right: 18px;
      line-height: 1.8;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">✓ نسخة محدثة وموقّعة للأندرويد (V1+V2+V3)</div>
    <h1>عبدالله الصارم الاستثمارية</h1>
    <p>تطبيق إدارة حسابات المستثمرين، إصدار السندات، وحساب الأرباح التلقائي مع توافق كامل لكافة شاشات الهواتف.</p>
    
    <a href="/downloads/alsarem-app.apk" download="alsarem-app.apk" class="btn btn-gold">
      <span>📲 تحميل ملف التطبيق المباشر (APK)</span>
    </a>

    <a href="/" class="btn">
      <span>⚡ فتح وتثبيت التطبيق مباشرة (PWA)</span>
    </a>

    <a href="/downloads/alsarem-standalone.html" download="alsarem-standalone.html" class="btn btn-secondary">
      <span>🌐 تحميل نسخة الويب الكاملة (HTML أوفلاين)</span>
    </a>

    <div class="qr-box">
      <div class="qr-text">امسح الباركود بكاميرا هاتفك للتحميل فوراً:</div>
      <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=https://ais-pre-bape2se4aic4sp4den3yl6-932553455539.europe-west2.run.app/downloads/alsarem-app.apk&bgcolor=ffffff&color=0d3b2e&margin=2" alt="QR Code">
      <div style="font-size: 11px; color: #6b7772;">رابط مباشر آمن وسريع</div>
    </div>

    <div class="steps">
      <h3>خطوات تثبيت الـ APK على أندرويد:</h3>
      <ol>
        <li>اضغط على زر <strong>تحميل ملف التطبيق (APK)</strong> أعلاه.</li>
        <li>بعد اكتمال التنزيل، اضغط على الملف لفتحه.</li>
        <li>في حال طلب الهاتف إذناً، اختر "السماح بالتثبيت من هذا المصدر".</li>
        <li>اضغط "تثبيت" وسيظهر التطبيق بأيقونته الرسمية على شاشتك.</li>
      </ol>
    </div>
  </div>
</body>
</html>`);
  });

  // API download endpoint
  app.get('/api/download/:type', (req, res) => {
    const type = req.params.type;
    let file = 'alsarem-full-source.zip';
    if (type === 'apk' || type === 'alsarem-app.apk') file = 'alsarem-app.apk';
    if (type === 'android') file = 'alsarem-android-studio.zip';
    if (type === 'standalone') file = 'alsarem-standalone.html';

    const publicPath = path.join(__dirname, 'public', 'downloads', file);
    const distPath = path.join(__dirname, 'dist', 'downloads', file);
    const target = fs.existsSync(publicPath) ? publicPath : fs.existsSync(distPath) ? distPath : null;

    if (target) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Content-Disposition', `attachment; filename="${file}"`);
      if (file.endsWith('.apk')) {
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      }
      return res.sendFile(target);
    }
    res.status(404).send('Download file not found');
  });

  // Direct root shortcut for APK
  app.get('/alsarem-app.apk', (req, res) => {
    const publicPath = path.join(__dirname, 'public', 'downloads', 'alsarem-app.apk');
    const distPath = path.join(__dirname, 'dist', 'downloads', 'alsarem-app.apk');
    const target = fs.existsSync(publicPath) ? publicPath : fs.existsSync(distPath) ? distPath : null;
    if (target) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Content-Disposition', 'attachment; filename="alsarem-app.apk"');
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      return res.sendFile(target);
    }
    res.status(404).send('APK not found');
  });

  // Guarantee JSON errors and 404s for any /api/* route instead of falling through to HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use('/api', (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('API middleware error:', err);
    const status = err?.status && Number.isInteger(err.status) ? err.status : 400;
    res.status(status).json({
      error: err?.message || 'Invalid API request.',
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(path.join(__dirname, 'public')));
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // In dev mode, mount Vite middleware
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(express.static(path.join(__dirname, 'public')));
    app.use(vite.middlewares);
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
