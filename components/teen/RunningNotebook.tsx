'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen, Plus, Save, Sparkles, MessageSquare, Clock, Star, Zap,
  CheckCircle2, ArrowRight, RotateCcw, Trash2, ListChecks, HelpCircle
} from 'lucide-react';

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
        // Merge extracted pointers avoiding duplicates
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

        // Reset editor form
        setSessionTitle('');
        setSessionNotes('');
        setKeyPointers([]);

        // Refresh all notebook entries and revision pointers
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
      {/* Subject Selector (Parent Configured Subjects 1 - 6) */}
      <div className="bg-white rounded-3xl border border-stone-200/90 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
              <BookOpen className="w-4 h-4 text-emerald-700" />
            </span>
            <span className="font-extrabold text-sm text-stone-900">Select Study Subject (1 – 6)</span>
          </div>
          <span className="text-[11px] text-stone-500 font-semibold">
            Parent-mandated curriculum
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {subjects.map((subj) => {
            const isSelected = selectedSubject?.subjectNumber === subj.subjectNumber;
            return (
              <button
                key={subj.id || subj.subjectNumber}
                type="button"
                onClick={() => handleSelectSubject(subj)}
                className={`p-2.5 rounded-2xl text-left border transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20 scale-[1.02]'
                    : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200/80'
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                  Subject {subj.subjectNumber}
                </div>
                <div className="font-extrabold text-xs truncate mt-0.5">
                  {subj.name}
                </div>
              </button>
            );
          })}
        </div>

        {selectedSubject && (
          <div className="mt-3.5 pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
            <div className="text-stone-600">
              <span className="font-bold text-stone-900">{selectedSubject.name} Focus:</span>{' '}
              {selectedSubject.targetGoal}
            </div>
          </div>
        )}
      </div>

      {/* Quick Revision Drawer for Next Session */}
      {selectedSubject && (
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-md border border-indigo-800/40">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center font-bold shadow-xs">
                ⚡
              </span>
              <div>
                <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                  Quick Revision: Last Session Pointers
                  <span className="text-[10px] bg-indigo-800/80 px-2 py-0.5 rounded-full border border-indigo-700 text-indigo-200">
                    Subject {selectedSubject.subjectNumber}
                  </span>
                </h3>
                <p className="text-[11px] text-indigo-200">
                  Review these main pointers from your previous session before starting your next focus block.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRevisionCollapsed(!isRevisionCollapsed)}
                className="text-xs bg-white/10 hover:bg-white/20 text-indigo-100 px-3 py-1.5 rounded-xl border border-white/10 transition-colors"
              >
                {isRevisionCollapsed ? 'Show Pointers' : 'Minimize'}
              </button>
            </div>
          </div>

          {!isRevisionCollapsed && (
            revision ? (
              <div className="space-y-3 mt-4 pt-3 border-t border-indigo-800/60 animate-in fade-in duration-200">
                <div className="flex items-center justify-between text-xs text-indigo-300">
                  <span className="font-semibold">Session: &quot;{revision.sessionTitle}&quot;</span>
                  <span>{new Date(revision.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                </div>

                {/* Revision Pointers List */}
                <div className="space-y-1.5 bg-black/20 p-3.5 rounded-2xl border border-white/10">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-2">
                    <ListChecks className="w-3.5 h-3.5" />
                    Key Takeaway Pointers to Recall:
                  </div>
                  {revision.keyPointers.map((ptr, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-indigo-100 leading-relaxed">
                      <span className="text-amber-400 font-bold">•</span>
                      <span>{ptr}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <p className="text-[11px] text-indigo-300">
                    Take 60 seconds to review these before logging your next session.
                  </p>

                  <button
                    type="button"
                    onClick={handleDiscussRevision}
                    className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Quiz Me on These Pointers in Companion Chat
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-black/20 rounded-2xl p-4 text-xs text-indigo-200 mt-3 border border-white/5">
                No previous study session on record for {selectedSubject.name} yet. Complete your first session below and its main pointers will appear here for your next session!
              </div>
            )
          )}
        </div>
      )}

      {/* New Study Session Logger & Note-Taker */}
      <form onSubmit={handleSaveSession} className="bg-white rounded-3xl border border-stone-200/90 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div>
            <h3 className="font-bold text-stone-900 text-base flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Log Current Study Session Notes
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Jot notes and add the main pointers. They will be saved into the running notebook for future quick revision.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-stone-600 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-stone-400" />
              Duration:
            </span>
            <select
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(parseInt(e.target.value))}
              className="text-xs bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1.5 font-bold"
            >
              <option value={15}>15 Minutes</option>
              <option value={25}>25 Minutes (Focus Block)</option>
              <option value={45}>45 Minutes (Full Session)</option>
              <option value={60}>60 Minutes (Deep Dive)</option>
            </select>
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="text-xs font-bold text-stone-700 block mb-1">
            Session Topic / Lesson Title
          </label>
          <input
            type="text"
            value={sessionTitle}
            onChange={(e) => setSessionTitle(e.target.value)}
            placeholder={`e.g. ${selectedSubject?.name || 'Study'}: Chapter 4 Concept Review`}
            className="w-full text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 focus:ring-1 focus:ring-emerald-500"
            required
          />
        </div>

        {/* Detailed Session Notes */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-stone-700">
              Session Study Notes & Practice Problem Reflection
            </label>
            <button
              type="button"
              onClick={handleExtractPointers}
              disabled={isExtracting || !sessionNotes.trim()}
              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1 disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3 text-emerald-600" />
              {isExtracting ? 'Analyzing Notes...' : 'AI Auto-Extract Key Pointers'}
            </button>
          </div>
          <textarea
            rows={5}
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            placeholder="Type your notes here... (e.g., worked on problems 1 to 5, key formulas used, points where you needed a hint, definitions to remember)"
            className="w-full text-xs text-stone-800 bg-stone-50 border border-stone-200 rounded-xl p-3 leading-relaxed focus:ring-1 focus:ring-emerald-500 resize-y"
          />
        </div>

        {/* Key Revision Pointers Builder */}
        <div className="bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              Main Pointers of this Session (Saved for Next Session Revision)
            </label>
            <span className="text-[10px] font-semibold text-amber-700">
              {keyPointers.length} Pointers Added
            </span>
          </div>

          {/* Chips list */}
          {keyPointers.length > 0 && (
            <div className="space-y-1.5">
              {keyPointers.map((ptr, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-amber-200 p-2 rounded-xl flex items-center justify-between gap-2 text-xs text-stone-800 shadow-2xs"
                >
                  <div className="flex items-start gap-2">
                    <span className="font-bold text-amber-600">•</span>
                    <span>{ptr}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemovePointer(idx)}
                    className="text-stone-400 hover:text-rose-500 font-bold px-1.5"
                    title="Remove pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Pointer input */}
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
              placeholder="Type a key pointer (e.g. 'F = ma', 'Mitosis stages: PMAT') and click Add..."
              className="flex-1 text-xs bg-white border border-stone-200 rounded-xl px-3 py-2 font-medium"
            />
            <button
              type="button"
              onClick={() => handleAddPointer()}
              className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white px-3 py-2 rounded-xl flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Pointer
            </button>
          </div>
        </div>

        {/* Action bar */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            {statusMsg && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                {statusMsg}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving to Database...' : 'Save Session to Running Notebook (+⭐ Rewards)'}
          </button>
        </div>
      </form>

      {/* Running Notebook Archive (Stored Notes From All Sessions in Database) */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50/50">
          <div>
            <h3 className="font-bold text-stone-900 text-base flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Running Notebook: Notes From All Sessions
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Permanent memory of all study sessions across all 6 subjects, stored in the database for revision.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterSubjectNumber('all')}
              className={`text-[11px] font-bold px-3 py-1 rounded-xl transition-all ${
                filterSubjectNumber === 'all'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              All ({entries.length})
            </button>
            {subjects.map(s => (
              <button
                key={s.subjectNumber}
                type="button"
                onClick={() => setFilterSubjectNumber(s.subjectNumber)}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-xl transition-all ${
                  filterSubjectNumber === s.subjectNumber
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Subj {s.subjectNumber}
              </button>
            ))}
          </div>
        </div>

        {/* Entries list */}
        <div className="divide-y divide-stone-100">
          {filteredEntries.length === 0 ? (
            <div className="p-12 text-center text-stone-400 text-xs">
              No sessions found for this subject filter. Log your first study session above!
            </div>
          ) : (
            filteredEntries.map(entry => (
              <div key={entry.id} className="p-5 hover:bg-stone-50/60 transition-colors space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Subject {entry.subjectNumber}: {entry.subjectName}
                    </span>
                    <h4 className="font-extrabold text-stone-900 text-sm">
                      {entry.sessionTitle}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-stone-400">
                    <span className="font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      +{entry.starsEarned} ⭐
                    </span>
                    {entry.duringStudyHours === 1 && (
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-bold border border-emerald-200">
                        ⚡ 2x Study Hours
                      </span>
                    )}
                    <span>{new Date(entry.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                {/* Key Pointers Box */}
                {entry.keyPointers && entry.keyPointers.length > 0 && (
                  <div className="bg-amber-50/40 border border-amber-200/60 rounded-xl p-3 text-xs space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block mb-1">
                      Main Revision Pointers:
                    </span>
                    {entry.keyPointers.map((p, pIdx) => (
                      <div key={pIdx} className="flex items-start gap-2 text-stone-700">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>{p}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Detailed Notes */}
                {entry.sessionNotes && (
                  <p className="text-xs text-stone-600 leading-relaxed whitespace-pre-wrap pl-1">
                    {entry.sessionNotes}
                  </p>
                )}

                {/* Discuss in Chat CTA */}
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
                    className="text-[11px] font-bold text-stone-600 hover:text-emerald-700 flex items-center gap-1 hover:underline"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    Discuss this session with AI Companion
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
