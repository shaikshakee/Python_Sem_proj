import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Bot,
  User,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { ChatMessage, ChatMessageResponse, PredictResponse } from '../../types';
import { sendChatMessage } from '../../services/api';

export const ChatbotAssistant: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState<string>('');
  const [sessionId, setSessionId] = useState<string>('');
  const [currentStep, setCurrentStep] = useState<string>('greeting');
  const [confirmedSymptoms, setConfirmedSymptoms] = useState<string[]>([]);
  const [durationDays, setDurationDays] = useState<number>(1);
  const [candidateDisease, setCandidateDisease] = useState<string | undefined>(undefined);
  const [pendingFollowups, setPendingFollowups] = useState<string[]>([]);
  const [currentQuestionSymptom, setCurrentQuestionSymptom] = useState<string | undefined>(undefined);
  
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of conversation
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Voice speech synthesis helper (replaces python pyttsx3 in browser)
  const speakText = (text: string) => {
    if (!voiceEnabled || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      // Clean markdown bold or bullet characters for speech
      const clean = text.replace(/[*_#`]/g, '');
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis failed:', e);
    }
  };

  // Initialize conversation
  useEffect(() => {
    async function startChat() {
      setIsTyping(true);
      try {
        const res = await sendChatMessage({
          message: 'Hello',
          current_step: 'greeting',
        });
        setSessionId(res.session_id);
        setCurrentStep(res.next_step);
        const botMsg: ChatMessage = {
          id: `msg-${Date.now()}`,
          sender: 'bot',
          text: res.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          quickReplies: res.quick_replies,
        };
        setMessages([botMsg]);
        speakText(res.reply);
      } catch (err) {
        setMessages([
          {
            id: `msg-${Date.now()}`,
            sender: 'bot',
            text: 'Hello! I am your AI Clinical Healthcare Assistant. What is your name or preferred pseudonym?',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            quickReplies: ['Patient', 'Alex', 'Anonymous'],
          },
        ]);
      } finally {
        setIsTyping(false);
      }
    }
    startChat();
  }, []);

  const handleSend = async (messageText: string) => {
    if (!messageText.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');
    setIsTyping(true);

    try {
      const res = await sendChatMessage({
        message: messageText,
        session_id: sessionId,
        current_step: currentStep,
        confirmed_symptoms: confirmedSymptoms,
        duration_days: durationDays,
        candidate_disease: candidateDisease,
        pending_followups: pendingFollowups,
        current_question_symptom: currentQuestionSymptom,
      });

      setCurrentStep(res.next_step);
      setConfirmedSymptoms(res.confirmed_symptoms);
      setDurationDays(res.duration_days);
      setCandidateDisease(res.candidate_disease || undefined);
      setPendingFollowups(res.pending_followups);
      setCurrentQuestionSymptom(res.current_question_symptom || undefined);

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        quickReplies: res.quick_replies,
        predictionResult: res.prediction_result || undefined,
      };

      setMessages((prev) => [...prev, botMsg]);
      speakText(res.reply);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-err-${Date.now()}`,
          sender: 'bot',
          text: 'I encountered an error processing your response. Please try answering again or restart the assessment.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          quickReplies: ['Start New Assessment'],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleRestart = () => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setConfirmedSymptoms([]);
    setPendingFollowups([]);
    setCurrentQuestionSymptom(undefined);
    setCandidateDisease(undefined);
    setDurationDays(1);
    setCurrentStep('greeting');
    handleSend('Start new assessment');
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-140px)] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Chat Top Header */}
      <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-500 flex items-center justify-center text-white shadow-xs">
              <Bot className="w-5 h-5" />
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Health Condition and Diagonists AI Assistant
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-semibold">
                Online
              </span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Interactive diagnostic assistant &amp; decision tree navigator
            </p>
          </div>
        </div>

        {/* Audio Toggle & Restart */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`p-2 rounded-xl text-xs font-medium border transition-colors flex items-center gap-1.5 ${
              voiceEnabled
                ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700 text-teal-700 dark:text-teal-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
            title={voiceEnabled ? 'Disable Voice Narration' : 'Enable Voice Narration'}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4 text-teal-600" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{voiceEnabled ? 'Voice On' : 'Voice Off'}</span>
          </button>

          <button
            onClick={handleRestart}
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
            title="Restart Assessment"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Symptom Tracking Ribbon */}
      {confirmedSymptoms.length > 0 && (
        <div className="px-6 py-2 bg-teal-50/50 dark:bg-teal-950/20 border-b border-teal-100 dark:border-teal-900/50 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="font-semibold text-teal-900 dark:text-teal-300 shrink-0 text-[11px]">
            Active Symptoms ({confirmedSymptoms.length}):
          </span>
          <div className="flex items-center gap-1.5">
            {confirmedSymptoms.map((s, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 rounded-lg bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200 text-[11px] font-medium shrink-0"
              >
                {s.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Conversation Message Stream */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
          >
            {/* Avatar */}
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white text-xs font-bold ${
                msg.sender === 'bot'
                  ? 'bg-gradient-to-tr from-teal-500 to-cyan-500 shadow-xs'
                  : 'bg-slate-700 dark:bg-slate-600'
              }`}
            >
              {msg.sender === 'bot' ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </div>

            {/* Bubble Content */}
            <div className={`space-y-2 max-w-[85%] sm:max-w-[75%]`}>
              <div
                className={`p-4 rounded-2xl text-xs md:text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-teal-600 text-white rounded-tr-xs shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-xs'
                }`}
              >
                {/* Format basic bold and linebreaks */}
                <div className="whitespace-pre-line">{msg.text}</div>

                <div
                  className={`text-[10px] mt-2 ${
                    msg.sender === 'user' ? 'text-teal-100 text-right' : 'text-slate-400 text-left'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>

              {/* Embedded Diagnostic Prediction Card */}
              {msg.predictionResult && (
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-teal-500/40 shadow-md space-y-4 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                        AI Clinical Diagnostic Summary
                      </span>
                      <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {msg.predictionResult.primary_prediction}
                      </h4>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400">Confidence</span>
                      <div className="text-xl font-black text-teal-600 dark:text-teal-400">
                        {Math.round(msg.predictionResult.confidence * 100)}%
                      </div>
                    </div>
                  </div>

                  {/* Urgency */}
                  <div
                    className={`p-3 rounded-xl text-xs flex items-center gap-2 font-medium ${
                      msg.predictionResult.severity_level === 'Severe'
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{msg.predictionResult.urgency_recommendation}</span>
                  </div>

                  {/* Precautions */}
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1.5">
                      Recommended Next Steps:
                    </span>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {msg.predictionResult.precautions.map((p, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Medical Disclaimer */}
                  <p className="text-[10px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {msg.predictionResult.disclaimer}
                  </p>
                </div>
              )}

              {/* Quick Reply Action Buttons */}
              {msg.quickReplies && msg.quickReplies.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {msg.quickReplies.map((qr, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSend(qr)}
                      className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900 text-teal-800 dark:text-teal-200 text-xs font-medium border border-teal-200/80 dark:border-teal-800/80 transition-colors shadow-2xs"
                    >
                      {qr}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-600 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 animate-pulse" />
            </div>
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 rounded-tl-xs flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(inputVal);
        }}
        className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Type your symptom or response (e.g., 'fever', 'yes', '2 days')..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            disabled={isTyping}
            className="flex-1 px-4 py-2.5 text-xs md:text-sm rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
          <button
            type="submit"
            disabled={!inputVal.trim() || isTyping}
            className="p-3 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-xs disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

