'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, Clock, Star, MessageSquare, Search, Filter, RefreshCw, Sparkles, PenLine } from 'lucide-react';
import MarkdownMath from '@/components/shared/MarkdownMath';
import { extractUserWrittenNotes } from '@/lib/notebookFormat';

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
}

interface MyNotesArchiveProps {
  selectedSubject?: string;
  onDiscussWithCompanion?: (contextText: string) => void;
}

const SUBJECT_ACCENTS: Record<string, { border: string; bg: string; text: string }> = {
  emerald: { border: 'border-[#15803D]', bg: 'bg-[#DCFCE7]', text: 'text-[#166534]' },
  blue: { border: 'border-[#2563EB]', bg: 'bg-[#DBEAFE]', text: 'text-[#1E40AF]' },
  amber: { border: 'border-[#D97706]', bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]' },
  purple: { border: 'border-[#7C3AED]', bg: 'bg-[#EDE9FE]', text: 'text-[#5B21B6]' },
  rose: { border: 'border-[#E11D48]', bg: 'bg-[#FFE4E6]', text: 'text-[#9F1239]' },
  cyan: { border: 'border-[#0891B2]', bg: 'bg-[#CFFAFE]', text: 'text-[#155E75]' },
  teal: { border: 'border-[#0D9488]', bg: 'bg-[#CCFBF1]', text: 'text-[#115E59]' },
  indigo: { border: 'border-[#4F46E5]', bg: 'bg-[#E0E7FF]', text: 'text-[#3730A3]' },
};

export default function MyNotesArchive({ selectedSubject, onDiscussWithCompanion }: MyNotesArchiveProps) {
  const [entries, setEntries] = useState<NotebookEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSubject, setFilterSubject] = useState<string>(selectedSubject || 'all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (selectedSubject) {
      setFilterSubject(selectedSubject);
    }
  }, [selectedSubject]);

  const loadArchive = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch from /api/notebook with automatic fallback to /api/notebook/entries
      let res = await fetch('/api/notebook');
      if (!res.ok) {
        res = await fetch('/api/notebook/entries');
      }
      const data = await res.json();
      if (data && Array.isArray(data.entries)) {
        setEntries(data.entries);
      }
    } catch (err) {
      console.error('Failed to load notebook archive:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArchive();

    const handleNewEntry = (e: any) => {
      if (e?.detail) {
        setEntries((prev) => [e.detail, ...prev.filter((item) => item.id !== e.detail.id)]);
      } else {
        loadArchive();
      }
    };

    window.addEventListener('notebook-entry-created', handleNewEntry);
    window.addEventListener('focus', loadArchive);
    return () => {
      window.removeEventListener('notebook-entry-created', handleNewEntry);
      window.removeEventListener('focus', loadArchive);
    };
  }, [loadArchive]);

  const subjects = Array.from(
    new Set([
      ...(selectedSubject ? [selectedSubject] : []),
      ...entries.map((e) => e.subjectName),
    ])
  );

  const filteredEntries = entries.filter((e) => {
    const matchesSubj =
      filterSubject === 'all' || e.subjectName.trim().toLowerCase() === filterSubject.trim().toLowerCase();
    const matchesSearch =
      searchQuery === '' ||
      e.sessionTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.sessionNotes.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.keyPointers.some((p) => p.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSubj && matchesSearch;
  });

  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-xs overflow-hidden">
      {/* Archive Header */}
      <div className="p-5 sm:p-6 border-b-2 border-stone-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-heading font-black text-[#1F2937] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#15803D]" />
              My Notes &amp; Session Archive
            </h3>
            <p className="text-xs text-[#4B5563] mt-0.5">
              Permanent memory of your study sessions, key takeaways, and AI-extracted pointers across all subjects.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-heading font-black px-3 py-1 bg-stone-100 text-[#4B5563] rounded-full border border-stone-200 tabular-nums">
              {filteredEntries.length} Saved Sessions
            </span>
            <button
              type="button"
              onClick={loadArchive}
              disabled={loading}
              className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh notes list"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search Bar & Filter Pills */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, formulas, or takeaways..."
              className="w-full bg-stone-50 border-2 border-stone-200 rounded-xl pl-9 pr-4 py-2 text-xs text-[#1F2937] placeholder:text-stone-400 focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 select-none">
            <button
              type="button"
              onClick={() => setFilterSubject('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-all shrink-0 ${
                filterSubject === 'all'
                  ? 'bg-[#1F2937] text-white shadow-2xs'
                  : 'bg-stone-100 text-[#4B5563] hover:bg-stone-200'
              }`}
            >
              All Courses
            </button>
            {subjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setFilterSubject(subj)}
                className={`px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-all shrink-0 ${
                  filterSubject === subj
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'bg-stone-100 text-[#4B5563] hover:bg-stone-200'
                }`}
              >
                {subj.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Entries List */}
      <div className="divide-y-2 divide-stone-100 max-h-[600px] overflow-y-auto">
        {loading ? (
          <div className="p-10 text-center text-xs text-stone-400 animate-pulse">
            Loading your study notes...
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-12 text-center text-[#6B7280] space-y-3">
            <BookOpen className="w-10 h-10 text-stone-300 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-heading font-bold text-[#1F2937]">No notes found</p>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Complete a guided study session on the Study tab to build your permanent revision notes.
              </p>
            </div>
            <button
              type="button"
              onClick={loadArchive}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-heading font-bold text-white bg-[#15803D] hover:bg-[#166534] shadow-xs cursor-pointer transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh My Notes</span>
            </button>
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const pointers = Array.isArray(entry.keyPointers) ? entry.keyPointers.filter((p) => p && p.trim()) : [];
            const userNotes = extractUserWrittenNotes(entry.sessionNotes, pointers);
            const hasContent = pointers.length > 0 || Boolean(userNotes);

            return (
              <div key={entry.id} className="p-5 hover:bg-stone-50/70 transition-colors space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center text-[11px] font-heading font-black px-2.5 py-0.5 rounded-lg bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]">
                      {entry.subjectName}
                    </span>
                    <h4 className="text-base font-heading font-black text-[#111827]">
                      {entry.sessionTitle}
                    </h4>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-heading font-black text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-1 rounded-lg text-xs tabular-nums">
                      +{entry.starsEarned} ⭐
                    </span>
                  </div>
                </div>

                {/* Time & Date Meta */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#374151]">
                  <span className="flex items-center gap-1 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#6B7280]" /> {entry.durationMinutes}m focus
                  </span>
                  <span aria-hidden="true">&bull;</span>
                  <span className="tabular-nums font-medium">
                    {new Date(entry.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  {entry.duringStudyHours === 1 && (
                    <span className="text-[11px] text-[#166534] bg-[#DCFCE7] border border-[#86EFAC] px-2 py-0.5 rounded-md font-bold">
                      ⚡ 2x Study Window
                    </span>
                  )}
                </div>

                {/* Unified Yellow-Highlighted Notebook Page */}
                {hasContent && (
                  <div className="bg-[#FEF3C7]/75 border-2 border-[#FDE68A] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs text-[#111827]">
                    {/* Top Section: AI-Generated Summary Points */}
                    {pointers.length > 0 && (
                      <section className="space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-heading font-black uppercase tracking-wider text-[#92400E]">
                          <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                          <span>AI-Generated Summary Points</span>
                        </div>
                        <ul className="space-y-2 pl-0.5">
                          {pointers.map((p, pIdx) => (
                            <li key={pIdx} className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed text-[#1F2937]">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[#B45309] shrink-0 mt-2"
                                aria-hidden="true"
                              />
                              <div className="min-w-0 flex-1">
                                <MarkdownMath content={p} variant="mentor" />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    {/* Bottom Section: Student-Written Notes appended cleanly below AI points */}
                    {userNotes && (
                      <section
                        className={`space-y-2 ${
                          pointers.length > 0 ? 'pt-3.5 border-t border-[#D97706]/30' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-heading font-black uppercase tracking-wider text-[#78350F]">
                          <PenLine className="w-3.5 h-3.5 text-[#92400E]" />
                          <span>Your Written Notes</span>
                        </div>
                        <div className="pl-3 border-l-2 border-[#D97706]/50 text-xs sm:text-sm leading-relaxed text-[#111827] font-medium font-sans">
                          <MarkdownMath content={userNotes} variant="mentor" />
                        </div>
                      </section>
                    )}
                  </div>
                )}

                {/* Discuss in Chat CTA */}
                {onDiscussWithCompanion && (
                  <div className="pt-1 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const context = `From my study notebook on ${entry.subjectName} ("${entry.sessionTitle}"):\nKey Pointers:\n${pointers
                          .map((p, i) => `${i + 1}. ${p}`)
                          .join('\n')}${userNotes ? `\n\nMy Notes:\n${userNotes}` : ''}`;
                        onDiscussWithCompanion(context);
                      }}
                      className="text-xs font-heading font-bold text-[#166534] hover:text-[#15803D] flex items-center gap-1.5 hover:underline cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Review in AI Companion Chat &rarr;</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
