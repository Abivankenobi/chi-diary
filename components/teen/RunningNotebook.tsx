'use client';

import React, { useState, useEffect } from 'react';
import {
  BookOpen, Plus, Save, Sparkles, MessageSquare, Clock, Star,
  CheckCircle2, ArrowRight, ListChecks, ChevronDown, ChevronUp
} from 'lucide-react';
import Button from '@/components/ui/Button';

interface Subject {
  id: string;
  subjectNumber: number;
  name: string;
  targetGoal: string;
  color: string;
}

interface NotebookEntry {
  id: string;
  userId: string;
  subjectId: string;
  subjectNumber: number;
  subjectName: string;
  sessionTitle: string;
  keyPointers: string[];
  sessionNotes: string;
  durationMinutes: number;
  duringStudyHours: number;
  starsEarned: number;
  createdAt: string;
  updatedAt: string;
}

interface RevisionData {
  id: string;
  subjectNumber: number;
  subjectName: string;
  sessionTitle: string;
  keyPointers: string[];
  sessionNotes: string;
  createdAt: string;
}

interface Props {
  onDiscussWithCompanion: (contextText: string) => void;
}

// Map subject color to token pairs
const SUBJECT_ACCENTS: Record<string, { border: string; bg: string; text: string; fill: string }> = {
  emerald: { border: 'border-[#15803D]', bg: 'bg-[#DCFCE7]', text: 'text-[#166534]', fill: 'bg-[#15803D]' },
  blue: { border: 'border-[#2563EB]', bg: 'bg-[#DBEAFE]', text: 'text-[#1E40AF]', fill: 'bg-[#2563EB]' },
  amber: { border: 'border-[#D97706]', bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]', fill: 'bg-[#D97706]' },
  purple: { border: 'border-[#7C3AED]', bg: 'bg-[#EDE9FE]', text: 'text-[#5B21B6]', fill: 'bg-[#7C3AED]' },
  rose: { border: 'border-[#E11D48]', bg: 'bg-[#FFE4E6]', text: 'text-[#9F1239]', fill: 'bg-[#E11D48]' },
  cyan: { border: 'border-[#0891B2]', bg: 'bg-[#CFFAFE]', text: 'text-[#155E75]', fill: 'bg-[#0891B2]' },
};

export default function RunningNotebook({ onDiscussWithCompanion }: Props) {
  // Subjects
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);

  // Running Notebook Entries
  const [entries, setEntries] = useState<NotebookEntry[]>([]);
  const [filterSubjectNumber, setFilterSubjectNumber] = useState<number | 'all'>('all');

  // Quick Revision Pointers for next session
  const [revision, setRevision] = useState<RevisionData | null>(null);
  const [isRevisionCollapsed, setIsRevisionCollapsed] = useState(false);

  // New Session Editor State
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');
  const [keyPointers, setKeyPointers] = useState<string[]>([]);
  const [pointerInput, setPointerInput] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [isSaving, setIsSaving] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Load Subjects and All Running Entries on Mount
  useEffect(() => {
    loadSubjects();
    loadAllEntries();
  }, []);

  const loadSubjects = async () => {
    try {
      const res = await fetch('/api/subjects');
      const data = await res.json();
      if (data.subjects && data.subjects.length > 0) {
        setSubjects(data.subjects);
        setSelectedSubject(data.subjects[0]);
        loadRevisionForSubject(data.subjects[0].subjectNumber);
      }
    } catch (err) {
      console.error('Failed to load subjects:', err);
    }
  };

  const loadAllEntries = async () => {
    try {
      const res = await fetch('/api/notebook');
      const data = await res.json();
      if (data.entries) {
        setEntries(data.entries);
      }
    } catch (err) {
      console.error('Failed to load notebook entries:', err);
    }
  };

  const loadRevisionForSubject = async (subjNum: number) => {
    try {
      const res = await fetch(`/api/notebook/revision?subjectNumber=${subjNum}`);
      const data = await res.json();
      if (data.success && data.revision) {
        setRevision(data.revision);
        setIsRevisionCollapsed(false);
      } else {
        setRevision(null);
      }
    } catch (err) {
      console.error('Failed to load revision pointers:', err);
    }
  };

  const handleSelectSubject = (subj: Subject) => {
    setSelectedSubject(subj);
    loadRevisionForSubject(subj.subjectNumber);
    setSessionTitle(`${subj.name} Study Session - ${new Date().toLocaleDateString([], { month: 'short', day: 'numeric' })}`);
  };

  // Add pointer chip
  const handleAddPointer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = pointerInput.trim();
    if (!clean) return;
    if (!keyPointers.includes(clean)) {
      setKeyPointers([...keyPointers, clean]);
    }
    setPointerInput('');
  };

  const handleRemovePointer = (index: number) => {
    setKeyPointers(keyPointers.filter((_, i) => i !== index));
  };

  // AI Extract Key Pointers
  const handleExtractPointers = async () => {
    if (!sessionNotes.trim()) {
      alert('Please write some study notes first so key pointers can be extracted!');
      return;
    }
    setIsExtracting(true);
    try {
      const res = await fetch('/api/notebook/extract-pointers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: sessionNotes,
          subjectName: selectedSubject?.name,
        }),
      });
      const data = await res.json();
      if (data.pointers && data.pointers.length > 0) {
        const combined = Array.from(new Set([...keyPointers, ...data.pointers]));
        setKeyPointers(combined);
        setStatusMsg(`Extracted ${data.pointers.length} revision pointers!`);
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch (err) {
      console.error('Failed to extract pointers:', err);
    } finally {
      setIsExtracting(false);
    }
  };

  // Save Session
  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject) return;
    if (!sessionTitle.trim()) {
      alert('Please enter a session title');
      return;
    }

    setIsSaving(true);
    setStatusMsg('Saving to Running Notebook...');

    try {
      const res = await fetch('/api/notebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: selectedSubject.id,
          subjectNumber: selectedSubject.subjectNumber,
          subjectName: selectedSubject.name,
          sessionTitle,
          keyPointers,
          sessionNotes,
          durationMinutes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStatusMsg(
          data.reward?.duringStudyHours
            ? `Saved! +${data.reward.starsEarned} ⭐ (2x Study Hours Bonus!) Streak: ${data.reward.currentStreak}d 🔥`
            : `Saved! +${data.reward?.starsEarned || 2} ⭐ earned!`
        );

        if (data.reward) {
          window.dispatchEvent(new CustomEvent('study-reward-earned', { detail: data.reward }));
        }

        setSessionTitle('');
        setSessionNotes('');
        setKeyPointers([]);

        loadAllEntries();
        loadRevisionForSubject(selectedSubject.subjectNumber);

        setTimeout(() => setStatusMsg(null), 4000);
      }
    } catch (err) {
      setStatusMsg('Failed to save study session');
    } finally {
      setIsSaving(false);
    }
  };

  // Discuss revision pointers with companion
  const handleDiscussRevision = () => {
    if (!revision) return;
    const prompt = `We are starting a new study session on ${revision.subjectName}. Here are the main pointers from our last session ("${revision.sessionTitle}"):
${revision.keyPointers.map((p, i) => `${i + 1}. ${p}`).join('\n')}

Can you ask me 1 or 2 quick revision check-in questions to test my recall before we begin?`;

    onDiscussWithCompanion(prompt);
  };

  const filteredEntries = filterSubjectNumber === 'all'
    ? entries
    : entries.filter(e => e.subjectNumber === filterSubjectNumber);

  return (
    <div className="space-y-6">
      {/* Subject Selector (Sticky horizontally scrollable chip row under top bar) */}
      <div className="bg-white rounded-2xl border-2 border-stone-200 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#DCFCE7] text-[#166534] flex items-center justify-center font-bold text-xs">
              <BookOpen className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            </span>
            <span className="font-heading font-black text-sm text-[#1F2937]">Select Study Subject (1 – 6)</span>
          </div>
          <span className="text-xs font-semibold text-[#4B5563]">
            Parent-mandated curriculum
          </span>
        </div>

        {/* 6 Subject Chips Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 select-none">
          {subjects.map((subj) => {
            const isSelected = selectedSubject?.subjectNumber === subj.subjectNumber;
            const accent = SUBJECT_ACCENTS[subj.color] || SUBJECT_ACCENTS.blue;

            return (
              <button
                key={subj.id || subj.subjectNumber}
                type="button"
                onClick={() => handleSelectSubject(subj)}
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-left border-2 transition-all shrink-0 min-h-[44px] ${
                  isSelected
                    ? `${accent.bg} ${accent.border} ${accent.text} ring-2 ring-stone-300 shadow-xs font-black`
                    : 'bg-white border-stone-200 text-[#4B5563] hover:border-stone-300 hover:bg-stone-50 font-bold'
                }`}
              >
                <span className={`w-3 h-3 rounded-full ${accent.fill}`} aria-hidden="true" />
                <div className="leading-tight">
                  <div className="text-[10px] uppercase font-heading font-extrabold opacity-75">
                    Subj {subj.subjectNumber}
                  </div>
                  <div className="text-xs font-heading font-black truncate max-w-[120px]">
                    {subj.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {selectedSubject && (
          <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs text-[#4B5563]">
            <div>
              <strong className="font-heading font-black text-[#1F2937]">{selectedSubject.name} Focus:</strong>{' '}
              {selectedSubject.targetGoal}
            </div>
          </div>
        )}
      </div>

      {/* Two Column Grid on lg and up: Left = Running Notebook List, Right = Form + Revision */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Running Notebook Archive (lg:col-span-5) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border-2 border-stone-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b-2 border-stone-100 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-black text-[#1F2937] text-base flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  Running Notebook
                </h3>
                <span className="text-xs font-heading font-bold text-[#4B5563] tabular-nums">
                  {entries.length} Sessions
                </span>
              </div>
              <p className="text-xs text-[#4B5563]">
                Permanent memory of study sessions across all 6 subjects, stored for revision.
              </p>

              {/* Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setFilterSubjectNumber('all')}
                  className={`text-xs font-heading font-bold px-3 py-1 rounded-full transition-all ${
                    filterSubjectNumber === 'all'
                      ? 'bg-[#1F2937] text-white shadow-xs'
                      : 'bg-stone-100 text-[#4B5563] hover:bg-stone-200'
                  }`}
                >
                  All ({entries.length})
                </button>
                {subjects.map(s => (
                  <button
                    key={s.subjectNumber}
                    type="button"
                    onClick={() => setFilterSubjectNumber(s.subjectNumber)}
                    className={`text-xs font-heading font-bold px-2.5 py-1 rounded-full transition-all ${
                      filterSubjectNumber === s.subjectNumber
                        ? 'bg-[#15803D] text-white shadow-xs'
                        : 'bg-stone-100 text-[#4B5563] hover:bg-stone-200'
                    }`}
                  >
                    Subj {s.subjectNumber}
                  </button>
                ))}
              </div>
            </div>

            {/* Entries List */}
            <div className="divide-y-2 divide-stone-100 max-h-[620px] overflow-y-auto">
              {filteredEntries.length === 0 ? (
                <div className="p-10 text-center text-[#6B7280] text-xs space-y-2">
                  <BookOpen className="w-8 h-8 text-stone-300 mx-auto" aria-hidden="true" />
                  <p className="font-medium">No sessions found for this filter. Log your first study session to start building your running notebook!</p>
                </div>
              ) : (
                filteredEntries.map(entry => {
                  const subjMeta = subjects.find(s => s.subjectNumber === entry.subjectNumber);
                  const accent = SUBJECT_ACCENTS[subjMeta?.color || 'blue'] || SUBJECT_ACCENTS.blue;

                  return (
                    <div key={entry.id} className="p-4 hover:bg-stone-50/80 transition-colors space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <span className={`inline-flex items-center gap-1 text-[11px] font-heading font-black px-2 py-0.5 rounded-lg border ${accent.bg} ${accent.border} ${accent.text}`}>
                            Subj {entry.subjectNumber}: {entry.subjectName}
                          </span>
                          <h4 className="font-heading font-black text-[#1F2937] text-sm leading-snug">
                            {entry.sessionTitle}
                          </h4>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-heading font-black text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] px-2 py-0.5 rounded-md text-xs tabular-nums">
                            +{entry.starsEarned} ⭐
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-[#4B5563]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" /> {entry.durationMinutes}m
                        </span>
                        <span>&middot;</span>
                        <span className="tabular-nums">
                          {new Date(entry.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                        {entry.duringStudyHours === 1 && (
                          <span className="text-[10px] text-[#166534] bg-[#DCFCE7] border border-[#86EFAC] px-1.5 py-0.5 rounded-md font-bold">
                            ⚡ 2x Study Hours
                          </span>
                        )}
                      </div>

                      {/* Main Pointers */}
                      {entry.keyPointers && entry.keyPointers.length > 0 && (
                        <div className="bg-[#FEF3C7]/60 border border-[#FDE68A] rounded-xl p-2.5 text-xs space-y-1">
                          <span className="text-[10px] font-heading font-black uppercase tracking-wider text-[#92400E] block">
                            Key Pointers:
                          </span>
                          {entry.keyPointers.map((p, pIdx) => (
                            <div key={pIdx} className="flex items-start gap-1.5 text-[#1F2937]">
                              <span className="text-[#D97706] font-bold">&bull;</span>
                              <span>{p}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Discuss in Chat Button */}
                      <div className="pt-1 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const context = `From my study notebook on ${entry.subjectName} ("${entry.sessionTitle}"):
Key Pointers:
${entry.keyPointers.map((p, i) => `${i + 1}. ${p}`).join('\n')}

Notes:
${entry.sessionNotes}`;
                            onDiscussWithCompanion(context);
                          }}
                          className="text-xs font-heading font-bold text-[#166534] hover:text-[#15803D] flex items-center gap-1.5 hover:underline"
                        >
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          Discuss this session with AI Companion
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Quick Revision Drawer + Form (lg:col-span-7) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Quick Revision Drawer for Next Session */}
          {selectedSubject && (
            <div className="bg-[#EDE9FE] border-2 border-[#C4B5FD] text-[#5B21B6] rounded-2xl p-5 shadow-xs transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center font-bold shadow-xs">
                    ⚡
                  </span>
                  <div>
                    <h3 className="font-heading font-black text-sm text-[#5B21B6] flex items-center gap-2">
                      Quick Revision: Last Session Pointers
                      <span className="text-[10px] bg-white text-[#5B21B6] border border-[#C4B5FD] px-2 py-0.5 rounded-full font-bold">
                        Subject {selectedSubject.subjectNumber}
                      </span>
                    </h3>
                    <p className="text-xs text-[#5B21B6]/80 font-medium">
                      Review these main pointers from your previous session before starting your next focus block.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsRevisionCollapsed(!isRevisionCollapsed)}
                  className="p-1.5 rounded-xl bg-white/80 hover:bg-white text-[#5B21B6] border border-[#C4B5FD] transition-colors"
                  aria-label={isRevisionCollapsed ? 'Show pointers' : 'Minimize revision drawer'}
                >
                  {isRevisionCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>
              </div>

              {!isRevisionCollapsed && (
                revision ? (
                  <div className="space-y-3 mt-4 pt-3 border-t border-[#C4B5FD] animate-in fade-in duration-200">
                    <div className="flex items-center justify-between text-xs text-[#5B21B6] font-semibold">
                      <span>Session: &quot;{revision.sessionTitle}&quot;</span>
                      <span className="tabular-nums">{new Date(revision.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                    </div>

                    <div className="space-y-1.5 bg-white/90 p-3.5 rounded-xl border border-[#C4B5FD]">
                      <div className="text-[11px] font-heading font-black uppercase tracking-wider text-[#7C3AED] flex items-center gap-1.5 mb-1.5">
                        <ListChecks className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" />
                        Key Takeaway Pointers to Recall:
                      </div>
                      {revision.keyPointers.map((ptr, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-[#1F2937] leading-relaxed">
                          <span className="text-[#7C3AED] font-bold">&bull;</span>
                          <span>{ptr}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <p className="text-xs text-[#5B21B6]/80">
                        Take 60 seconds to review these before logging your next session.
                      </p>

                      <Button
                        variant="ai"
                        size="sm"
                        onClick={handleDiscussRevision}
                      >
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        Quiz Me on These Pointers in Companion Chat
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white/70 rounded-xl p-3.5 text-xs text-[#5B21B6] mt-3 border border-[#C4B5FD]">
                    No previous study session on record for {selectedSubject.name} yet. Complete your first session below and its main pointers will appear here for your next session!
                  </div>
                )
              )}
            </div>
          )}

          {/* New Study Session Form */}
          <form onSubmit={handleSaveSession} className="bg-white rounded-2xl border-2 border-stone-200 p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-stone-100">
              <div>
                <h3 className="font-heading font-black text-[#1F2937] text-base flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  Log Current Study Session Notes
                </h3>
                <p className="text-xs text-[#4B5563] mt-0.5">
                  Jot notes and add the main pointers. They will be saved into the running notebook for future quick revision.
                </p>
              </div>

              {/* Duration Select */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-heading font-bold text-[#4B5563] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Duration:
                </span>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(parseInt(e.target.value))}
                  className="min-h-[36px] bg-stone-50 border-2 border-stone-300 rounded-xl px-2.5 py-1 text-xs font-heading font-bold text-[#1F2937] focus:outline-none focus:border-[#2563EB]"
                >
                  <option value={15}>15 Minutes</option>
                  <option value={25}>25 Minutes (Focus Block)</option>
                  <option value={45}>45 Minutes (Full Session)</option>
                  <option value={60}>60 Minutes (Deep Dive)</option>
                </select>
              </div>
            </div>

            {/* Session Title Input */}
            <div>
              <label className="text-xs font-heading font-bold text-[#4B5563] block mb-1.5">
                Session Topic / Lesson Title
              </label>
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder={`e.g. ${selectedSubject?.name || 'Study'}: Chapter 4 Concept Review`}
                className="w-full min-h-[44px] bg-stone-50 border-2 border-stone-300 rounded-xl px-3.5 py-2 text-sm font-heading font-bold text-[#1F2937] placeholder:text-stone-400 focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100"
                required
              />
            </div>

            {/* Detailed Notes Textarea (min-h 200px) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-heading font-bold text-[#4B5563]">
                  Session Study Notes &amp; Practice Reflection
                </label>
                <Button
                  variant="ai"
                  size="sm"
                  type="button"
                  onClick={handleExtractPointers}
                  disabled={isExtracting || !sessionNotes.trim()}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#7C3AED]" aria-hidden="true" />
                  {isExtracting ? 'Analyzing Notes...' : 'AI Auto-Extract Key Pointers'}
                </Button>
              </div>
              <textarea
                rows={7}
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="Type your notes here... (e.g. worked on problems 1 to 5, key formulas used, points where you needed a hint, definitions to remember)"
                className="w-full min-h-[200px] text-sm text-[#1F2937] bg-stone-50 border-2 border-stone-300 rounded-xl p-3.5 leading-relaxed focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100 resize-y"
              />
            </div>

            {/* Key Revision Pointers Area */}
            <div className="bg-[#FEF3C7]/60 border-2 border-[#FDE68A] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-heading font-black text-[#92400E] flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-[#D97706] fill-[#FBBF24]" aria-hidden="true" />
                  Main Pointers of this Session (Saved for Next Session Revision)
                </label>
                <span className="text-xs font-heading font-extrabold text-[#92400E] tabular-nums">
                  {keyPointers.length} Added
                </span>
              </div>

              {/* Chips List with Remove Buttons */}
              {keyPointers.length > 0 && (
                <div className="space-y-1.5">
                  {keyPointers.map((ptr, idx) => (
                    <div
                      key={idx}
                      className="bg-white border-2 border-[#FDE68A] p-2.5 rounded-xl flex items-center justify-between gap-2 text-xs text-[#1F2937]"
                    >
                      <div className="flex items-start gap-2">
                        <span className="font-bold text-[#D97706]">&bull;</span>
                        <span className="font-medium">{ptr}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePointer(idx)}
                        className="w-6 h-6 flex items-center justify-center text-stone-400 hover:text-rose-600 rounded font-bold"
                        title="Remove pointer"
                        aria-label={`Remove pointer: ${ptr}`}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Pointer Input & Add Button */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={pointerInput}
                  onChange={(e) => setPointerInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPointer();
                    }
                  }}
                  placeholder="Type a key pointer (e.g. 'F = ma', 'PMAT stages') and click Add..."
                  className="flex-1 min-h-[40px] text-xs bg-white border-2 border-stone-300 rounded-xl px-3 py-2 text-[#1F2937] placeholder:text-stone-400 focus:outline-none focus:border-[#2563EB]"
                />
                <Button
                  variant="reward"
                  size="sm"
                  type="button"
                  onClick={() => handleAddPointer()}
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add Pointer
                </Button>
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                {statusMsg && (
                  <span className="text-xs font-heading font-black text-[#15803D] flex items-center gap-1.5 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                    {statusMsg}
                  </span>
                )}
              </div>

              <Button
                variant="primary"
                size="md"
                type="submit"
                disabled={isSaving}
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                {isSaving ? 'Saving to Database...' : 'Save Session to Running Notebook (+⭐ Rewards)'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
