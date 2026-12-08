'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  BookmarkCheck,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  Send,
  Save,
  MessageSquare,
  FileText,
  Plus,
  Trash2,
  Lightbulb,
  Check,
  Loader2,
} from 'lucide-react';
import CheckStep from './CheckStep';
import MarkdownMath from '@/components/shared/MarkdownMath';
import SessionDoneCard from './SessionDoneCard';
import { CHARACTERS } from '@/lib/characters';
import { useCompanionChat } from '../CompanionChatContext';

export type StudioPhase = 'lesson' | 'check' | 'done';
export type SessionStep = StudioPhase;

interface StudySessionWorkspaceProps {
  initialSubject: string;
  initialChapterName?: string;
  initialChapterOrder?: number;
  isQuickPractice?: boolean;
  sessionNonce?: number;
  isVisible?: boolean;
  onNavigateToLearn: () => void;
  onNavigateToNotes: () => void;
}

// Shown until the topic-specific chips load (or if they can't be generated)
const defaultChipsFor = (chapter: string) => [
  `Can you walk me through a worked example of ${chapter}?`,
  `Why does ${chapter} work the way it does?`,
  `What do students most often get wrong in ${chapter}?`,
  `Where is ${chapter} used in real life?`,
];

export default function StudySessionWorkspace({
  initialSubject,
  initialChapterName = 'Quadratic Equations',
  initialChapterOrder = 3,
  isQuickPractice = false,
  sessionNonce = 0,
  isVisible = true,
  onNavigateToLearn,
  onNavigateToNotes,
}: StudySessionWorkspaceProps) {
  // Navigation & Step Phase State
  const [phase, setPhase] = useState<StudioPhase>('lesson');
  const [subject, setSubject] = useState(initialSubject);
  const [chapterName, setChapterName] = useState(initialChapterName);
  const [chapterOrder, setChapterOrder] = useState(initialChapterOrder);
  const sessionStartTimeRef = useRef<number>(0);
  useEffect(() => {
    if (!sessionStartTimeRef.current) {
      sessionStartTimeRef.current = Date.now();
    }
  }, []);

  // Mobile View Tab Switcher (Chat vs Notebook)
  const [mobileTab, setMobileTab] = useState<'chat' | 'notes'>('chat');

  // Companion Chat Integration
  const {
    messages,
    isLoading: isChatLoading,
    chatError,
    clearChatError,
    characterId,
    setCharacterId,
    conversationId,
    sendMessage,
  } = useCompanionChat();

  const activeChar = CHARACTERS[characterId] || CHARACTERS.moss;
  const [chatInput, setChatInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Topic-aware Socratic chips for the current chapter
  const [loadedChips, setLoadedChips] = useState<{ key: string; chips: string[] } | null>(null);
  const chipsKey = `${subject}::${chapterName}`;
  const quickChips =
    loadedChips?.key === chipsKey ? loadedChips.chips : defaultChipsFor(chapterName);
  useEffect(() => {
    let cancelled = false;
    const key = `${subject}::${chapterName}`;
    fetch(
      `/api/learning-journey/lesson-chips?subject=${encodeURIComponent(subject)}&chapter=${encodeURIComponent(chapterName)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.chips) && data.chips.length > 0) {
          setLoadedChips({ key, chips: data.chips });
        }
      })
      .catch((err) => console.error('Failed to load lesson chips:', err));
    return () => {
      cancelled = true;
    };
  }, [subject, chapterName]);

  // Only this lesson's part of the companion chat: from the first message sent for this chapter onwards.
  // Used to ground the knowledge-check question in what was actually discussed.
  const lessonTranscript = React.useMemo(() => {
    const startIdx = messages.findIndex(
      (m) => m.role === 'user' && m.metadata?.lessonContext?.chapterName === chapterName
    );
    if (startIdx === -1) return [];
    return messages.slice(startIdx).map((m) => ({ role: m.role, content: m.content }));
  }, [messages, chapterName]);

  // Notebook State (isolated per subject::chapter draft)
  const [sessionTitle, setSessionTitle] = useState(`${initialChapterName} Notes`);
  const [studentNotes, setStudentNotes] = useState('');
  const [keyPointers, setKeyPointers] = useState<string[]>([]);
  const [newPointerInput, setNewPointerInput] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [notesSaveStatus, setNotesSaveStatus] = useState<string | null>(null);
  const [savedNotesReward, setSavedNotesReward] = useState<any>(null);

  // Quiz & Final Summary State
  const [quizResult, setQuizResult] = useState<any>(null);
  const [summaryData, setSummaryData] = useState<any>(null);
  const [savedQuizInfo, setSavedQuizInfo] = useState<{
    completedQuestions: number;
    totalQuestions: number;
    isPaused?: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const checkSavedQuiz = async () => {
      try {
        const res = await fetch(
          `/api/learning-journey/quiz?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(chapterName)}&peekOnly=1`
        );
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        if (!cancelled) {
          if (data?.quiz && (data.totalQuestions ?? 0) > 0) {
            const summary = data.batchSummary || {};
            const completed = summary.completedQuestions ?? 0;
            const total = summary.totalQuestions ?? data.totalQuestions ?? 1;
            const hasProgress =
              Boolean(data.isPaused) ||
              completed > 0 ||
              (Array.isArray(data.quizzes) &&
                data.quizzes.some(
                  (q: any) =>
                    q.isPaused ||
                    q.status === 'ATTEMPTED' ||
                    q.status === 'SUBMITTED' ||
                    (q.attemptCount ?? 0) > 0 ||
                    typeof q.studentSelectedOption === 'number'
                ));
            setSavedQuizInfo(
              hasProgress
                ? { completedQuestions: completed, totalQuestions: total, isPaused: Boolean(data.isPaused) }
                : null
            );
          } else {
            setSavedQuizInfo(null);
          }
        }
      } catch (err) {
        console.error('Failed to peek saved quiz status:', err);
      }
    };
    if (phase === 'lesson') {
      checkSavedQuiz();
    }
    const handleRefresh = () => checkSavedQuiz();
    window.addEventListener('learning-progress-updated', handleRefresh);
    return () => {
      cancelled = true;
      window.removeEventListener('learning-progress-updated', handleRefresh);
    };
  }, [subject, chapterName, phase]);

  const draftsRef = useRef<
    Record<
      string,
      {
        sessionTitle: string;
        studentNotes: string;
        keyPointers: string[];
        newPointerInput: string;
        savedNotesReward: any;
      }
    >
  >({});
  const currentSessionKeyRef = useRef<string>(`${initialSubject}::${initialChapterName}`);
  const lastSessionNonceRef = useRef<number>(sessionNonce);
  const prevVisibleRef = useRef<boolean>(isVisible);

  // If user left via sidebar after finishing a session ('done'), re-entering Study shows Step 1 chat
  useEffect(() => {
    if (!prevVisibleRef.current && isVisible && phase === 'done') {
      setSavedNotesReward(null);
      setNotesSaveStatus(null);
      setQuizResult(null);
      setSummaryData(null);
      setPhase('lesson');
      sessionStartTimeRef.current = Date.now();
    }
    prevVisibleRef.current = isVisible;
  }, [isVisible, phase]);

  // Switch/isolate studio state cleanly whenever subject, chapter, or launch trigger changes
  useEffect(() => {
    const nextSubject = initialSubject || 'Mathematics';
    const nextChapter = initialChapterName || `${nextSubject} Core Concepts`;
    const nextKey = `${nextSubject}::${nextChapter}`;
    const prevKey = currentSessionKeyRef.current;
    const isReentry = lastSessionNonceRef.current !== sessionNonce;
    lastSessionNonceRef.current = sessionNonce;

    if (prevKey !== nextKey) {
      // Persist outgoing draft in memory for that subject/chapter only
      draftsRef.current[prevKey] = {
        sessionTitle,
        studentNotes,
        keyPointers,
        newPointerInput,
        savedNotesReward,
      };
      currentSessionKeyRef.current = nextKey;

      const restored = draftsRef.current[nextKey];
      setSessionTitle(restored?.sessionTitle ?? `${nextChapter} Notes`);
      setStudentNotes(restored?.studentNotes ?? '');
      setKeyPointers(restored?.keyPointers ?? []);
      setNewPointerInput(restored?.newPointerInput ?? '');
      setSavedNotesReward(restored?.savedNotesReward ?? null);
      setNotesSaveStatus(null);
      setQuizResult(null);
      setSummaryData(null);
      setPhase('lesson');
      sessionStartTimeRef.current = Date.now();
    } else if (isReentry) {
      // Re-entering the same chapter (e.g. after finishing with <80%): return cleanly to chat/lesson
      setSavedNotesReward(null);
      setNotesSaveStatus(null);
      setQuizResult(null);
      setSummaryData(null);
      setPhase('lesson');
      sessionStartTimeRef.current = Date.now();
    }

    setSubject(nextSubject);
    setChapterName(nextChapter);
    if (initialChapterOrder) {
      setChapterOrder(initialChapterOrder);
    }
  }, [initialSubject, initialChapterName, initialChapterOrder, sessionNonce]);

  // Scroll companion chat down on new messages
  useEffect(() => {
    if (phase === 'lesson') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isChatLoading, phase]);

  // Auto-clear notes save feedback after 4 seconds
  useEffect(() => {
    if (notesSaveStatus) {
      const timer = setTimeout(() => setNotesSaveStatus(null), 4500);
      return () => clearTimeout(timer);
    }
  }, [notesSaveStatus]);

  // Send message to companion teacher with pedagogical lessonContext
  const handleSendChatMessage = async (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text || isChatLoading) return;

    if (!textToSend) setChatInput('');

    await sendMessage(text, {
      source: 'teacher_lesson',
      lessonContext: {
        subject,
        chapterName,
      },
    });
  };

  // Launch initial interactive lesson with companion tutor
  const handleStartInteractiveLesson = async () => {
    const starterPrompt = `Hi ${activeChar.name}! I'm ready to learn ${chapterName} in ${subject}. Can you introduce the key concepts and teach me step-by-step?`;
    await handleSendChatMessage(starterPrompt);
  };

  // AI Auto-Summarization: Synthesizes live chat dialogue & notes into structured revision pointers
  const handleSummarizeLesson = async () => {
    setIsSummarizing(true);
    setNotesSaveStatus(null);
    try {
      const res = await fetch('/api/notebook/extract-pointers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: studentNotes,
          subjectName: subject,
          chapterName,
          conversationHistory: messages,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotesSaveStatus(`⚠️ ${data.detail || 'Auto-summarization failed. Please try again.'}`);
      } else if (Array.isArray(data.pointers) && data.pointers.length > 0) {
        setKeyPointers((prev) => {
          const merged = [...prev];
          for (const ptr of data.pointers) {
            if (!merged.includes(ptr)) {
              merged.push(ptr);
            }
          }
          return merged;
        });

        setNotesSaveStatus('✨ AI summary pointers added to Key Takeaway Pointers!');
      } else {
        setNotesSaveStatus('✨ Could not extract extra pointers. Chat more with your teacher first!');
      }
    } catch (err: any) {
      console.error('Failed to summarize lesson:', err);
      setNotesSaveStatus('⚠️ Auto-summarization failed. Please try again.');
    } finally {
      setIsSummarizing(false);
    }
  };

  // Core save notes function (used by manual button, auto-advance, and quiz completion)
  const saveNotesInternal = async (notesToSave?: string, pointersToSave?: string[]) => {
    try {
      const notes = (notesToSave !== undefined ? notesToSave : studentNotes).trim();
      let pointers = pointersToSave !== undefined ? pointersToSave : keyPointers;

      // If pointers are empty, generate meaningful topic pointer
      if (!pointers || pointers.length === 0) {
        pointers = [`Completed guided interactive lesson and source analysis for ${chapterName}.`];
      }

      const finalNotes = notes;
      const finalTitle = sessionTitle.trim() || `${chapterName} Notes`;
      const durationMinutes = Math.max(5, Math.round((Date.now() - (sessionStartTimeRef.current || Date.now())) / 60000));

      const res = await fetch('/api/notebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: subject,
          sessionTitle: finalTitle,
          keyPointers: pointers,
          sessionNotes: finalNotes,
          durationMinutes,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSavedNotesReward(data.reward);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('notebook-entry-created', { detail: data.entry }));
          if (data.reward) {
            window.dispatchEvent(new CustomEvent('study-reward-earned', { detail: data.reward }));
          }
          window.dispatchEvent(new CustomEvent('learning-progress-updated', { detail: data.reward }));
        }
        return { success: true, reward: data.reward, entry: data.entry };
      }
      return { success: false, error: data.error };
    } catch (err: any) {
      console.error('Failed to auto-save notes:', err);
      return { success: false, error: err.message };
    }
  };

  // Save notes to student notebook in database (manual button click)
  const handleSaveNotes = async () => {
    setIsSavingNotes(true);
    setNotesSaveStatus(null);
    try {
      const res = await saveNotesInternal();
      if (res?.success) {
        setNotesSaveStatus(res.reward?.message || '⭐ Notes saved to your notebook!');
      } else {
        setNotesSaveStatus('⚠️ Failed to save notes: ' + (res?.error || 'Server error'));
      }
    } catch (err: any) {
      console.error('Failed to save notes:', err);
      setNotesSaveStatus('⚠️ Error connecting to server to save notes.');
    } finally {
      setIsSavingNotes(false);
    }
  };

  // Manual bullet pointer additions/removals
  const handleAddCustomPointer = () => {
    const trimmed = newPointerInput.trim();
    if (!trimmed) return;
    if (!keyPointers.includes(trimmed)) {
      setKeyPointers((prev) => [...prev, trimmed]);
    }
    setNewPointerInput('');
  };

  const handleRemovePointer = (indexToRemove: number) => {
    setKeyPointers((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Stepper Header Configuration
  const STEPS = [
    { id: 'lesson', label: '1. Companion Lesson & Notes', icon: BookOpen },
    { id: 'check', label: '2. Source Knowledge Check', icon: BookmarkCheck },
    { id: 'done', label: '3. Mastery Milestone', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Studio Header Bar */}
      {phase !== 'done' && (
        <div className="bg-white rounded-3xl border-2 border-stone-200 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateToLearn}
              className="w-9 h-9 rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition-colors cursor-pointer"
              title="Return to learning tree"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-[10px] font-heading font-black uppercase tracking-wider text-[#15803D] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
                Conversational Study Studio &bull; {subject}
              </div>
              <h1 className="text-base sm:text-lg font-heading font-black text-[#1F2937]">
                {chapterName}
              </h1>
            </div>
          </div>

          {/* Stepper Progress Badges */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isCurrent = phase === s.id;
              const isPassed = phase === 'check' && s.id === 'lesson';

              return (
                <div
                  key={s.id}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-all ${
                    isCurrent
                      ? 'bg-[#15803D] text-white shadow-2xs'
                      : isPassed
                      ? 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]'
                      : 'bg-stone-100 text-stone-400 opacity-60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE 1: CONVERSATIONAL LESSON & LIVE NOTEBOOK */}
      {phase === 'lesson' && (
        <div className="space-y-6">
          {savedQuizInfo && (
            <div className="bg-[#FFFBEB] border-2 border-[#FDE68A] rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div className="text-xs sm:text-sm text-[#78350F] font-medium flex items-center gap-2">
                <BookmarkCheck className="w-4 h-4 text-[#D97706] shrink-0" />
                <span>
                  <strong className="font-heading font-black">Saved Knowledge Check:</strong>{' '}
                  {savedQuizInfo.completedQuestions} of {savedQuizInfo.totalQuestions} question
                  {savedQuizInfo.totalQuestions === 1 ? '' : 's'} verified so far. Your answers and unlocked hints are saved.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPhase('check')}
                className="px-4 py-2 rounded-xl text-xs font-heading font-black text-white bg-[#D97706] hover:bg-[#B45309] transition-colors shrink-0 cursor-pointer self-start sm:self-auto"
              >
                Resume Saved Quiz ({savedQuizInfo.completedQuestions}/{savedQuizInfo.totalQuestions}) &rarr;
              </button>
            </div>
          )}

          {/* Mobile Tab Switcher (< 1024px) */}
          <div className="lg:hidden bg-white rounded-2xl border-2 border-stone-200 p-1.5 flex items-center gap-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setMobileTab('chat')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-heading font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
                mobileTab === 'chat'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'bg-stone-50 hover:bg-stone-100 text-[#4B5563]'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Teacher Chat</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('notes')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-heading font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
                mobileTab === 'notes'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'bg-stone-50 hover:bg-stone-100 text-[#4B5563]'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>My Notebook</span>
            </button>
          </div>

          {/* Desktop Side-by-Side Grid (Expanded Chat / Notebook) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: COMPANION TEACHER CHAT */}
            <div
              className={`lg:col-span-7 xl:col-span-8 flex flex-col h-[76vh] min-h-[720px] max-h-[920px] bg-white rounded-3xl border-2 border-stone-200 shadow-xs overflow-hidden ${
                mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
              }`}
            >
              {/* Teacher Header */}
              <div className="px-5 py-3.5 border-b-2 border-stone-100 bg-stone-50/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-white border-2 border-stone-200 flex items-center justify-center text-xl shadow-xs shrink-0">
                    {activeChar.avatar}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xs sm:text-sm font-heading font-black text-[#1F2937]">
                        {activeChar.name}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-heading font-black tracking-wide bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]">
                        {activeChar.style}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#374151] truncate">
                      Teaching <strong className="text-[#111827]">{chapterName}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="inline-flex items-center rounded-xl bg-white border border-stone-200 p-0.5 shadow-2xs"
                    role="group"
                    aria-label="Switch AI tutor persona"
                  >
                    {Object.values(CHARACTERS).map((c) => {
                      const active = c.id === activeChar.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCharacterId(c.id)}
                          title={`${c.name}: ${c.style}`}
                          className={`px-2 py-1 rounded-lg text-[11px] font-heading font-bold flex items-center gap-1 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#15803D] text-white shadow-2xs'
                              : 'text-[#374151] hover:bg-stone-100'
                          }`}
                        >
                          <span aria-hidden="true">{c.avatar}</span>
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#15803D] font-heading font-bold shrink-0">
                    <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-ping" />
                    Live Lesson
                  </div>
                </div>
              </div>

              {/* Chat Message Stream */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-stone-50/40">
                {/* Welcoming Lesson Opener Card if chat is quiet */}
                {messages.length === 0 && (
                  <div className="bg-white border-2 border-emerald-200/80 rounded-2xl p-5 shadow-xs text-center space-y-3 animate-in fade-in duration-300">
                    <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto text-2xl shadow-2xs">
                      {activeChar.avatar}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-heading font-black text-[#1F2937]">
                        Welcome to {chapterName}!
                      </h3>
                      <p className="text-xs text-[#4B5563] max-w-sm mx-auto leading-relaxed">
                        I&apos;m your personal tutor for this session. We&apos;ll explore the foundational concepts, break down step-by-step examples together, and jot down notes as we go!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartInteractiveLesson}
                      className="px-5 py-2.5 rounded-xl font-heading font-black text-xs text-white bg-[#15803D] hover:bg-[#166534] shadow-xs transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Start Interactive Lesson with {activeChar.name}</span>
                    </button>
                  </div>
                )}

                {/* Message Bubbles */}
                {messages.map((m) => {
                  const isUser = m.role === 'user';
                  const isMentor = m.role === 'mentor';

                  return (
                    <div
                      key={m.id}
                      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <div className="w-8 h-8 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-sm shadow-2xs shrink-0 self-start mt-1">
                          {activeChar.avatar}
                        </div>
                      )}

                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                          isUser
                            ? 'bg-[#15803D] text-white rounded-br-xs shadow-xs font-medium'
                            : isMentor
                            ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] rounded-bl-xs font-medium'
                            : 'bg-white text-[#1F2937] border border-stone-200/90 rounded-bl-xs shadow-2xs font-normal'
                        }`}
                      >
                        <MarkdownMath
                          content={m.content}
                          variant={isUser ? 'user' : isMentor ? 'mentor' : 'assistant'}
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Companion Thinking / Typing Indicator */}
                {isChatLoading && (
                  <div className="flex gap-3 justify-start items-center">
                    <div className="w-8 h-8 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-sm shadow-2xs shrink-0">
                      {activeChar.avatar}
                    </div>
                    <div className="bg-white border border-stone-200 rounded-2xl rounded-bl-xs px-4 py-2.5 flex items-center gap-1.5 shadow-2xs">
                      <div className="w-2 h-2 rounded-full bg-[#15803D] animate-bounce" />
                      <div
                        className="w-2 h-2 rounded-full bg-[#15803D] animate-bounce"
                        style={{ animationDelay: '0.2s' }}
                      />
                      <div
                        className="w-2 h-2 rounded-full bg-[#15803D] animate-bounce"
                        style={{ animationDelay: '0.4s' }}
                      />
                      <span className="text-[11px] text-stone-500 font-medium ml-2">
                        {activeChar.name} is formulating guidance...
                      </span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {chatError && (
                <div className="mx-4 mt-2 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between gap-2">
                  <span className="truncate">{chatError}</span>
                  <button type="button" onClick={clearChatError} className="text-rose-600 hover:text-rose-900 font-bold shrink-0 cursor-pointer">
                    Dismiss
                  </button>
                </div>
              )}

              {/* Quick Action Suggestion Chips */}
              <div className="px-4 py-2 border-t border-stone-100 bg-white flex items-center gap-2 overflow-x-auto no-scrollbar">
                {quickChips.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendChatMessage(chip)}
                    className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-heading font-bold text-[#15803D] bg-[#DCFCE7]/70 hover:bg-[#DCFCE7] border border-[#86EFAC] transition-all cursor-pointer flex items-center gap-1"
                  >
                    <Lightbulb className="w-3 h-3 text-[#15803D]" />
                    <span>{chip}</span>
                  </button>
                ))}
              </div>

              {/* Chat Input Bar */}
              <div className="p-3 sm:p-4 border-t-2 border-stone-100 bg-white">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChatMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Ask ${activeChar.name} a question or explain your thought process...`}
                    disabled={isChatLoading}
                    className="flex-1 bg-stone-50 border-2 border-stone-200 rounded-2xl px-4 py-2.5 text-xs sm:text-sm text-[#1F2937] placeholder-stone-400 focus:outline-hidden focus:border-[#15803D] focus:bg-white transition-all disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || isChatLoading}
                    className="w-10 h-10 rounded-2xl bg-[#15803D] text-white hover:bg-[#166534] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center shrink-0 shadow-xs transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>

            {/* RIGHT COLUMN: LIVE STUDENT NOTEBOOK STUDIO */}
            <div
              className={`lg:col-span-5 xl:col-span-4 flex flex-col h-[76vh] min-h-[720px] max-h-[920px] bg-white rounded-3xl border-2 border-stone-200 shadow-xs overflow-hidden ${
                mobileTab === 'notes' ? 'flex' : 'hidden lg:flex'
              }`}
            >
              {/* Notebook Header */}
              <div className="px-5 py-3.5 border-b-2 border-stone-200 bg-stone-50 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center font-bold text-xs border border-[#86EFAC] shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-heading font-black text-[#111827]">
                      Study Notebook
                    </h2>
                    <p className="text-xs text-[#374151] font-medium">
                      Jot your notes &amp; summarize key takeaways
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveNotes}
                  disabled={isSavingNotes}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-heading font-black text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {isSavingNotes ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Notes</span>
                </button>
              </div>

              {/* Status Toast Banner */}
              {notesSaveStatus && (
                <div className="px-4 py-2 bg-[#DCFCE7] border-b border-[#86EFAC] text-[#14532D] text-xs font-heading font-bold flex items-center gap-2 animate-in fade-in duration-200">
                  <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  <span className="truncate">{notesSaveStatus}</span>
                </div>
              )}

              {/* Scrollable Notebook Workspace */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 bg-white">
                {/* Session Title Field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-heading font-black uppercase tracking-wider text-[#374151] block">
                    Session Title
                  </label>
                  <input
                    type="text"
                    value={sessionTitle}
                    onChange={(e) => setSessionTitle(e.target.value)}
                    className="w-full bg-[#F9FAFB] border-2 border-stone-300 rounded-xl px-3.5 py-2 text-sm font-heading font-bold text-[#111827] focus:outline-hidden focus:border-[#15803D] focus:bg-white transition-colors"
                  />
                </div>

                {/* Live Notes Textarea */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-heading font-black uppercase tracking-wider text-[#374151]">
                      Your Personal Notes
                    </label>
                    <span className="text-xs font-semibold text-[#4B5563] tabular-nums">
                      {studentNotes.length} chars
                    </span>
                  </div>
                  <textarea
                    value={studentNotes}
                    onChange={(e) => setStudentNotes(e.target.value)}
                    rows={6}
                    placeholder="Write formulas, derivations, questions, or takeaways in your own words..."
                    className="w-full bg-[#F9FAFB] border-2 border-stone-300 rounded-2xl p-3.5 text-sm leading-6 text-[#111827] placeholder-[#6B7280] focus:outline-hidden focus:border-[#15803D] focus:bg-white resize-none transition-colors"
                  />
                </div>

                {/* AI Revision Pointers Section */}
                <div className="space-y-3 pt-3 border-t-2 border-stone-200">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#D97706]" />
                      <span className="text-xs sm:text-sm font-heading font-black text-[#111827]">
                        AI Summary Pointers
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleSummarizeLesson}
                      disabled={isSummarizing || (messages.length === 0 && !studentNotes.trim())}
                      className="px-3 py-1.5 rounded-xl text-xs font-heading font-black text-[#78350F] bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B]/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1.5 cursor-pointer"
                      title="Summarize chat and notes into revision bullet points"
                    >
                      {isSummarizing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B45309]" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                      )}
                      <span>Summarize Lesson</span>
                    </button>
                  </div>

                  {/* Bullet Pointers List */}
                  {keyPointers.length === 0 ? (
                    <div className="p-4 rounded-2xl border-2 border-dashed border-[#FCD34D] bg-[#FFFBEB]/70 text-center space-y-1.5">
                      <p className="text-xs font-heading font-bold text-[#374151]">
                        No summary pointers yet.
                      </p>
                      <p className="text-xs text-[#4B5563] leading-relaxed">
                        Chat with your tutor and click <strong className="text-[#111827]">Summarize Lesson</strong> or add a point below. Saved notes will pair these above your personal notes.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 rounded-2xl bg-[#FEF3C7]/70 border border-[#FDE68A] p-3">
                      {keyPointers.map((ptr, idx) => (
                        <div
                          key={idx}
                          className="group py-2 px-2.5 rounded-xl hover:bg-[#FEF3C7] transition-colors flex items-start justify-between gap-2 text-xs sm:text-sm text-[#111827] leading-relaxed animate-in fade-in duration-200"
                        >
                          <div className="flex items-start gap-2 min-w-0 flex-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] shrink-0 mt-2" />
                            <div className="min-w-0 flex-1 text-[#111827]">
                              <MarkdownMath content={ptr} variant="mentor" />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePointer(idx)}
                            className="text-[#6B7280] hover:text-red-600 opacity-75 group-hover:opacity-100 transition-opacity p-1 cursor-pointer shrink-0"
                            title="Remove pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Custom Pointer Input */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={newPointerInput}
                      onChange={(e) => setNewPointerInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomPointer();
                        }
                      }}
                      placeholder="Add an extra key formula or takeaway..."
                      className="flex-1 bg-[#F9FAFB] border-2 border-stone-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-[#111827] placeholder-[#6B7280] focus:outline-hidden focus:border-[#15803D] focus:bg-white transition-colors"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomPointer}
                      disabled={!newPointerInput.trim()}
                      className="px-3 py-2 rounded-xl text-xs font-heading font-black text-[#111827] bg-stone-200 hover:bg-stone-300 disabled:opacity-40 transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Action Bar: Ready for Source Knowledge Check */}
          <div className="bg-gradient-to-r from-[#DCFCE7] via-white to-[#FEF3C7] rounded-3xl border-2 border-[#86EFAC] p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
                <span className="text-xs font-heading font-black uppercase tracking-wider text-[#166534]">
                  Phase 1 Complete? Take the Knowledge Check
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-heading font-black text-[#1F2937]">
                Ready to verify your understanding against textbook sources?
              </h3>
              <p className="text-xs text-[#4B5563] max-w-xl">
                Test your mastery against textbook sources. Earning &ge;80% quiz accuracy on this chapter awards +50 bonus {subject} XP and unlocks the next chapter on the learning tree!
              </p>
            </div>

            <button
              type="button"
              onClick={async () => {
                if (!savedNotesReward) {
                  saveNotesInternal();
                }
                setPhase('check');
              }}
              className="px-6 py-3.5 rounded-2xl font-heading font-black text-xs sm:text-sm text-white bg-[#15803D] hover:bg-[#166534] border-b-4 border-[#14532D] shadow-md transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer active:translate-y-0.5"
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>
                {savedQuizInfo
                  ? `Resume Saved Knowledge Check (${savedQuizInfo.completedQuestions}/${savedQuizInfo.totalQuestions})`
                  : 'Take Source Knowledge Check'}{' '}
                &rarr;
              </span>
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: SOURCE-GROUNDED KNOWLEDGE CHECK */}
      {phase === 'check' && (
        <CheckStep
          subject={subject}
          chapterName={chapterName}
          conversationHistory={lessonTranscript}
          conversationId={conversationId}
          onCheckPassed={async (res) => {
            setSavedQuizInfo(null);
            setQuizResult(res);
            let reward = savedNotesReward;
            if (!reward) {
              const saveRes = await saveNotesInternal();
              if (saveRes?.reward) {
                reward = saveRes.reward;
              }
            }
            const checkXp = typeof res.totalCheckXp === 'number' ? res.totalCheckXp : ((res.earnedXp || 40) + (res.questXpEarned || 0));
            const checkStars = typeof res.totalCheckStars === 'number' ? res.totalCheckStars : (res.starsEarned || 0);
            const totalEarnedXp = checkXp + (reward?.scoreEarned || 0);
            const totalStars = (reward?.starsEarned || 0) + checkStars;
            setSummaryData({
              subject,
              chapterName,
              totalXp: totalEarnedXp,
              stars: totalStars,
              currentStreak: res.currentStreak || reward?.currentStreak || 1,
              chapterMastered: Boolean(res.chapterMastered),
              accuracyPercent: Math.round((res.newAccuracy || 0) * 100),
              unlockedNextChapter: res.unlockedNextChapter || null,
              durationMinutes: Math.max(10, Math.round((Date.now() - (sessionStartTimeRef.current || Date.now())) / 60000)),
            });
            setPhase('done');
          }}
          onSaveAndLeave={() => {
            setPhase('lesson');
            onNavigateToLearn();
          }}
        />
      )}

      {/* PHASE 3: DONE & MASTERY RECOGNITION */}
      {phase === 'done' && summaryData && (
        <SessionDoneCard
          summary={summaryData}
          onRetryLesson={() => {
            setSavedNotesReward(null);
            setNotesSaveStatus(null);
            setQuizResult(null);
            setSummaryData(null);
            setPhase('lesson');
            sessionStartTimeRef.current = Date.now();
          }}
          onReturnToTree={() => {
            setSavedNotesReward(null);
            setNotesSaveStatus(null);
            setQuizResult(null);
            setSummaryData(null);
            setPhase('lesson');
            onNavigateToLearn();
          }}
          onViewNotes={() => {
            setSavedNotesReward(null);
            setNotesSaveStatus(null);
            setQuizResult(null);
            setSummaryData(null);
            setPhase('lesson');
            onNavigateToNotes();
          }}
        />
      )}
    </div>
  );
}
