'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { X, Mic, MicOff, VolumeX, CheckCircle2, Type, Send, Sparkles, AlertCircle } from 'lucide-react';
import { DotmTriangle11 } from '@/components/ui/dotm-triangle-11';
import VoiceVortex, { VortexState } from '@/components/chatbot/voice-vortex';
import { useAudioAnalyser } from '@/hooks/use-audio-analyser';
import { useAI } from '@/hooks/use-ai';
import { useOfflineTasks, useOfflineReminders, useOfflineProfile, useOfflineSettings, useOfflineGoals, useOfflineHabits, useOfflineMoods } from '@/hooks/use-offline-data';

interface VoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuggestionClick?: (prompt: string) => void;
  onSendMessage?: (message: string) => void;
}

// Time-aware dynamic chips
function getDynamicChips(): { text: string; prompt: string; icon: string }[] {
  const hour = new Date().getHours();
  const day = new Date().getDay();

  const chips: { text: string; prompt: string; icon: string }[] = [];

  if (hour < 12) {
    chips.push({ text: 'Plan my day', prompt: 'Help me plan my day efficiently', icon: 'plan' });
    chips.push({ text: 'Morning check-in', prompt: 'What should I focus on this morning?', icon: 'focus' });
  } else if (hour < 17) {
    chips.push({ text: 'Stay focused', prompt: 'Help me stay productive this afternoon', icon: 'focus' });
    chips.push({ text: 'Remind me', prompt: 'Remind me to drink water and take a stretch break', icon: 'remind' });
  } else {
    chips.push({ text: 'Wind down', prompt: 'Help me wrap up my day and plan for tomorrow', icon: 'plan' });
    chips.push({ text: 'Daily summary', prompt: 'Give me a summary of how my day went', icon: 'focus' });
  }

  if (day === 0 || day === 1) {
    chips.push({ text: 'Plan my week', prompt: 'Help me plan and organize my week ahead', icon: 'plan' });
  } else {
    chips.push({ text: 'Set a reminder', prompt: 'Set a reminder for me', icon: 'remind' });
  }

  chips.push({ text: 'Check in', prompt: 'Remind me to check in with someone I care about', icon: 'remind' });

  return chips;
}

type VoicePhase = 'idle' | 'listening' | 'thinking' | 'speaking' | 'processing' | 'success';

/* ─── Voice Command Detection ─── */

type VoiceCommandType = 'task' | 'reminder' | 'image' | 'plan' | 'chat';

function detectVoiceCommand(transcript: string): { type: VoiceCommandType; description: string } {
  const lower = transcript.toLowerCase().trim();

  const taskPatterns = [
    /^(create a task|add a task|new task|create task|add task)\s*(.*)/i,
    /^(make a task)\s*(.*)/i,
  ];
  for (const pattern of taskPatterns) {
    const match = lower.match(pattern);
    if (match) return { type: 'task', description: match[2] || transcript };
  }

  const reminderPatterns = [
    /^(remind me|set a reminder|create reminder|create a reminder|set reminder|add a reminder|add reminder)\s*(.*)/i,
    /^(remind me to)\s*(.*)/i,
  ];
  for (const pattern of reminderPatterns) {
    const match = lower.match(pattern);
    if (match) return { type: 'reminder', description: match[2] || transcript };
  }

  const imagePatterns = [
    /^(generate an image|create an image|draw|generate image|create image|make an image|draw me)\s*(.*)/i,
  ];
  for (const pattern of imagePatterns) {
    const match = lower.match(pattern);
    if (match) return { type: 'image', description: match[2] || transcript };
  }

  const planPatterns = [
    /^(plan my day|create a plan|make a plan|plan my week|create plan)\s*(.*)/i,
  ];
  for (const pattern of planPatterns) {
    const match = lower.match(pattern);
    if (match) return { type: 'plan', description: match[2] || transcript };
  }

  return { type: 'chat', description: transcript };
}

/* ─── Get best supported mimeType for MediaRecorder ─── */

function getSupportedMimeType(): { mimeType: string; extension: string } {
  const types = [
    { mimeType: 'audio/webm;codecs=opus', extension: 'webm' },
    { mimeType: 'audio/webm', extension: 'webm' },
    { mimeType: 'audio/ogg;codecs=opus', extension: 'ogg' },
    { mimeType: 'audio/mp4', extension: 'mp4' },
    { mimeType: 'audio/mpeg', extension: 'mp3' },
  ];
  for (const t of types) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t.mimeType)) {
      return t;
    }
  }
  // Fallback — let the browser choose
  return { mimeType: '', extension: 'webm' };
}

/* ─── Animated Ring Pulse ─── */

function PulseRing({ active, color, delay }: { active: boolean; color: string; delay: number }) {
  return (
    <div
      className="absolute inset-0 rounded-full pointer-events-none"
      style={{
        border: `1px solid ${color}`,
        opacity: active ? 0.3 : 0,
        transform: active ? 'scale(1.15)' : 'scale(1)',
        transition: `all 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${delay}ms`,
      }}
    />
  );
}

/* ─── Recording Timer ─── */

function RecordingTimer({ startTime }: { startTime: number }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 250);
    return () => clearInterval(interval);
  }, [startTime]);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return (
    <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--nd-text-display)' }}>
      {mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`}
    </span>
  );
}

const MAX_RECORDING_SECONDS = 30;

/* ─── Component ─── */

export default function VoiceModal({ isOpen, onClose, onSuggestionClick, onSendMessage }: VoiceModalProps) {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [statusText, setStatusText] = useState('');
  const [statusType, setStatusType] = useState<'error' | 'info'>('info');
  const [commandLabel, setCommandLabel] = useState('');
  const [showTextInput, setShowTextInput] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [recordingStartTime, setRecordingStartTime] = useState(0);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const voiceHistoryRef = useRef<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const { getEndpoint, getModelName, getApiKey, isConnected } = useAI();
  const { tasks: allTasks, addTask: addOfflineTask } = useOfflineTasks();
  const { reminders: allReminders, addReminder: addOfflineReminder } = useOfflineReminders();
  const { profile } = useOfflineProfile();
  const { settings } = useOfflineSettings();
  const { goals } = useOfflineGoals();
  const { habits } = useOfflineHabits();
  const { moods } = useOfflineMoods();
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mimeTypeRef = useRef(getSupportedMimeType());

  const {
    frequencyData,
    isListening,
    connectExternalStream,
    disconnectExternalStream,
    stopListening: stopAnalyserListening,
    connectAudioElement,
    disconnectAudio,
    error: audioError,
  } = useAudioAnalyser(256);

  // Check WebGL availability
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      setWebglAvailable(!!gl);
    } catch {
      setWebglAvailable(false);
    }
  }, []);

  // Pre-load browser voices
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Trigger voice loading
      window.speechSynthesis.getVoices();
      const handleVoicesChanged = () => {
        // Voices are now loaded
      };
      window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
      };
    }
  }, []);

  // Entrance animation
  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => setModalVisible(true));
    } else {
      setModalVisible(false);
    }
  }, [isOpen]);

  const clearAutoClose = useCallback(() => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  }, []);

  const clearAutoStop = useCallback(() => {
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    setModalVisible(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    disconnectExternalStream();
    clearAutoClose();
    clearAutoStop();
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPhase('idle');
    setTranscript('');
    setAiResponse('');
    setStatusText('');
    setStatusType('info');
    setCommandLabel('');
    setRecordingStartTime(0);
    voiceHistoryRef.current = [];
    // Delay actual close for exit animation
    setTimeout(() => {
      onClose();
    }, 200);
  }, [disconnectExternalStream, clearAutoClose, clearAutoStop, onClose]);

  const handleOverlayClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) handleClose();
    },
    [handleClose]
  );

  const handleStartListening = useCallback(async () => {
    setTranscript('');
    setAiResponse('');
    setStatusText('');
    setStatusType('info');
    setCommandLabel('');
    setShowTextInput(false);
    chunksRef.current = [];

    try {
      // Get ONE mic stream — shared between analyser and MediaRecorder
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Connect the same stream to the audio analyser for visualization
      connectExternalStream(stream);

      // Create MediaRecorder with best supported mimeType
      const { mimeType } = mimeTypeRef.current;
      const mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onerror = () => {
        setStatusText('Recording failed. Please try again.');
        setStatusType('error');
        setPhase('idle');
        clearAutoStop();
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(500); // Collect data every 500ms for smoother handling

      setPhase('listening');
      setRecordingStartTime(Date.now());

      // Auto-stop after MAX_RECORDING_SECONDS
      autoStopTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          // Auto-stop will trigger handleStopListening flow
          handleStopListening();
        }
      }, MAX_RECORDING_SECONDS * 1000);

    } catch (err: any) {
      // Handle specific mic errors with friendly messages
      if (err.name === 'NotAllowedError') {
        setStatusText('Microphone access denied. Allow mic permission and try again.');
        setStatusType('error');
      } else if (err.name === 'NotFoundError') {
        setStatusText('No microphone found. Please connect a microphone.');
        setStatusType('error');
      } else if (err.name === 'NotReadableError') {
        setStatusText('Microphone is being used by another app. Close it and try again.');
        setStatusType('error');
      } else {
        setStatusText('Could not access microphone. Please check your device.');
        setStatusType('error');
      }
      setPhase('idle');
    }
  }, [connectExternalStream, clearAutoStop]);

  /* ─── Build Rich Context (shared by all AI calls) ─── */

  const buildRichContext = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayMood = moods.find(m => m.date === today);

    const userContext = {
      name: profile.name || 'User',
      aboutMe: profile.aboutMe || '',
      role: settings.role || '',
      interests: settings.interests || '',
      activeGoals: goals.filter(g => !g.completed).map(g => g.title),
      todayHabits: habits.map(h => ({
        title: h.title,
        streak: h.streak,
        done: h.lastCompletedDate === today,
      })),
      mood: todayMood?.mood,
      energy: todayMood?.energy,
    };

    // Situational context — what's happening today
    const todayTasks = allTasks.filter(t => t.date === today && !t.completed);
    const activeReminders = allReminders.filter(r => !r.completed);
    const timeOfDay = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening';

    const systemContext = [
      `Current date: ${today} (${timeOfDay})`,
      todayTasks.length > 0 ? `Today's pending tasks: ${todayTasks.map(t => `${t.title}${t.time ? ` at ${t.time}` : ''}`).join(', ')}` : 'No pending tasks today.',
      activeReminders.length > 0 ? `Active reminders: ${activeReminders.slice(0, 5).map(r => `${r.title}${r.time ? ` at ${r.time}` : ''}`).join(', ')}` : 'No active reminders.',
    ].join('\n');

    const voiceTone = settings.voiceTone || 'friendly';

    return { userContext, systemContext, voiceTone, today };
  }, [profile, settings, goals, habits, moods, allTasks, allReminders]);

  /* ─── Browser Speech Fallback (must be before speakText) ─── */

  const speakWithBrowserFallback = useCallback((text: string) => {
    try {
      if (!('speechSynthesis' in window)) {
        setPhase('idle');
        setStatusText('Speech not supported in this browser');
        setStatusType('error');
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      // Try to find a good English voice — voices may load async
      const trySetVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v =>
          v.lang.startsWith('en') && (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('samantha') || v.name.toLowerCase().includes('google'))
        ) || voices.find(v =>
          v.lang.startsWith('en') && !v.localService
        ) || voices.find(v =>
          v.lang.startsWith('en')
        );
        if (preferredVoice) utterance.voice = preferredVoice;
      };
      trySetVoice();

      utterance.onend = () => setPhase('idle');
      utterance.onerror = (e) => {
        console.warn('Browser speech error:', e);
        setPhase('idle');
        if (!autoCloseTimerRef.current) {
          setStatusText('Speech playback failed');
          setStatusType('error');
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Browser speech exception:', err);
      setPhase('idle');
    }
  }, []);

  /* ─── Text-to-Speech ─── */

  const speakText = useCallback(async (text: string) => {
    setPhase('speaking');

    const cleanText = text
      .replace(/[#*_~`>\[\]()]/g, '')
      .replace(/\n+/g, '. ')
      .trim()
      .substring(0, 1024);

    if (!cleanText) {
      setPhase('idle');
      return;
    }

    // If no endpoint is configured, skip server TTS and use browser speech immediately
    const endpoint = getEndpoint();
    if (!endpoint) {
      speakWithBrowserFallback(cleanText);
      return;
    }

    try {
      const res = await fetch('/api/voice/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText, voice: 'tongtong', speed: 1.0, customEndpoint: endpoint, modelName: getModelName(), apiKey: getApiKey() }),
      });

      if (!res.ok) throw new Error('TTS API failed');

      const audioBlob = await res.blob();

      if (audioBlob.size < 100 || !audioBlob.type.startsWith('audio/')) {
        throw new Error('Invalid audio response');
      }

      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audioPlayerRef.current = audio;
      connectAudioElement(audio);

      audio.onended = () => {
        setPhase('idle');
        disconnectAudio();
        URL.revokeObjectURL(audioUrl);
        audioPlayerRef.current = null;
      };

      audio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        audioPlayerRef.current = null;
        disconnectAudio();
        speakWithBrowserFallback(cleanText);
      };

      await audio.play();
    } catch {
      speakWithBrowserFallback(cleanText);
    }
  }, [connectAudioElement, disconnectAudio, getEndpoint, getModelName, getApiKey, speakWithBrowserFallback]);

  /* ─── Show Success & Auto-close ─── */

  const showSuccess = useCallback(() => {
    setPhase('success');
    setCommandLabel('');
    clearAutoClose();
    autoCloseTimerRef.current = setTimeout(() => {
      handleClose();
    }, 2500);
  }, [handleClose, clearAutoClose]);

  /* ─── Process Voice Input ─── */

  const processVoiceInput = useCallback(async (text: string) => {
    const command = detectVoiceCommand(text);

    if (command.type !== 'chat') {
      setPhase('processing');
      const typeLabels: Record<VoiceCommandType, string> = {
        task: 'Creating task...',
        reminder: 'Setting reminder...',
        image: 'Generating image...',
        plan: 'Planning your day...',
        chat: 'Thinking...',
      };
      setCommandLabel(typeLabels[command.type]);

      try {
        switch (command.type) {
          case 'task': {
            const { userContext, today } = buildRichContext();
            const parseRes = await fetch('/api/ai/task-create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                description: command.description,
                date: today,
                customEndpoint: getEndpoint(),
                modelName: getModelName(),
                apiKey: getApiKey(),
                userContext,
              }),
            });
            if (!parseRes.ok) throw new Error('AI parsing failed');
            const parseData = await parseRes.json();
            const parsed = parseData.task;

            await addOfflineTask({
              title: parsed.title || 'New Task',
              description: parsed.description || '',
              time: parsed.time || '',
              location: parsed.location || '',
              participants: parsed.participants || '',
              category: parsed.category || 'general',
              priority: 'medium',
              completed: false,
              date: parsed.date || today,
            });

            await speakText(`Task created: ${parsed.title || 'New Task'}${parsed.time ? ' at ' + parsed.time : ''}`);
            showSuccess();
            break;
          }

          case 'reminder': {
            const { userContext } = buildRichContext();
            const parseRes = await fetch('/api/ai/reminder-create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                description: command.description,
                customEndpoint: getEndpoint(),
                modelName: getModelName(),
                apiKey: getApiKey(),
                userContext,
              }),
            });
            if (!parseRes.ok) throw new Error('AI parsing failed');
            const parseData = await parseRes.json();
            const parsed = parseData.reminder;

            await addOfflineReminder({
              title: parsed.title || 'New Reminder',
              description: parsed.description || '',
              time: parsed.time || '',
              icon: parsed.icon || 'bell',
              recurring: parsed.recurring || '',
              recurringEndDate: parsed.recurringEndDate || '',
              completed: false,
            });

            await speakText(`Reminder set: ${parsed.title || 'New Reminder'}${parsed.time ? ' at ' + parsed.time : ''}`);
            showSuccess();
            break;
          }

          case 'image': {
            const genRes = await fetch('/api/ai/generate-image', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ prompt: command.description, customEndpoint: getEndpoint(), modelName: getModelName(), apiKey: getApiKey() }),
            });
            if (!genRes.ok) throw new Error('Image generation failed');

            await speakText('Image generated! Check your chat.');
            showSuccess();
            break;
          }

          case 'plan': {
            const { userContext, today } = buildRichContext();
            const planRes = await fetch('/api/ai/plan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                request: command.description,
                date: today,
                customEndpoint: getEndpoint(),
                modelName: getModelName(),
                apiKey: getApiKey(),
                userContext,
              }),
            });
            if (!planRes.ok) throw new Error('Plan generation failed');
            const planData = await planRes.json();
            const plan = planData.plan;

            if (Array.isArray(plan)) {
              for (const item of plan) {
                await addOfflineTask({
                  title: item.title || 'Planned activity',
                  description: item.description || '',
                  time: item.time || '',
                  location: '',
                  participants: '',
                  category: item.category || 'general',
                  priority: 'medium',
                  completed: false,
                  date: today,
                });
              }
            }

            const summary = Array.isArray(plan) && plan.length > 0
              ? `Day planned with ${plan.length} activities, starting at ${plan[0].time || 'now'}`
              : 'Day plan created!';
            await speakText(summary);
            showSuccess();
            break;
          }
        }
      } catch {
        setPhase('idle');
        setCommandLabel('');
        setStatusText('Something went wrong. Please try again.');
        setStatusType('error');
      }
    } else {
      setPhase('thinking');

      try {
        if (onSendMessage) onSendMessage(text);

        const { userContext, systemContext, voiceTone } = buildRichContext();

        // Add user message to voice history
        voiceHistoryRef.current.push({ role: 'user', content: text });

        // Build conversation messages with sliding window
        const MAX_CONTEXT_CHARS = 12000;
        const chatMessages = [...voiceHistoryRef.current];
        let totalChars = chatMessages.reduce((sum, m) => sum + m.content.length, 0);
        while (totalChars > MAX_CONTEXT_CHARS && chatMessages.length > 1) {
          totalChars -= chatMessages[0].content.length;
          chatMessages.shift();
        }

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: chatMessages,
            systemPrompt: systemContext,
            customEndpoint: getEndpoint(),
            modelName: getModelName(),
            apiKey: getApiKey(),
            userContext,
            voiceTone,
          }),
        });

        const data = await res.json();
        if (data.success && data.response) {
          voiceHistoryRef.current.push({ role: 'assistant', content: data.response });

          setAiResponse(data.response);
          await speakText(data.response);
        } else {
          setPhase('idle');
          setStatusText('No response from AI. Check your connection.');
          setStatusType('error');
        }
      } catch {
        setPhase('idle');
        setStatusText('Connection failed. Please check your internet.');
        setStatusType('error');
      }
    }
  }, [onSendMessage, getEndpoint, getModelName, getApiKey, addOfflineTask, addOfflineReminder, buildRichContext, speakText, showSuccess]);

  /* ─── Ref to latest processVoiceInput ─── */

  const processVoiceInputRef = useRef(processVoiceInput);
  useEffect(() => {
    processVoiceInputRef.current = processVoiceInput;
  }, [processVoiceInput]);

  /* ─── Handle Stop Listening ─── */

  const handleStopListening = useCallback(() => {
    setPhase('thinking');
    clearAutoStop();

    // Disconnect the external stream from analyser (we'll stop the tracks after recording stops)
    disconnectExternalStream();

    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state !== 'recording') {
      setPhase('idle');
      setStatusText('No recording found. Try again.');
      setStatusType('error');
      return;
    }

    const { extension } = mimeTypeRef.current;

    recorder.onstop = async () => {
      // Stop the mic stream tracks
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }

      const blob = new Blob(chunksRef.current, { type: extension === 'mp4' ? 'audio/mp4' : 'audio/webm' });
      chunksRef.current = [];
      mediaRecorderRef.current = null;

      if (blob.size < 100) {
        setPhase('idle');
        setStatusText('Recording too short — speak longer before stopping.');
        setStatusType('error');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        try {
          const res = await fetch('/api/voice/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audio: base64, format: extension, customEndpoint: getEndpoint(), modelName: getModelName(), apiKey: getApiKey() }),
          });
          const data = await res.json();
          if (data.success && data.text?.trim()) {
            const text = data.text.trim();
            setTranscript(text);
            await processVoiceInputRef.current(text);
          } else {
            setPhase('idle');
            setStatusText("Couldn't understand that. Please try speaking clearly.");
            setStatusType('error');
          }
        } catch {
          setPhase('idle');
          setStatusText('Transcription failed. Check your connection.');
          setStatusType('error');
        }
      };
      reader.readAsDataURL(blob);
    };

    recorder.stop();
  }, [disconnectExternalStream, clearAutoStop, getEndpoint, getModelName, getApiKey]);

  const handleStopSpeaking = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    disconnectAudio();
    setPhase('idle');
  }, [disconnectAudio]);

  // Handle chip clicks
  const handleChipClick = useCallback((prompt: string) => {
    setTranscript(prompt);
    processVoiceInput(prompt);
  }, [processVoiceInput]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  useEffect(() => {
    return () => {
      if (audioPlayerRef.current) audioPlayerRef.current.pause();
      clearAutoClose();
      clearAutoStop();
    };
  }, [clearAutoClose, clearAutoStop]);

  const vortexState: VortexState = phase === 'processing' || phase === 'success' ? 'thinking' : phase;

  // Phase config for dynamic UI — friendlier labels
  const phaseConfig: Record<VoicePhase, { label: string; color: string; sublabel?: string }> = {
    idle: { label: 'READY', color: 'var(--nd-text-disabled)', sublabel: 'Tap the mic to speak' },
    listening: { label: 'LISTENING', color: 'var(--nd-text-display)', sublabel: 'Speak now — tap to stop' },
    thinking: { label: 'THINKING', color: 'var(--nd-text-secondary)', sublabel: 'Processing...' },
    speaking: { label: 'SPEAKING', color: 'var(--nd-text-secondary)', sublabel: 'Syntra is responding' },
    processing: { label: 'WORKING', color: 'var(--nd-text-secondary)', sublabel: commandLabel || 'Processing...' },
    success: { label: 'DONE', color: 'var(--nd-success)', sublabel: 'Completed!' },
  };

  const currentConfig = phaseConfig[phase];
  const isActive = phase !== 'idle';

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{
        background: modalVisible ? 'rgba(0, 0, 0, 0.92)' : 'rgba(0, 0, 0, 0)',
        transition: 'background 0.3s ease',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
      onClick={handleOverlayClick}
    >
      <div
        className="relative flex flex-col items-center w-full sm:max-w-md h-[100dvh] sm:h-auto sm:max-h-[92dvh] overflow-hidden"
        style={{
          background: modalVisible ? 'var(--nd-black)' : 'transparent',
          transition: 'background 0.3s ease',
          borderTop: '1px solid var(--nd-border)',
          borderRadius: '0',
          transform: modalVisible ? 'translateY(0)' : 'translateY(100%)',
          opacity: modalVisible ? 1 : 0,
          transitionProperty: 'transform, opacity, background',
          transitionDuration: '0.4s',
          transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Dot-grid background pattern ── */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle, var(--nd-border) 0.5px, transparent 0.5px)',
            backgroundSize: '20px 20px',
            opacity: 0.25,
          }}
        />

        {/* ── Close button ── */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 flex items-center justify-center rounded-full transition-all duration-200"
          style={{
            color: 'var(--nd-text-disabled)',
            border: '1px solid transparent',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--nd-text-primary)';
            e.currentTarget.style.borderColor = 'var(--nd-border-visible)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--nd-text-disabled)';
            e.currentTarget.style.borderColor = 'transparent';
          }}
          aria-label="Close"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>

        {/* ── Top bar: Phase indicator + label ── */}
        <div className="relative z-10 w-full flex flex-col items-center pt-6 sm:pt-8 pb-2">
          {/* Phase dots — simplified to 4 main phases */}
          <div className="flex items-center gap-2 mb-3">
            {(['idle', 'listening', 'thinking', 'speaking'] as VoicePhase[]).map((p, i) => (
              <div
                key={p}
                className="transition-all duration-300"
                style={{
                  width: (phase === p || (phase === 'processing' && p === 'thinking') || (phase === 'success' && p === 'thinking')) ? '20px' : '3px',
                  height: '3px',
                  background: (phase === p || (phase === 'processing' && p === 'thinking') || (phase === 'success' && p === 'thinking'))
                    ? currentConfig.color
                    : i < ['idle', 'listening', 'thinking', 'speaking'].indexOf(phase === 'processing' || phase === 'success' ? 'thinking' : phase)
                      ? 'var(--nd-text-disabled)'
                      : 'var(--nd-border)',
                  borderRadius: '1.5px',
                }}
              />
            ))}
          </div>

          {/* Phase label */}
          <p
            className="font-mono uppercase tracking-[0.12em] transition-colors duration-300"
            style={{
              fontSize: '10px',
              color: currentConfig.color,
              fontWeight: 500,
            }}
          >
            {currentConfig.label}
          </p>

          {/* Sublabel — bigger and more helpful */}
          <p
            className="mt-1 transition-colors duration-300"
            style={{
              fontSize: '12px',
              color: 'var(--nd-text-disabled)',
              opacity: isActive ? 0.7 : 0.5,
            }}
          >
            {currentConfig.sublabel}
          </p>
        </div>

        {/* ── Recording Timer ── */}
        {phase === 'listening' && recordingStartTime > 0 && (
          <div className="relative z-10 flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#D71921' }} />
            <RecordingTimer startTime={recordingStartTime} />
            <span className="text-[10px] font-mono" style={{ color: 'var(--nd-text-disabled)' }}>/ {MAX_RECORDING_SECONDS}s max</span>
          </div>
        )}

        {/* ── Center: Voice Vortex ORB ── */}
        <div className="relative z-10 flex-1 flex items-center justify-center min-h-0 py-2">
          <div className="relative" style={{ width: 240, height: 240 }}>
            {/* Outer ambient glow */}
            <div
              className="absolute inset-[-40%] rounded-full pointer-events-none transition-all duration-700"
              style={{
                background: phase === 'listening'
                  ? 'radial-gradient(circle, rgba(6,215,215,0.12) 0%, rgba(52,114,188,0.06) 40%, transparent 70%)'
                  : phase === 'speaking'
                    ? 'radial-gradient(circle, rgba(228,61,25,0.10) 0%, rgba(85,25,117,0.05) 40%, transparent 70%)'
                    : phase === 'thinking'
                      ? 'radial-gradient(circle, rgba(52,114,188,0.10) 0%, rgba(6,215,215,0.04) 40%, transparent 70%)'
                      : 'radial-gradient(circle, rgba(200,200,200,0.06) 0%, transparent 60%)',
                opacity: isActive ? 1 : 0.4,
              }}
            />

            {/* Pulse rings */}
            <PulseRing active={isActive} color={currentConfig.color} delay={0} />
            <PulseRing active={phase === 'listening'} color="rgba(6,215,215,0.5)" delay={150} />
            <PulseRing active={phase === 'speaking'} color="rgba(228,61,25,0.4)" delay={300} />

            {webglAvailable ? (
              <VoiceVortex
                state={vortexState}
                size={240}
                audioData={frequencyData}
              />
            ) : (
              /* CSS fallback orb when WebGL isn't available */
              <div
                className="w-full h-full rounded-full flex items-center justify-center"
                style={{
                  background: isActive
                    ? 'radial-gradient(circle, rgba(6,215,215,0.3) 0%, rgba(52,114,188,0.15) 50%, transparent 70%)'
                    : 'radial-gradient(circle, rgba(200,200,200,0.1) 0%, transparent 60%)',
                  animation: isActive ? 'pulse 2s ease-in-out infinite' : 'none',
                }}
              >
                <Mic className="w-12 h-12" style={{ color: 'var(--nd-text-secondary)', strokeWidth: 1.5 }} />
              </div>
            )}
          </div>
        </div>

        {/* ── Processing command label ── */}
        {phase === 'processing' && commandLabel && (
          <div className="relative z-10 flex items-center gap-2.5 mb-2">
            <DotmTriangle11 size={16} dotSize={2.5} speed={2} color="var(--nd-text-secondary)" bloom opacityBase={0.1} opacityMid={0.4} opacityPeak={0.95} />
            <span
              className="font-mono text-[11px] uppercase tracking-[0.1em]"
              style={{ color: 'var(--nd-text-secondary)' }}
            >
              {commandLabel}
            </span>
          </div>
        )}

        {/* ── Success state ── */}
        {phase === 'success' && (
          <div className="relative z-10 flex items-center gap-2.5 mb-2">
            <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--nd-success)', strokeWidth: 1.5 }} />
            <span
              className="font-mono text-[11px] uppercase tracking-[0.1em]"
              style={{ color: 'var(--nd-success)' }}
            >
              Completed
            </span>
          </div>
        )}

        {/* ── Transcript display ── */}
        {transcript && (
          <div
            className="relative z-10 w-[calc(100%-3rem)] max-w-xs mx-auto mb-2 px-4 py-3 transition-all duration-300"
            style={{
              background: 'var(--nd-surface)',
              border: '1px solid var(--nd-border)',
              borderRadius: '12px',
            }}
          >
            <span
              className="block mb-1 font-mono uppercase tracking-[0.1em]"
              style={{ fontSize: '9px', color: 'var(--nd-text-disabled)' }}
            >
              YOU SAID
            </span>
            <p className="text-sm" style={{ color: 'var(--nd-text-primary)' }}>
              {transcript}
            </p>
          </div>
        )}

        {/* ── AI Response display ── */}
        {aiResponse && (phase === 'speaking' || phase === 'idle') && (
          <div
            className="relative z-10 w-[calc(100%-3rem)] max-w-xs mx-auto mb-2 px-4 py-3 transition-all duration-300"
            style={{
              background: 'var(--nd-surface)',
              border: '1px solid var(--nd-border-visible)',
              borderRadius: '12px',
            }}
          >
            <div className="flex items-center gap-2 mb-1">
              <DotmTriangle11 size={12} dotSize={2} speed={1.2} color="var(--nd-text-secondary)" bloom opacityBase={0.1} opacityMid={0.4} opacityPeak={0.95} />
              <span
                className="font-mono uppercase tracking-[0.1em]"
                style={{ fontSize: '9px', color: 'var(--nd-text-secondary)' }}
              >
                SYNTRA
              </span>
            </div>
            <p className="text-sm" style={{ color: 'var(--nd-text-primary)' }}>
              {aiResponse.length > 200 ? aiResponse.substring(0, 200) + '...' : aiResponse}
            </p>
          </div>
        )}

        {/* ── Status text (errors & info) ── */}
        {statusText && (
          <div
            className="relative z-10 mb-2 flex items-center gap-2 px-3 py-2 max-w-xs"
            style={{
              color: statusType === 'error' ? '#D71921' : 'var(--nd-text-secondary)',
              background: statusType === 'error' ? 'rgba(215, 25, 33, 0.06)' : 'var(--nd-surface)',
              border: statusType === 'error' ? '1px solid rgba(215, 25, 33, 0.12)' : '1px solid var(--nd-border)',
              borderRadius: '10px',
            }}
          >
            {statusType === 'error' && <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.5} />}
            <span className="text-[11px]">{statusText}</span>
          </div>
        )}

        {/* ── Audio error from analyser hook ── */}
        {audioError && phase === 'idle' && (
          <div
            className="relative z-10 flex items-center gap-2 text-xs mb-2 px-3 py-2"
            style={{ color: '#D71921', background: 'rgba(215, 25, 33, 0.06)', border: '1px solid rgba(215, 25, 33, 0.12)', borderRadius: '10px' }}
          >
            <MicOff className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.5} />
            <span className="text-[11px]">{audioError}</span>
          </div>
        )}

        {/* ── Bottom Section ── */}
        <div
          className="relative z-10 w-full px-5 pb-6 sm:pb-8 pt-2"
          style={{
            transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          {/* Text input — slides in/out when toggled */}
          <div
            style={{
              display: 'grid',
              gridTemplateRows: phase === 'idle' && showTextInput ? '1fr' : '0fr',
              transition: 'grid-template-rows 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <div style={{ overflow: 'hidden' }}>
              <div className="mb-4 flex items-center gap-2">
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && textInput.trim()) {
                      const text = textInput.trim();
                      setTextInput('');
                      setTranscript(text);
                      processVoiceInput(text);
                    }
                  }}
                  className="flex-1 px-4 py-3 text-sm outline-none focus:outline-none placeholder:text-[var(--nd-text-disabled)] font-mono"
                  style={{
                    background: 'var(--nd-surface)',
                    border: '1px solid var(--nd-border-visible)',
                    borderRadius: '12px',
                    color: 'var(--nd-text-primary)',
                  }}
                  placeholder="Type a command or question..."
                  autoFocus
                />
                <button
                  onClick={() => {
                    if (textInput.trim()) {
                      const text = textInput.trim();
                      setTextInput('');
                      setTranscript(text);
                      processVoiceInput(text);
                    }
                  }}
                  className="w-11 h-11 flex items-center justify-center flex-shrink-0 transition-all duration-200"
                  style={{
                    background: textInput.trim() ? 'var(--nd-text-display)' : 'transparent',
                    border: `1px solid ${textInput.trim() ? 'var(--nd-text-display)' : 'var(--nd-border-visible)'}`,
                    borderRadius: '12px',
                    color: textInput.trim() ? 'var(--nd-black)' : 'var(--nd-text-disabled)',
                  }}
                  aria-label="Send"
                >
                  <Send className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-center gap-3 mb-4">
            {/* IDLE: Mic + Type toggle */}
            {phase === 'idle' && (
              <>
                <button
                  onClick={handleStartListening}
                  className="w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 relative"
                  style={{
                    background: 'transparent',
                    border: '2px solid var(--nd-border-visible)',
                    color: 'var(--nd-text-primary)',
                    transform: showTextInput ? 'scale(0.85)' : 'scale(1)',
                    opacity: showTextInput ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--nd-text-display)';
                    e.currentTarget.style.transform = showTextInput ? 'scale(0.9)' : 'scale(1.05)';
                    e.currentTarget.style.opacity = '1';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--nd-border-visible)';
                    e.currentTarget.style.transform = showTextInput ? 'scale(0.85)' : 'scale(1)';
                    e.currentTarget.style.opacity = showTextInput ? '0.6' : '1';
                  }}
                  aria-label="Start listening"
                >
                  <Mic className="w-6 h-6" strokeWidth={1.5} />
                  <div
                    className="absolute inset-[-4px] rounded-full pointer-events-none"
                    style={{
                      border: '1px solid var(--nd-border)',
                      opacity: 0.4,
                    }}
                  />
                </button>
                <button
                  onClick={() => setShowTextInput(!showTextInput)}
                  className="w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 relative"
                  style={{
                    background: showTextInput ? 'var(--nd-text-display)' : 'transparent',
                    border: showTextInput ? '2px solid var(--nd-text-display)' : '2px solid var(--nd-border-visible)',
                    color: showTextInput ? 'var(--nd-black)' : 'var(--nd-text-secondary)',
                  }}
                  aria-label="Toggle text input"
                >
                  {showTextInput ? (
                    <X className="w-6 h-6" strokeWidth={1.5} />
                  ) : (
                    <Type className="w-6 h-6" strokeWidth={1.5} />
                  )}
                </button>
              </>
            )}

            {/* LISTENING: Stop button with timer */}
            {phase === 'listening' && (
              <button
                onClick={handleStopListening}
                className="w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 relative"
                style={{
                  background: 'var(--nd-text-display)',
                  border: '2px solid var(--nd-text-display)',
                  color: 'var(--nd-black)',
                }}
                aria-label="Stop listening"
              >
                <MicOff className="w-6 h-6" strokeWidth={1.5} />
                <div
                  className="absolute inset-[-6px] rounded-full pointer-events-none"
                  style={{
                    border: '2px solid var(--nd-text-display)',
                    opacity: 0.4,
                    animation: 'pulse-ring 1.5s ease-out infinite',
                  }}
                />
              </button>
            )}

            {/* THINKING/PROCESSING: Animated indicator */}
            {(phase === 'thinking' || phase === 'processing') && (
              <div className="flex items-center justify-center gap-2">
                <DotmTriangle11 size={20} dotSize={3} speed={2} color="var(--nd-text-secondary)" bloom opacityBase={0.1} opacityMid={0.4} opacityPeak={0.95} />
              </div>
            )}

            {/* SPEAKING: Stop speaking */}
            {phase === 'speaking' && (
              <button
                onClick={handleStopSpeaking}
                className="w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 relative"
                style={{
                  background: 'transparent',
                  border: '2px solid var(--nd-border-visible)',
                  color: 'var(--nd-text-primary)',
                }}
                aria-label="Stop speaking"
              >
                <VolumeX className="w-6 h-6" strokeWidth={1.5} />
              </button>
            )}

            {/* SUCCESS: Close */}
            {phase === 'success' && (
              <div className="flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" style={{ color: 'var(--nd-success)', strokeWidth: 1.5 }} />
              </div>
            )}
          </div>

          {/* Suggestion chips — only in idle phase */}
          {phase === 'idle' && !showTextInput && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {getDynamicChips().map((chip) => (
                <button
                  key={chip.text}
                  onClick={() => handleChipClick(chip.prompt)}
                  className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.06em] transition-all duration-200"
                  style={{
                    background: 'var(--nd-surface)',
                    border: '1px solid var(--nd-border)',
                    borderRadius: '8px',
                    color: 'var(--nd-text-secondary)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--nd-border-visible)';
                    e.currentTarget.style.color = 'var(--nd-text-primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--nd-border)';
                    e.currentTarget.style.color = 'var(--nd-text-secondary)';
                  }}
                >
                  <Sparkles className="w-3 h-3 inline-block mr-1" strokeWidth={1.5} />
                  {chip.text}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
