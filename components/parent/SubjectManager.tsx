'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Save, CheckCircle2, Sparkles, Layers, Edit3, Target } from 'lucide-react';

interface Subject {
  id: string;
  subjectNumber: number;
  name: string;
  targetGoal: string;
  color: string;
}

const COLOR_OPTIONS = [
  { key: 'blue', label: 'Blue', border: 'border-blue-400', bg: 'bg-blue-50', text: 'text-blue-700' },
  { key: 'emerald', label: 'Emerald', border: 'border-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  { key: 'amber', label: 'Amber', border: 'border-amber-400', bg: 'bg-amber-50', text: 'text-amber-700' },
  { key: 'purple', label: 'Purple', border: 'border-purple-400', bg: 'bg-purple-50', text: 'text-purple-700' },
  { key: 'rose', label: 'Rose', border: 'border-rose-400', bg: 'bg-rose-50', text: 'text-rose-700' },
  { key: 'cyan', label: 'Cyan', border: 'border-cyan-400', bg: 'bg-cyan-50', text: 'text-cyan-700' },
];

export default function SubjectManager() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    loadSubjects();
  }, []);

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
        setSaveMsg('All 6 study subjects saved successfully!');
        setTimeout(() => setSaveMsg(null), 3500);
      }
    } catch (err) {
      setSaveMsg('Failed to save subjects');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200/90 p-6 shadow-sm mb-8 animate-pulse">
        <div className="h-6 bg-stone-200 rounded w-1/4 mb-4"></div>
        <div className="h-28 bg-stone-100 rounded"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden mb-8">
      {/* Header */}
      <div className="p-6 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50/50">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-sm">
              <Layers className="w-4 h-4 text-blue-700" />
            </span>
            <h2 className="text-base font-bold text-stone-900">
              Parent Curriculum & Study Subjects (Subjects 1 – 6)
            </h2>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Decide the 6 core subjects your child studies. In each study session, key pointers will be saved to their running notebook for next-session quick revision.
          </p>
        </div>

        <div>
          {saveMsg && (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 animate-in fade-in">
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
                className="bg-stone-50/60 rounded-2xl border border-stone-200/80 p-4 hover:border-stone-300 transition-colors flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg bg-stone-200/70 text-stone-700">
                      Subject {subj.subjectNumber}
                    </span>

                    <select
                      value={subj.color}
                      onChange={(e) => handleSubjectChange(idx, 'color', e.target.value)}
                      className="text-[11px] font-semibold bg-white border border-stone-200 rounded-lg px-2 py-1"
                    >
                      {COLOR_OPTIONS.map(c => (
                        <option key={c.key} value={c.key}>{c.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Subject Name Input */}
                  <div>
                    <label className="text-[11px] font-bold text-stone-600 block mb-1">
                      Subject Title
                    </label>
                    <input
                      type="text"
                      value={subj.name}
                      onChange={(e) => handleSubjectChange(idx, 'name', e.target.value)}
                      placeholder={`e.g. Subject ${subj.subjectNumber}`}
                      className="w-full text-xs font-bold text-stone-900 bg-white border border-stone-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>

                  {/* Target Goal / Focus Area */}
                  <div>
                    <label className="text-[11px] font-bold text-stone-600 block mb-1 flex items-center gap-1">
                      <Target className="w-3 h-3 text-stone-400" />
                      Learning Focus & Goal
                    </label>
                    <textarea
                      rows={2}
                      value={subj.targetGoal}
                      onChange={(e) => handleSubjectChange(idx, 'targetGoal', e.target.value)}
                      placeholder="e.g. Focus on derivations, homework problem sets, and key theorems"
                      className="w-full text-xs text-stone-700 bg-white border border-stone-200 rounded-xl px-3 py-2 resize-none"
                    />
                  </div>
                </div>

                <div className="pt-2 text-[10px] text-stone-400 flex items-center gap-1">
                  <span>Running notes & pointers tracked</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Save Bar */}
        <div className="mt-6 pt-4 border-t border-stone-200 flex items-center justify-between">
          <p className="text-xs text-stone-500">
            Changes to subject titles immediately sync to Alex&apos;s Study Notebook selector and revision memory.
          </p>

          <button
            type="submit"
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving Curriculum...' : 'Save All 6 Subjects'}
          </button>
        </div>
      </form>
    </div>
  );
}
