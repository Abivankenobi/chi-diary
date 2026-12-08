'use client';

import React, { useState, useEffect } from 'react';
import {
  Target,
  Award,
  CheckCircle2,
  Circle,
  Flame,
  Sparkles,
  BookOpen,
  ChevronRight,
  Lock,
  Unlock,
  Brain,
  Check,
  ArrowLeft,
  PenLine,
  Clock,
  RefreshCw,
} from 'lucide-react';
import MarkdownMath from '@/components/shared/MarkdownMath';
import { extractUserWrittenNotes } from '@/lib/notebookFormat';

interface SubjectNotebookEntry {
  id: string;
  subjectName: string;
  sessionTitle: string;
  keyPointers: string[];
  sessionNotes: string;
  durationMinutes: number;
  starsEarned: number;
  createdAt: string;
}

interface Quest {
  id: string;
  title: string;
  questType: string;
  xpReward: number;
  targetCount: number;
  currentProgress: number;
  isCompleted: boolean;
  subject: string;
}

interface Achievement {
  id: string;
  badgeKey: string;
  title: string;
  description: string;
  icon: string;
  demonstratedEvidence?: string;
}

interface Chapter {
  id: string;
  userId?: string;
  subject: string;
  chapterName: string;
  topicName?: string;
  chapterOrder: number;
  totalChapters?: number;
  masteryThreshold?: number;
  description?: string;
  demonstratedAccuracy: number;
  totalQuizAttempts?: number;
  passedAttempts?: number;
  isUnlocked: boolean;
  isMastered: boolean;
}

type ProgressionTopic = Chapter;

interface SubjectItem {
  id: string;
  subjectNumber: number;
  name: string;
  targetGoal: string;
  color: string;
}

const THEME_ACCENTS: Record<string, {
  bannerBg: string;
  bannerBorder: string;
  pillSelected: string;
  activeNodeBorder: string;
  activeRing: string;
  activeText: string;
  iconText: string;
  iconBoxBg: string;
  iconBoxBorder: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  progressBarBg: string;
  nodeMasteredBg: string;
  nodeMasteredBorder: string;
  nodeMasteredRing: string;
  nodeMasteredBadge: string;
  buttonBg: string;
  buttonHover: string;
  buttonBorder: string;
  questDoneBg: string;
  questDoneBorder: string;
  questDoneText: string;
}> = {
  emerald: {
    bannerBg: 'bg-[#15803D]',
    bannerBorder: 'border-[#14532D]',
    pillSelected: 'bg-[#15803D] text-white border-[#14532D]',
    activeNodeBorder: 'border-[#15803D]',
    activeRing: 'ring-[#86EFAC]',
    activeText: 'text-[#15803D]',
    iconText: 'text-[#15803D]',
    iconBoxBg: 'bg-[#DCFCE7]',
    iconBoxBorder: 'border-[#86EFAC]',
    badgeBg: 'bg-[#DCFCE7]',
    badgeText: 'text-[#166534]',
    badgeBorder: 'border-[#86EFAC]',
    progressBarBg: 'bg-[#22C55E]',
    nodeMasteredBg: 'bg-[#15803D]',
    nodeMasteredBorder: 'border-[#14532D]',
    nodeMasteredRing: 'ring-[#86EFAC]/50',
    nodeMasteredBadge: 'text-[#166534] bg-[#DCFCE7] border-[#86EFAC]',
    buttonBg: 'bg-[#15803D]',
    buttonHover: 'hover:bg-[#166534]',
    buttonBorder: 'border-[#14532D]',
    questDoneBg: 'bg-[#DCFCE7]/60',
    questDoneBorder: 'border-[#86EFAC]',
    questDoneText: 'text-[#166534]',
  },
  blue: {
    bannerBg: 'bg-[#2563EB]',
    bannerBorder: 'border-[#1D4ED8]',
    pillSelected: 'bg-[#2563EB] text-white border-[#1D4ED8]',
    activeNodeBorder: 'border-[#2563EB]',
    activeRing: 'ring-[#BFDBFE]',
    activeText: 'text-[#2563EB]',
    iconText: 'text-[#2563EB]',
    iconBoxBg: 'bg-[#DBEAFE]',
    iconBoxBorder: 'border-[#93C5FD]',
    badgeBg: 'bg-[#DBEAFE]',
    badgeText: 'text-[#1E40AF]',
    badgeBorder: 'border-[#93C5FD]',
    progressBarBg: 'bg-[#3B82F6]',
    nodeMasteredBg: 'bg-[#2563EB]',
    nodeMasteredBorder: 'border-[#1E40AF]',
    nodeMasteredRing: 'ring-[#93C5FD]/50',
    nodeMasteredBadge: 'text-[#1E40AF] bg-[#DBEAFE] border-[#93C5FD]',
    buttonBg: 'bg-[#2563EB]',
    buttonHover: 'hover:bg-[#1D4ED8]',
    buttonBorder: 'border-[#1E40AF]',
    questDoneBg: 'bg-[#DBEAFE]/60',
    questDoneBorder: 'border-[#93C5FD]',
    questDoneText: 'text-[#1E40AF]',
  },
  amber: {
    bannerBg: 'bg-[#D97706]',
    bannerBorder: 'border-[#B45309]',
    pillSelected: 'bg-[#D97706] text-white border-[#B45309]',
    activeNodeBorder: 'border-[#D97706]',
    activeRing: 'ring-[#FDE68A]',
    activeText: 'text-[#D97706]',
    iconText: 'text-[#D97706]',
    iconBoxBg: 'bg-[#FEF3C7]',
    iconBoxBorder: 'border-[#FDE68A]',
    badgeBg: 'bg-[#FEF3C7]',
    badgeText: 'text-[#92400E]',
    badgeBorder: 'border-[#FDE68A]',
    progressBarBg: 'bg-[#F59E0B]',
    nodeMasteredBg: 'bg-[#D97706]',
    nodeMasteredBorder: 'border-[#B45309]',
    nodeMasteredRing: 'ring-[#FDE68A]/60',
    nodeMasteredBadge: 'text-[#92400E] bg-[#FEF3C7] border-[#FDE68A]',
    buttonBg: 'bg-[#D97706]',
    buttonHover: 'hover:bg-[#B45309]',
    buttonBorder: 'border-[#92400E]',
    questDoneBg: 'bg-[#FEF3C7]/70',
    questDoneBorder: 'border-[#FDE68A]',
    questDoneText: 'text-[#92400E]',
  },
  purple: {
    bannerBg: 'bg-[#7C3AED]',
    bannerBorder: 'border-[#6D28D9]',
    pillSelected: 'bg-[#7C3AED] text-white border-[#6D28D9]',
    activeNodeBorder: 'border-[#7C3AED]',
    activeRing: 'ring-[#DDD6FE]',
    activeText: 'text-[#7C3AED]',
    iconText: 'text-[#7C3AED]',
    iconBoxBg: 'bg-[#EDE9FE]',
    iconBoxBorder: 'border-[#DDD6FE]',
    badgeBg: 'bg-[#EDE9FE]',
    badgeText: 'text-[#5B21B6]',
    badgeBorder: 'border-[#C4B5FD]',
    progressBarBg: 'bg-[#8B5CF6]',
    nodeMasteredBg: 'bg-[#7C3AED]',
    nodeMasteredBorder: 'border-[#5B21B6]',
    nodeMasteredRing: 'ring-[#DDD6FE]/60',
    nodeMasteredBadge: 'text-[#5B21B6] bg-[#EDE9FE] border-[#C4B5FD]',
    buttonBg: 'bg-[#7C3AED]',
    buttonHover: 'hover:bg-[#6D28D9]',
    buttonBorder: 'border-[#5B21B6]',
    questDoneBg: 'bg-[#EDE9FE]/70',
    questDoneBorder: 'border-[#C4B5FD]',
    questDoneText: 'text-[#5B21B6]',
  },
  rose: {
    bannerBg: 'bg-[#E11D48]',
    bannerBorder: 'border-[#BE123C]',
    pillSelected: 'bg-[#E11D48] text-white border-[#9F1239]',
    activeNodeBorder: 'border-[#E11D48]',
    activeRing: 'ring-[#FECDD3]',
    activeText: 'text-[#E11D48]',
    iconText: 'text-[#E11D48]',
    iconBoxBg: 'bg-[#FFE4E6]',
    iconBoxBorder: 'border-[#FECDD3]',
    badgeBg: 'bg-[#FFE4E6]',
    badgeText: 'text-[#9F1239]',
    badgeBorder: 'border-[#FECDD3]',
    progressBarBg: 'bg-[#F43F5E]',
    nodeMasteredBg: 'bg-[#E11D48]',
    nodeMasteredBorder: 'border-[#9F1239]',
    nodeMasteredRing: 'ring-[#FECDD3]/60',
    nodeMasteredBadge: 'text-[#9F1239] bg-[#FFE4E6] border-[#FECDD3]',
    buttonBg: 'bg-[#E11D48]',
    buttonHover: 'hover:bg-[#BE123C]',
    buttonBorder: 'border-[#9F1239]',
    questDoneBg: 'bg-[#FFE4E6]/70',
    questDoneBorder: 'border-[#FECDD3]',
    questDoneText: 'text-[#9F1239]',
  },
  cyan: {
    bannerBg: 'bg-[#0891B2]',
    bannerBorder: 'border-[#0E7490]',
    pillSelected: 'bg-[#0891B2] text-white border-[#155E75]',
    activeNodeBorder: 'border-[#0891B2]',
    activeRing: 'ring-[#A5F3FC]',
    activeText: 'text-[#0891B2]',
    iconText: 'text-[#0891B2]',
    iconBoxBg: 'bg-[#CFFAFE]',
    iconBoxBorder: 'border-[#A5F3FC]',
    badgeBg: 'bg-[#CFFAFE]',
    badgeText: 'text-[#155E75]',
    badgeBorder: 'border-[#A5F3FC]',
    progressBarBg: 'bg-[#06B6D4]',
    nodeMasteredBg: 'bg-[#0891B2]',
    nodeMasteredBorder: 'border-[#155E75]',
    nodeMasteredRing: 'ring-[#A5F3FC]/60',
    nodeMasteredBadge: 'text-[#155E75] bg-[#CFFAFE] border-[#A5F3FC]',
    buttonBg: 'bg-[#0891B2]',
    buttonHover: 'hover:bg-[#0E7490]',
    buttonBorder: 'border-[#155E75]',
    questDoneBg: 'bg-[#CFFAFE]/70',
    questDoneBorder: 'border-[#A5F3FC]',
    questDoneText: 'text-[#155E75]',
  },
  teal: {
    bannerBg: 'bg-[#0D9488]',
    bannerBorder: 'border-[#0F766E]',
    pillSelected: 'bg-[#0D9488] text-white border-[#0F766E]',
    activeNodeBorder: 'border-[#0D9488]',
    activeRing: 'ring-[#99F6E4]',
    activeText: 'text-[#0D9488]',
    iconText: 'text-[#0D9488]',
    iconBoxBg: 'bg-[#CCFBF1]',
    iconBoxBorder: 'border-[#99F6E4]',
    badgeBg: 'bg-[#CCFBF1]',
    badgeText: 'text-[#115E59]',
    badgeBorder: 'border-[#99F6E4]',
    progressBarBg: 'bg-[#14B8A6]',
    nodeMasteredBg: 'bg-[#0D9488]',
    nodeMasteredBorder: 'border-[#115E59]',
    nodeMasteredRing: 'ring-[#99F6E4]/60',
    nodeMasteredBadge: 'text-[#115E59] bg-[#CCFBF1] border-[#99F6E4]',
    buttonBg: 'bg-[#0D9488]',
    buttonHover: 'hover:bg-[#0F766E]',
    buttonBorder: 'border-[#115E59]',
    questDoneBg: 'bg-[#CCFBF1]/70',
    questDoneBorder: 'border-[#99F6E4]',
    questDoneText: 'text-[#115E59]',
  },
  indigo: {
    bannerBg: 'bg-[#4F46E5]',
    bannerBorder: 'border-[#4338CA]',
    pillSelected: 'bg-[#4F46E5] text-white border-[#4338CA]',
    activeNodeBorder: 'border-[#4F46E5]',
    activeRing: 'ring-[#C7D2FE]',
    activeText: 'text-[#4F46E5]',
    iconText: 'text-[#4F46E5]',
    iconBoxBg: 'bg-[#E0E7FF]',
    iconBoxBorder: 'border-[#C7D2FE]',
    badgeBg: 'bg-[#E0E7FF]',
    badgeText: 'text-[#3730A3]',
    badgeBorder: 'border-[#C7D2FE]',
    progressBarBg: 'bg-[#6366F1]',
    nodeMasteredBg: 'bg-[#4F46E5]',
    nodeMasteredBorder: 'border-[#3730A3]',
    nodeMasteredRing: 'ring-[#C7D2FE]/60',
    nodeMasteredBadge: 'text-[#3730A3] bg-[#E0E7FF] border-[#C7D2FE]',
    buttonBg: 'bg-[#4F46E5]',
    buttonHover: 'hover:bg-[#4338CA]',
    buttonBorder: 'border-[#3730A3]',
    questDoneBg: 'bg-[#E0E7FF]/70',
    questDoneBorder: 'border-[#C7D2FE]',
    questDoneText: 'text-[#3730A3]',
  },
};

interface LearningJourneyCardProps {
  selectedSubject?: string;
  onSelectSubject?: (subj: string) => void;
  onStartSession?: (subject: string, chapter: { chapterName: string; chapterOrder: number }) => void;
  onActiveChapterResolved?: (subject: string, chapter: { chapterName: string; chapterOrder: number }) => void;
}

export default function LearningJourneyCard({
  selectedSubject: externalSelectedSubject,
  onSelectSubject,
  onStartSession,
  onActiveChapterResolved,
}: LearningJourneyCardProps = {}) {
  const [journey, setJourney] = useState<any>(null);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>(externalSelectedSubject || 'Mathematics');
  const [selectedChapterModal, setSelectedChapterModal] = useState<Chapter | null>(null);
  const [modalView, setModalView] = useState<'details' | 'notes'>('details');
  const [subjectNotes, setSubjectNotes] = useState<SubjectNotebookEntry[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [completingRevision, setCompletingRevision] = useState(false);
  const [revisionFeedback, setRevisionFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [journeyError, setJourneyError] = useState<string | null>(null);

  // Sync externalSelectedSubject if provided
  useEffect(() => {
    if (externalSelectedSubject && externalSelectedSubject !== selectedSubject) {
      setSelectedSubject(externalSelectedSubject);
    }
  }, [externalSelectedSubject]);

  // Fetch subjects configured for this teen
  useEffect(() => {
    const loadSubjects = () => {
      fetch('/api/subjects')
        .then(r => r.json())
        .then(d => {
          if (d.subjects && d.subjects.length > 0) {
            setSubjects(d.subjects);
            if (!externalSelectedSubject && !d.subjects.some((s: SubjectItem) => s.name === selectedSubject)) {
              const first = d.subjects[0].name;
              setSelectedSubject(first);
              onSelectSubject?.(first);
            }
          }
        })
        .catch(err => console.error('Failed to load subjects:', err));
    };
    loadSubjects();
    window.addEventListener('subjects-updated', loadSubjects);
    window.addEventListener('focus', loadSubjects);
    return () => {
      window.removeEventListener('subjects-updated', loadSubjects);
      window.removeEventListener('focus', loadSubjects);
    };
  }, []);

  const fetchJourney = async (subj: string) => {
    try {
      setLoading(true);
      setJourneyError(null);
      const res = await fetch(`/api/learning-journey?subject=${encodeURIComponent(subj)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.journey) {
        setJourney(data.journey);
        const chaps: Chapter[] = data.journey.chapters || data.journey.progressionTopics || [];
        const active =
          chaps.find((c) => c.isUnlocked && !c.isMastered) || chaps[chaps.length - 1];
        if (active) {
          onActiveChapterResolved?.(subj, {
            chapterName: active.chapterName || active.topicName || `${subj} Core Concepts`,
            chapterOrder: active.chapterOrder || 1,
          });
        }
      } else if (!res.ok) {
        setJourney(null);
        setJourneyError(data.detail || `Could not load learning pathway for ${subj}.`);
      }
    } catch (err: any) {
      console.error(err);
      setJourneyError(err?.message || 'Could not reach server to load learning pathway.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJourney(selectedSubject);

    // Live reactive listener: auto-refreshes journey tree when quizzes are submitted
    const handleProgressUpdate = () => {
      fetchJourney(selectedSubject);
    };

    window.addEventListener('learning-progress-updated', handleProgressUpdate);
    window.addEventListener('study-reward-earned', handleProgressUpdate);
    window.addEventListener('notebook-entry-created', handleProgressUpdate);
    window.addEventListener('focus', handleProgressUpdate);
    window.addEventListener('popstate', handleProgressUpdate);
    return () => {
      window.removeEventListener('learning-progress-updated', handleProgressUpdate);
      window.removeEventListener('study-reward-earned', handleProgressUpdate);
      window.removeEventListener('notebook-entry-created', handleProgressUpdate);
      window.removeEventListener('focus', handleProgressUpdate);
      window.removeEventListener('popstate', handleProgressUpdate);
    };
  }, [selectedSubject]);

  const handleSelectSubject = (subjName: string) => {
    setSelectedSubject(subjName);
    onSelectSubject?.(subjName);
  };

  const openChapterModal = (chapter: Chapter) => {
    setSelectedChapterModal(chapter);
    setModalView('details');
    setSubjectNotes([]);
    setRevisionFeedback(null);
  };

  const handleOpenQuickNotesOverview = async () => {
    setModalView('notes');
    setNotesLoading(true);
    setRevisionFeedback(null);
    try {
      const res = await fetch(`/api/notebook/entries?subjectName=${encodeURIComponent(selectedSubject)}&limit=50`);
      const data = await res.json().catch(() => ({}));
      const raw: SubjectNotebookEntry[] = Array.isArray(data.entries) ? data.entries : [];
      const sorted = [...raw].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setSubjectNotes(sorted);
    } catch (err) {
      console.error('Failed to load subject revision notes:', err);
      setSubjectNotes([]);
    } finally {
      setNotesLoading(false);
    }
  };

  const handleCompleteQuickRevision = async () => {
    if (!selectedChapterModal || completingRevision) return;
    setCompletingRevision(true);
    setRevisionFeedback(null);
    try {
      const res = await fetch('/api/notebook/revision/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: selectedSubject,
          chapterName: selectedChapterModal.chapterName,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setRevisionFeedback(data.message || `Quick revision completed! +${data.questXpEarned || 15} XP`);
        if (typeof window !== 'undefined') {
          if ((data.questXpEarned || 0) > 0) {
            window.dispatchEvent(
              new CustomEvent('study-reward-earned', {
                detail: {
                  message: data.message,
                  starsEarned: 0,
                  scoreEarned: data.questXpEarned,
                },
              })
            );
          }
          window.dispatchEvent(new CustomEvent('learning-progress-updated', { detail: data }));
        }
      } else {
        setRevisionFeedback(data.detail || 'Could not complete quick revision right now.');
      }
    } catch (err) {
      console.error('Failed to complete quick revision:', err);
      setRevisionFeedback('Could not reach the server to complete quick revision.');
    } finally {
      setCompletingRevision(false);
    }
  };

  if (!journey && loading) {
    return (
      <div className="bg-white rounded-3xl border-2 border-stone-200 p-8 shadow-xs mb-8 flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-[#15803D] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-heading font-black text-[#4B5563] uppercase tracking-wider">
            Loading Learning Pathway...
          </span>
        </div>
      </div>
    );
  }

  if (!journey && journeyError) {
    return (
      <div className="bg-white rounded-3xl border-2 border-rose-200 p-8 shadow-xs mb-8 text-center space-y-3">
        <p className="text-sm font-heading font-black text-rose-800">Learning Pathway Unavailable</p>
        <p className="text-xs text-rose-700 max-w-md mx-auto">{journeyError}</p>
        <button
          type="button"
          onClick={() => fetchJourney(selectedSubject)}
          className="px-4 py-2 rounded-xl text-xs font-heading font-black text-white bg-[#15803D] hover:bg-[#166534] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!journey) return null;

  // Resolve active subject color accent
  const activeSubjectObj = subjects.find(s => s.name === selectedSubject);
  const activeColorKey = activeSubjectObj?.color || 'emerald';
  const currentAccent = THEME_ACCENTS[activeColorKey] || THEME_ACCENTS.emerald;

  const currentXp = journey.currentXp ?? 0;
  const nextLevelXp = journey.nextLevelXp ?? 100;
  const baseXp = journey.levelBaseXp ?? 0;
  const level = journey.level ?? 1;
  const levelTitle = journey.levelTitle || 'Master Learner';
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((currentXp - baseXp) / Math.max(1, nextLevelXp - baseXp)) * 100))
  );

  // Real activity per day of the current Mon-Sun week, computed by the backend
  const wc: Record<string, boolean | number | string | undefined> = journey.weeklyConsistency || {};
  const todayKey: string =
    (typeof wc.todayKey === 'string' && wc.todayKey) ||
    ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()];
  const weekDays = [
    { key: 'mon', label: 'M' },
    { key: 'tue', label: 'T' },
    { key: 'wed', label: 'W' },
    { key: 'thu', label: 'T' },
    { key: 'fri', label: 'F' },
    { key: 'sat', label: 'S' },
    { key: 'sun', label: 'S' },
  ].map((d) => ({ label: d.label, active: Boolean(wc[d.key]), isToday: d.key === todayKey }));

  // Alternating horizontal offsets for the vertical zigzag
  const zigzagOffsets = ['translate-x-0', '-translate-x-6', 'translate-x-6', '-translate-x-4', 'translate-x-0'];

  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 p-6 sm:p-8 shadow-xs mb-8 transition-all">
      {/* Header Label */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b-2 border-stone-100">
        <div className="flex items-center gap-2">
          <span className={`w-8 h-8 rounded-xl ${currentAccent.iconBoxBg} ${currentAccent.badgeText} flex items-center justify-center font-bold text-xs border ${currentAccent.iconBoxBorder}`}>
            <BookOpen className={`w-4 h-4 ${currentAccent.iconText}`} aria-hidden="true" />
          </span>
          <div>
            <span className={`text-xs font-heading font-black uppercase tracking-wider ${currentAccent.activeText} block`}>
              Learning Journey Engine
            </span>
            <span className="text-xs font-sans text-[#4B5563]">UNIFIED STUDENT PROGRESSION EXPERIENCE</span>
          </div>
        </div>
        <span className={`text-xs font-heading font-extrabold ${currentAccent.badgeBg} ${currentAccent.badgeText} border-2 ${currentAccent.badgeBorder} px-3.5 py-1 rounded-xl tabular-nums`}>
          Level {level} &bull; {levelTitle}
        </span>
      </div>

      {/* Dynamic Subject Switcher Pill Bar */}
      {subjects.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
            <span className="text-[11px] font-heading font-black text-[#4B5563] uppercase tracking-wider shrink-0 mr-1.5">
              Subject Path:
            </span>
            {subjects.map(s => {
              const isSelected = s.name === selectedSubject;
              const sColor = THEME_ACCENTS[s.color] || THEME_ACCENTS.emerald;
              return (
                <button
                  key={s.id || s.subjectNumber}
                  type="button"
                  onClick={() => handleSelectSubject(s.name)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-heading font-extrabold transition-all shrink-0 flex items-center gap-1.5 border cursor-pointer ${
                    isSelected
                      ? `${sColor.pillSelected} shadow-xs scale-102`
                      : 'bg-stone-50 hover:bg-stone-100 text-[#4B5563] border-stone-200'
                  }`}
                >
                  <span>{s.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Featured Subject Progression Path (Left Col on xl screens, max-w-sm centered) */}
        <div className="xl:col-span-6 flex flex-col items-center">
          {/* Dynamic Subject Unit Banner (fixes 'Algebra Explorer Explorer' bug) */}
          <div className={`w-full max-w-md ${currentAccent.bannerBg} text-white rounded-2xl border-b-4 ${currentAccent.bannerBorder} p-5 mb-8 shadow-md text-center transition-all`}>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/20 text-white text-xs font-heading font-extrabold mb-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Subject Path: {journey.currentPath?.subject || selectedSubject}
            </div>
            <h3 className="text-xl font-heading font-black tracking-tight">
              {journey.currentPath?.chapterName || `${selectedSubject} Pathway`}
            </h3>
            <p className="text-xs text-white/90 font-medium mt-1">
              Unlocked by Demonstrated Mastery (&ge;80%), not XP alone
            </p>
          </div>

          {/* Vertical Zigzag Path */}
          <div className="relative w-full max-w-xs flex flex-col items-center py-4">
            {/* Background connecting track */}
            <div className="absolute top-6 bottom-6 w-2 bg-[#E5E7EB] rounded-full" aria-hidden="true" />

            <div className="relative z-10 space-y-8 flex flex-col items-center w-full">
              {(journey.chapters || journey.progressionTopics)?.map((chapter: Chapter, idx: number) => {
                const offsetClass = zigzagOffsets[idx % zigzagOffsets.length];

                let nodeStyle = 'bg-[#F3F4F6] text-[#6B7280] border-[#D1D5DB]';
                let icon = <Lock className="w-5 h-5 text-stone-400" aria-hidden="true" />;
                let statusBadge = (
                  <span className="text-[10px] font-heading font-bold text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full inline-block mt-0.5">
                    Locked
                  </span>
                );

                const accuracyPct = Math.round((chapter.demonstratedAccuracy || 0) * 100);

                if (chapter.isMastered) {
                  nodeStyle = `${currentAccent.nodeMasteredBg} text-white ${currentAccent.nodeMasteredBorder} shadow-md ring-2 ${currentAccent.nodeMasteredRing}`;
                  icon = <Check className="w-6 h-6 stroke-[3] text-white" aria-hidden="true" />;
                  statusBadge = (
                    <span className={`text-[10px] font-heading font-black ${currentAccent.nodeMasteredBadge} border px-2 py-0.5 rounded-full inline-flex items-center gap-1 mt-0.5`}>
                      ✓ Mastered ({accuracyPct}%)
                    </span>
                  );
                } else if (chapter.isUnlocked) {
                  const isProficient = accuracyPct >= 60;
                  nodeStyle = `bg-white ${currentAccent.activeText} ${currentAccent.activeNodeBorder} ring-4 ${currentAccent.activeRing} shadow-lg animate-pulse`;
                  icon = <Unlock className={`w-6 h-6 ${currentAccent.iconText}`} aria-hidden="true" />;
                  statusBadge = (
                    <span className={`text-[10px] font-heading font-bold ${currentAccent.badgeText} ${currentAccent.badgeBg} border ${currentAccent.badgeBorder} px-2 py-0.5 rounded-full inline-block mt-0.5`}>
                      {isProficient ? `Proficient (${accuracyPct}%)` : `In Progress (${accuracyPct}%)`}
                    </span>
                  );
                }

                return (
                  <div
                    key={chapter.id}
                    className={`flex flex-col items-center transition-transform ${offsetClass}`}
                  >
                    {/* 64px round node button */}
                    <button
                      type="button"
                      onClick={() => openChapterModal(chapter)}
                      className={`w-16 h-16 rounded-full border-4 flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-xs ${nodeStyle}`}
                      title={`${chapter.chapterName || chapter.topicName} — Chapter ${chapter.chapterOrder}`}
                    >
                      {icon}
                    </button>

                    {/* Node details */}
                    <div
                      className="mt-2 text-center max-w-[170px] cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => openChapterModal(chapter)}
                    >
                      <span className="text-xs font-heading font-black text-[#1F2937] block leading-snug">
                        {chapter.chapterName || chapter.topicName}
                      </span>
                      {statusBadge}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: XP Progress, Today's Quests, Achievement & Weekly Consistency */}
        <div className="xl:col-span-6 space-y-6 w-full">
          {/* Level and XP Meter */}
          <div className="bg-stone-50 border-2 border-stone-200/90 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-[#4B5563] block">
                  {selectedSubject} XP
                </span>
                <span className="text-2xl font-heading font-black text-[#1F2937] tabular-nums">
                  {currentXp} XP
                </span>
              </div>
              <span className="text-xs font-heading font-bold text-[#4B5563] tabular-nums">
                Next level: {nextLevelXp} XP
              </span>
            </div>

            <div className="w-full bg-[#E5E7EB] h-3 rounded-full overflow-hidden mb-2.5">
              <div
                className={`${currentAccent.progressBarBg} h-full rounded-full transition-all duration-500`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[#4B5563] font-medium">
              <span>
                {journey.currentPath?.chapterName || `${selectedSubject} Pathway`} — Chapter {journey.currentPath?.currentChapter || 3} of {journey.currentPath?.totalChapters || 5}
              </span>
              <span className={`${currentAccent.activeText} font-heading font-bold`}>
                {journey.currentPath?.topicName || 'Core Concept'}
              </span>
            </div>
          </div>

          {/* Today's Quests */}
          <div className="bg-white border-2 border-stone-200/90 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-heading font-black uppercase tracking-wider text-[#1F2937] flex items-center gap-1.5">
                <Target className={`w-4 h-4 ${currentAccent.iconText}`} aria-hidden="true" />
                Today&apos;s Quests
              </h4>
              <span className="text-xs text-[#4B5563]">Short, achievable missions</span>
            </div>

            <div className="space-y-2">
              {journey.todayQuests?.map((quest: Quest) => (
                <div
                  key={quest.id}
                  className={`p-3.5 rounded-xl border-2 transition flex items-center justify-between gap-3 ${
                    quest.isCompleted
                      ? `${currentAccent.questDoneBg} ${currentAccent.questDoneBorder} ${currentAccent.questDoneText}`
                      : 'bg-white border-stone-200 text-[#1F2937]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-heading font-black text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 rounded-lg tabular-nums">
                      +{quest.xpReward} XP
                    </span>
                    <span className={`text-xs font-medium ${quest.isCompleted ? `${currentAccent.questDoneText} font-semibold` : 'text-[#1F2937]'}`}>
                      {quest.title}
                    </span>
                  </div>

                  {quest.isCompleted ? (
                    <CheckCircle2 className={`w-5 h-5 ${currentAccent.iconText} shrink-0`} aria-hidden="true" />
                  ) : (
                    <Circle className="w-5 h-5 text-stone-300 shrink-0" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recent Achievement & Weekly Consistency */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Recent Achievement */}
            <div className="bg-white border-2 border-stone-200/90 rounded-2xl p-4">
              <span className="text-xs font-heading font-black uppercase tracking-wider text-[#4B5563] block mb-2">
                Recent Achievement
              </span>
              {journey.recentAchievements && journey.recentAchievements.length > 0 ? (
                <div className="flex items-start gap-3">
                  <span className="text-3xl shrink-0">{journey.recentAchievements[0].icon || '🧠'}</span>
                  <div>
                    <h5 className="text-xs font-heading font-black text-[#1F2937]">
                      {journey.recentAchievements[0].title}
                    </h5>
                    <p className="text-xs text-[#4B5563] mt-0.5 leading-relaxed">
                      {journey.recentAchievements[0].description}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#4B5563]">
                  Complete quests to earn demonstrated capability badges.
                </div>
              )}
            </div>

            {/* Weekly Consistency */}
            <div className="bg-white border-2 border-stone-200/90 rounded-2xl p-4">
              <span className="text-xs font-heading font-black uppercase tracking-wider text-[#4B5563] block mb-2">
                Weekly Consistency
              </span>
              <div className="grid grid-cols-7 gap-1.5 mb-2">
                {weekDays.map((day, idx) => (
                  <div
                    key={idx}
                    className={`h-8 rounded-lg flex items-center justify-center text-xs font-heading font-black ${
                      day.active
                        ? 'bg-[#EA580C] text-white shadow-2xs'
                        : day.isToday
                        ? 'bg-white border-2 border-[#EA580C] text-[#EA580C]'
                        : 'bg-stone-100 text-stone-400 border border-stone-200'
                    }`}
                  >
                    {day.label}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#4B5563] font-medium leading-tight">
                {wc.studyDaysThisWeek ?? 0} study {wc.studyDaysThisWeek === 1 ? 'day' : 'days'} this week &middot; Rest days are allowed.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Chapter Mission Modal */}
      {selectedChapterModal && (() => {
        const revisionQuest = (journey.todayQuests as Quest[] | undefined)?.find(
          (q) => q.questType === 'quick_revision'
        );
        const isRevisionDoneToday = Boolean(revisionQuest?.isCompleted);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
            <div
              className={`bg-white rounded-3xl border-2 border-stone-200 shadow-2xl p-6 w-full space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col ${
                modalView === 'notes' ? 'max-w-2xl' : 'max-w-md'
              }`}
            >
              <div className="flex items-center justify-between shrink-0">
                {modalView === 'notes' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setModalView('details');
                      setRevisionFeedback(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-[#374151] hover:text-[#111827] px-2.5 py-1 rounded-xl bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Chapter</span>
                  </button>
                ) : (
                  <span className="text-xs font-heading font-black px-2.5 py-0.5 rounded-full bg-stone-100 text-[#4B5563] border border-stone-200">
                    Chapter {selectedChapterModal.chapterOrder} of {journey.chapters?.length || 5}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChapterModal(null);
                    setModalView('details');
                    setRevisionFeedback(null);
                  }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 text-sm font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {modalView === 'details' ? (
                <>
                  <div>
                    <h3 className="text-xl font-heading font-black text-[#1F2937]">
                      {selectedChapterModal.chapterName}
                    </h3>
                    <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                      {selectedChapterModal.description || 'Core curriculum unit covering fundamental theorems, derivations, and applications.'}
                    </p>
                  </div>

                  <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500 font-medium">Demonstrated Accuracy:</span>
                      <span className="font-heading font-black text-[#1F2937]">
                        {Math.round((selectedChapterModal.demonstratedAccuracy || 0) * 100)}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500 font-medium">Mastery Threshold:</span>
                      <span className={`font-heading font-extrabold ${currentAccent.activeText}`}>
                        &ge; 80% quiz accuracy
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500 font-medium">Status:</span>
                      <span className="font-heading font-bold">
                        {selectedChapterModal.isMastered
                          ? '✓ Mastered'
                          : selectedChapterModal.isUnlocked
                          ? 'Unlocked & In Progress'
                          : '🔒 Locked (Complete previous chapter)'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2.5">
                    {selectedChapterModal.isUnlocked || selectedChapterModal.isMastered ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const chap = selectedChapterModal;
                            setSelectedChapterModal(null);
                            onStartSession?.(selectedSubject, chap);
                          }}
                          className={`w-full py-3 px-5 rounded-2xl font-heading font-black text-xs sm:text-sm text-white ${currentAccent.buttonBg} ${currentAccent.buttonHover} border-b-4 ${currentAccent.buttonBorder} shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5`}
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Start Guided Study Session &rarr;</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleOpenQuickNotesOverview}
                          className="w-full py-2.5 px-4 rounded-2xl font-heading font-bold text-xs sm:text-sm text-[#78350F] bg-[#FEF3C7]/85 hover:bg-[#FEF3C7] border-2 border-[#FDE68A] transition-all flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-[#B45309]" />
                            <span>Quick Notes Revision ({selectedSubject})</span>
                          </span>
                          {isRevisionDoneToday ? (
                            <span className="text-[11px] font-heading font-black text-[#166534] bg-[#DCFCE7] border border-[#86EFAC] px-2 py-0.5 rounded-full">
                              ✓ Revised Today
                            </span>
                          ) : (
                            <span className="text-[11px] font-heading font-black text-[#92400E] bg-white border border-[#FCD34D] px-2 py-0.5 rounded-full">
                              +15 XP Quest
                            </span>
                          )}
                        </button>
                      </>
                    ) : (
                      <div className="text-center p-3 rounded-xl bg-stone-100 text-stone-500 text-xs font-medium">
                        🔒 Locked: Demonstrate &ge;80% mastery on Chapter {selectedChapterModal.chapterOrder - 1} to unlock this mission.
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div>
                      <h3 className="text-lg font-heading font-black text-[#111827]">
                        {selectedSubject} Notes Overview
                      </h3>
                      <p className="text-xs text-[#4B5563] font-medium">
                        All notes saved in {selectedSubject} so far (latest first)
                      </p>
                    </div>
                    <span className="text-xs font-heading font-bold text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-1 rounded-full tabular-nums">
                      {subjectNotes.length} {subjectNotes.length === 1 ? 'Session' : 'Sessions'}
                    </span>
                  </div>

                  {/* Scrollable Notes Area */}
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1 min-h-0">
                    {notesLoading ? (
                      <div className="p-10 text-center text-xs text-[#4B5563] animate-pulse">
                        Loading your study notes...
                      </div>
                    ) : subjectNotes.length === 0 ? (
                      <div className="p-10 text-center text-[#6B7280] space-y-3 border-2 border-stone-200 rounded-2xl bg-stone-50/40">
                        <BookOpen className="w-10 h-10 text-stone-300 mx-auto" />
                        <div className="space-y-1">
                          <p className="text-sm font-heading font-bold text-[#1F2937]">No notes found</p>
                          <p className="text-xs text-stone-500 max-w-sm mx-auto">
                            Complete a guided study session on the Study tab to build your permanent revision notes.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleOpenQuickNotesOverview}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-heading font-bold text-white bg-[#15803D] hover:bg-[#166534] shadow-xs cursor-pointer transition-all"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${notesLoading ? 'animate-spin' : ''}`} />
                          <span>Refresh My Notes</span>
                        </button>
                      </div>
                    ) : (
                      subjectNotes.map((entry) => {
                        const pointers = Array.isArray(entry.keyPointers)
                          ? entry.keyPointers.filter((p) => p && p.trim())
                          : [];
                        const userNotes = extractUserWrittenNotes(entry.sessionNotes, pointers);
                        return (
                          <div key={entry.id} className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <h4 className="font-heading font-black text-[#111827] truncate">
                                {entry.sessionTitle}
                              </h4>
                              <span className="text-[11px] text-[#4B5563] flex items-center gap-1 shrink-0 tabular-nums">
                                <Clock className="w-3 h-3" />
                                {new Date(entry.createdAt).toLocaleDateString([], {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>

                            <div className="bg-[#FEF3C7]/75 border-2 border-[#FDE68A] rounded-2xl p-4 space-y-3.5 text-[#111827]">
                              {pointers.length > 0 && (
                                <section className="space-y-1.5">
                                  <div className="flex items-center gap-1.5 text-[11px] font-heading font-black uppercase tracking-wider text-[#92400E]">
                                    <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                                    <span>AI-Generated Summary Points</span>
                                  </div>
                                  <ul className="space-y-1.5 pl-0.5">
                                    {pointers.map((p, pIdx) => (
                                      <li key={pIdx} className="flex items-start gap-2 text-xs leading-relaxed text-[#1F2937]">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] shrink-0 mt-1.5" />
                                        <div className="min-w-0 flex-1">
                                          <MarkdownMath content={p} variant="mentor" />
                                        </div>
                                      </li>
                                    ))}
                                  </ul>
                                </section>
                              )}

                              {userNotes && (
                                <section
                                  className={`space-y-1.5 ${
                                    pointers.length > 0 ? 'pt-3 border-t border-[#D97706]/30' : ''
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5 text-[11px] font-heading font-black uppercase tracking-wider text-[#78350F]">
                                    <PenLine className="w-3.5 h-3.5 text-[#92400E]" />
                                    <span>Your Written Notes</span>
                                  </div>
                                  <div className="pl-2.5 border-l-2 border-[#D97706]/50 text-xs leading-relaxed text-[#111827] font-medium">
                                    <MarkdownMath content={userNotes} variant="mentor" />
                                  </div>
                                </section>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {revisionFeedback && (
                    <div className="p-3 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] text-xs font-heading font-bold shrink-0">
                      {revisionFeedback}
                    </div>
                  )}

                  {/* Bottom Revision Quest Footer */}
                  <div className="pt-2 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
                    {subjectNotes.length > 0 ? (
                      isRevisionDoneToday ? (
                        <div className="inline-flex items-center gap-1.5 text-xs font-heading font-black text-[#166534] bg-[#DCFCE7] border border-[#86EFAC] px-3.5 py-2 rounded-xl">
                          <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                          <span>Quick Revision Quest Completed (+15 XP)</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleCompleteQuickRevision}
                          disabled={completingRevision}
                          className="px-4 py-2.5 rounded-xl font-heading font-black text-xs text-white bg-[#15803D] hover:bg-[#166534] border-b-2 border-[#14532D] disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{completingRevision ? 'Recording...' : 'Mark Quick Revision Complete (+15 XP)'}</span>
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-[#4B5563] font-medium">
                        Save notes in {selectedSubject} first to unlock the +15 XP revision quest.
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const chap = selectedChapterModal;
                        setSelectedChapterModal(null);
                        setModalView('details');
                        onStartSession?.(selectedSubject, chap);
                      }}
                      className="px-4 py-2 rounded-xl font-heading font-bold text-xs text-[#1F2937] bg-stone-100 hover:bg-stone-200 border border-stone-200 transition-colors cursor-pointer"
                    >
                      Start Guided Session &rarr;
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
