'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Layers, Save, CheckCircle2, Target, FileUp, FileText, Trash2, Loader2, AlertCircle } from 'lucide-react';
import Button from '@/components/ui/Button';

interface Subject {
  id: string;
  subjectNumber: number;
  name: string;
  targetGoal: string;
  color: string;
}

interface TextbookDoc {
  id: string;
  subjectNumber: number;
  subjectName: string;
  fileName: string;
  pageCount: number;
  chunkCount: number;
}

const COLOR_OPTIONS = [
  { key: 'blue', label: 'Blue', hex: '#3B82F6', border: 'border-l-[#3B82F6]', bg: 'bg-blue-50', text: 'text-blue-700' },
  { key: 'emerald', label: 'Emerald', hex: '#10B981', border: 'border-l-[#10B981]', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  { key: 'amber', label: 'Amber', hex: '#F59E0B', border: 'border-l-[#F59E0B]', bg: 'bg-amber-50', text: 'text-amber-700' },
  { key: 'purple', label: 'Purple', hex: '#8B5CF6', border: 'border-l-[#8B5CF6]', bg: 'bg-purple-50', text: 'text-purple-700' },
  { key: 'rose', label: 'Rose', hex: '#EC4899', border: 'border-l-[#EC4899]', bg: 'bg-rose-50', text: 'text-rose-700' },
  { key: 'cyan', label: 'Cyan', hex: '#06B6D4', border: 'border-l-[#06B6D4]', bg: 'bg-cyan-50', text: 'text-cyan-700' },
];

export default function SubjectManager() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [textbooksBySlot, setTextbooksBySlot] = useState<Record<number, TextbookDoc>>({});
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Record<number, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  useEffect(() => {
    loadSubjects();
    loadTextbooks();
  }, []);

  const loadTextbooks = async () => {
    try {
      const res = await fetch('/api/textbooks?userId=teen-1');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.documents)) {
        const mapped: Record<number, TextbookDoc> = {};
        for (const doc of data.documents) {
          mapped[doc.subjectNumber] = doc;
        }
        setTextbooksBySlot(mapped);
      }
    } catch (err) {
      console.error('Failed to load textbooks:', err);
    }
  };

  const loadSubjects = async () => {
    try {
      const res = await fetch('/api/subjects?userId=teen-1');
      const data = await res.json();
      if (data.subjects && data.subjects.length > 0) {
        setSubjects(data.subjects);
      } else {
        // Fallback default 6 subjects
        setSubjects([
          { id: 'subj-1', subjectNumber: 1, name: 'Mathematics', targetGoal: 'Algebra, Trigonometry & Geometry problems', color: 'blue' },
          { id: 'subj-2', subjectNumber: 2, name: 'Science & Physics', targetGoal: 'Mechanics, Laws of Motion & Lab Reports', color: 'emerald' },
          { id: 'subj-3', subjectNumber: 3, name: 'History & Civics', targetGoal: 'Modern Revolutions, Constitutions & Timelines', color: 'amber' },
          { id: 'subj-4', subjectNumber: 4, name: 'English & Literature', targetGoal: 'Essay Outlines, Literary Analysis & Grammar', color: 'purple' },
          { id: 'subj-5', subjectNumber: 5, name: 'Biology & Life Sciences', targetGoal: 'Genetics, Cellular Respiration & Ecosystems', color: 'rose' },
          { id: 'subj-6', subjectNumber: 6, name: 'Computer Science', targetGoal: 'Algorithms, Python Syntax & Logic Puzzles', color: 'cyan' },
        ]);
      }
    } catch (err) {
      console.error('Failed to load study subjects:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubjectChange = (index: number, field: keyof Subject, val: string) => {
    const updated = [...subjects];
    updated[index] = { ...updated[index], [field]: val };
    setSubjects(updated);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/subjects?userId=teen-1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjects }),
      });
      const data = await res.json();
      if (data.success) {
        setSubjects(data.subjects);
        loadTextbooks();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('subjects-updated', { detail: data.subjects }));
        }
        setSaveMsg('All 6 study subjects saved successfully!');
        setTimeout(() => setSaveMsg(null), 3500);
      }
    } catch (err) {
      setSaveMsg('Failed to save subjects');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadPdf = async (subj: Subject, file: File | null) => {
    if (!file) return;
    const slot = subj.subjectNumber;
    setUploadingSlot(slot);
    setUploadErrors((prev) => {
      const copy = { ...prev };
      delete copy[slot];
      return copy;
    });

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('subjectNumber', String(slot));
      formData.append('subjectName', subj.name.trim() || `Subject ${slot}`);
      formData.append('targetGoal', subj.targetGoal.trim());
      formData.append('userId', 'teen-1');

      const res = await fetch('/api/textbooks/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.document) {
        throw new Error(data.detail || data.error || 'Failed to index textbook PDF');
      }
      setTextbooksBySlot((prev) => ({ ...prev, [slot]: data.document }));
      setSaveMsg(`Indexed "${data.document.fileName}" (${data.document.pageCount} pages) for ${subj.name} & updated learning tree!`);
      setTimeout(() => setSaveMsg(null), 4500);
    } catch (err: any) {
      setUploadErrors((prev) => ({
        ...prev,
        [slot]: err?.message || 'PDF upload failed',
      }));
    } finally {
      setUploadingSlot(null);
      if (fileInputRefs.current[slot]) {
        fileInputRefs.current[slot]!.value = '';
      }
    }
  };

  const handleRemovePdf = async (slot: number, doc: TextbookDoc) => {
    setUploadingSlot(slot);
    setUploadErrors((prev) => {
      const copy = { ...prev };
      delete copy[slot];
      return copy;
    });
    try {
      const res = await fetch(`/api/textbooks/${encodeURIComponent(doc.id)}?userId=teen-1`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || 'Failed to remove PDF');
      }
      setTextbooksBySlot((prev) => {
        const copy = { ...prev };
        delete copy[slot];
        return copy;
      });
    } catch (err: any) {
      setUploadErrors((prev) => ({
        ...prev,
        [slot]: err?.message || 'Could not remove textbook PDF',
      }));
    } finally {
      setUploadingSlot(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm mb-8 animate-pulse">
        <div className="h-6 bg-stone-200 rounded w-1/4 mb-4"></div>
        <div className="h-28 bg-stone-100 rounded"></div>
      </div>
    );
  }

  return (
    <section aria-labelledby="curriculum-subjects-heading" className="bg-white rounded-3xl border-2 border-stone-200/90 shadow-sm overflow-hidden mb-8">
      {/* Header */}
      <div className="p-6 border-b-2 border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50/70">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center font-bold text-sm shrink-0">
              <Layers className="w-5 h-5 text-blue-700" aria-hidden="true" />
            </span>
            <h2 id="curriculum-subjects-heading" className="text-lg font-heading font-black text-stone-900 tracking-tight">
              Parent Curriculum & Study Subjects (Subjects 1 – 6)
            </h2>
          </div>
          <p className="text-xs text-stone-600 mt-1 max-w-xl">
            Decide the 6 core subjects Alex studies. In each study session, key pointers will be saved to their running notebook for next-session quick revision.
          </p>
        </div>

        <div>
          {saveMsg && (
            <span className="text-xs font-heading font-black text-[#15803D] flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" />
              {saveMsg}
            </span>
          )}
        </div>
      </div>

      {/* 6 Subjects Grid */}
      <form onSubmit={handleSave} className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((subj, idx) => {
            const colorMeta = COLOR_OPTIONS.find(c => c.key === subj.color) || COLOR_OPTIONS[0];

            return (
              <div
                key={subj.id || idx}
                className="bg-white rounded-2xl border-2 border-stone-200 border-l-[6px] p-4.5 hover:border-stone-300 transition-colors flex flex-col justify-between shadow-2xs"
                style={{ borderLeftColor: colorMeta.hex }}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-heading font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 border border-stone-200">
                      Subject {subj.subjectNumber}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <label htmlFor={`color-select-${idx}`} className="sr-only">Color for Subject {subj.subjectNumber}</label>
                      <select
                        id={`color-select-${idx}`}
                        value={subj.color}
                        onChange={(e) => handleSubjectChange(idx, 'color', e.target.value)}
                        className="text-xs font-heading font-bold bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-stone-800 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D]"
                      >
                        {COLOR_OPTIONS.map(c => (
                          <option key={c.key} value={c.key}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Subject Name Input */}
                  <div>
                    <label htmlFor={`subject-title-${idx}`} className="text-xs font-heading font-bold text-stone-700 block mb-1">
                      Subject Title
                    </label>
                    <input
                      id={`subject-title-${idx}`}
                      type="text"
                      value={subj.name}
                      onChange={(e) => handleSubjectChange(idx, 'name', e.target.value)}
                      placeholder={`e.g. Subject ${subj.subjectNumber}`}
                      className="w-full text-xs font-heading font-bold text-stone-900 bg-stone-50 border-2 border-stone-200 rounded-xl px-3.5 py-2.5 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
                      required
                    />
                  </div>

                  {/* Target Goal / Focus Area */}
                  <div>
                    <label htmlFor={`subject-goal-${idx}`} className="text-xs font-heading font-bold text-stone-700 block mb-1 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                      Learning Focus & Goal
                    </label>
                    <textarea
                      id={`subject-goal-${idx}`}
                      rows={2}
                      value={subj.targetGoal}
                      onChange={(e) => handleSubjectChange(idx, 'targetGoal', e.target.value)}
                      placeholder="e.g. Focus on derivations, homework problem sets, and key theorems"
                      className="w-full text-xs font-medium text-stone-800 bg-stone-50 border-2 border-stone-200 rounded-xl px-3.5 py-2 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] resize-none min-h-[64px]"
                    />
                  </div>

                  {/* Authoritative Textbook PDF (RAG) */}
                  {(() => {
                    const slot = subj.subjectNumber;
                    const doc = textbooksBySlot[slot];
                    const isBusy = uploadingSlot === slot;
                    const slotError = uploadErrors[slot];

                    return (
                      <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-heading font-bold text-stone-700 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                            Authoritative Textbook (PDF RAG)
                          </span>
                          {doc && (
                            <span className="text-[10px] font-heading font-black text-[#166534] bg-[#DCFCE7] border border-[#86EFAC] px-2 py-0.5 rounded-full">
                              RAG Active
                            </span>
                          )}
                        </div>

                        <input
                          ref={(el) => { fileInputRefs.current[slot] = el; }}
                          id={`subject-pdf-${idx}`}
                          type="file"
                          accept=".pdf,application/pdf"
                          aria-label={`Upload textbook PDF for Subject ${slot}`}
                          className="hidden"
                          onChange={(e) => handleUploadPdf(subj, e.target.files?.[0] || null)}
                        />

                        {isBusy ? (
                          <div className="flex items-center gap-2 text-xs font-heading font-bold text-[#15803D] py-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span>Indexing PDF &amp; updating learning tree...</span>
                          </div>
                        ) : doc ? (
                          <div className="space-y-2">
                            <div className="bg-white border border-stone-200 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-heading font-bold text-stone-900 truncate" title={doc.fileName}>
                                  {doc.fileName}
                                </p>
                                <p className="text-[11px] text-stone-500 font-medium">
                                  {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} &bull; {doc.chunkCount} chunks
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => fileInputRefs.current[slot]?.click()}
                                  className="text-[11px] font-heading font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                >
                                  Replace
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemovePdf(slot, doc)}
                                  title="Remove textbook PDF"
                                  aria-label={`Remove textbook PDF for Subject ${slot}`}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              onClick={() => fileInputRefs.current[slot]?.click()}
                              className="w-full py-2 px-3 rounded-xl border-2 border-dashed border-stone-300 hover:border-[#15803D] hover:bg-[#DCFCE7]/40 text-xs font-heading font-bold text-stone-700 flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[40px]"
                            >
                              <FileUp className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                              <span>Upload Textbook PDF</span>
                            </button>
                            <p className="text-[10px] text-stone-500 leading-snug">
                              Optional: tutor, chapters &amp; quizzes teach strictly from this textbook.
                            </p>
                          </div>
                        )}

                        {slotError && (
                          <p className="text-[11px] font-semibold text-rose-700 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{slotError}</span>
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="pt-3 mt-2 border-t border-stone-100 text-[11px] font-medium text-stone-500 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#15803D]" aria-hidden="true" />
                  <span>Running notes & pointers tracked</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Save Bar */}
        <div className="mt-6 pt-4 border-t-2 border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-stone-600 font-medium max-w-md">
            Changes to subject titles immediately sync to Alex&apos;s Study Notebook selector and revision memory.
          </p>

          <Button
            type="submit"
            disabled={isSaving}
            variant="primary"
            size="md"
            className="shadow-sm"
          >
            <Save className="w-4 h-4 mr-1.5" />
            {isSaving ? 'Saving Curriculum...' : 'Save All 6 Subjects'}
          </Button>
        </div>
      </form>
    </section>
  );
}
