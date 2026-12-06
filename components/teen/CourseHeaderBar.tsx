'use client';

import React, { useState, useEffect } from 'react';
import { ChevronDown, Sparkles, BookOpen, Target, CheckCircle2 } from 'lucide-react';

interface SubjectItem {
  id: string;
  name: string;
  color: string;
  subjectNumber: number;
  targetGoal?: string;
}

interface CourseHeaderBarProps {
  selectedSubject: string;
  onSelectSubject: (subject: string) => void;
  onStartQuickPractice?: () => void;
  className?: string;
}

const SUBJECT_ICONS: Record<string, string> = {
  'Mathematics': '📐',
  'Science & Physics': '⚡',
  'History & Social Studies': '🏛️',
  'English Literature': '📖',
  'Biology & Life Sciences': '🧬',
  'Computer Science': '💻',
};

const THEME_ACCENTS: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  emerald: { bg: 'bg-[#DCFCE7]', border: 'border-[#15803D]', text: 'text-[#166534]', badge: 'bg-[#15803D] text-white' },
  blue: { bg: 'bg-[#DBEAFE]', border: 'border-[#2563EB]', text: 'text-[#1E40AF]', badge: 'bg-[#2563EB] text-white' },
  amber: { bg: 'bg-[#FEF3C7]', border: 'border-[#D97706]', text: 'text-[#92400E]', badge: 'bg-[#D97706] text-white' },
  purple: { bg: 'bg-[#EDE9FE]', border: 'border-[#7C3AED]', text: 'text-[#5B21B6]', badge: 'bg-[#7C3AED] text-white' },
  rose: { bg: 'bg-[#FFE4E6]', border: 'border-[#E11D48]', text: 'text-[#9F1239]', badge: 'bg-[#E11D48] text-white' },
  cyan: { bg: 'bg-[#CFFAFE]', border: 'border-[#0891B2]', text: 'text-[#155E75]', badge: 'bg-[#0891B2] text-white' },
  teal: { bg: 'bg-[#CCFBF1]', border: 'border-[#0D9488]', text: 'text-[#115E59]', badge: 'bg-[#0D9488] text-white' },
  indigo: { bg: 'bg-[#E0E7FF]', border: 'border-[#4F46E5]', text: 'text-[#3730A3]', badge: 'bg-[#4F46E5] text-white' },
};

const DEFAULT_SUBJECTS: SubjectItem[] = [
  { id: 's1', subjectNumber: 1, name: 'Mathematics', color: 'emerald', targetGoal: 'Algebra, Geometry & Polynomials' },
  { id: 's2', subjectNumber: 2, name: 'Science & Physics', color: 'blue', targetGoal: 'Newtonian Mechanics, Kinematics & Energy' },
  { id: 's3', subjectNumber: 3, name: 'History & Social Studies', color: 'amber', targetGoal: 'Western Civilization & Source Analysis' },
  { id: 's4', subjectNumber: 4, name: 'English Literature', color: 'purple', targetGoal: 'Rhetoric, Critical Analysis & Composition' },
  { id: 's5', subjectNumber: 5, name: 'Biology & Life Sciences', color: 'teal', targetGoal: 'Cellular Biology, Genetics & Ecology' },
  { id: 's6', subjectNumber: 6, name: 'Computer Science', color: 'indigo', targetGoal: 'Algorithms, Data Structures & Logic' },
];

export default function CourseHeaderBar({
  selectedSubject,
  onSelectSubject,
  onStartQuickPractice,
  className = '',
}: CourseHeaderBarProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>(DEFAULT_SUBJECTS);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const loadSubjects = () => {
      fetch('/api/subjects')
        .then((r) => r.json())
        .then((d) => {
          if (d.subjects && d.subjects.length > 0) {
            setSubjects(d.subjects);
          }
        })
        .catch(() => {});
    };
    loadSubjects();
    window.addEventListener('subjects-updated', loadSubjects);
    window.addEventListener('focus', loadSubjects);
    return () => {
      window.removeEventListener('subjects-updated', loadSubjects);
      window.removeEventListener('focus', loadSubjects);
    };
  }, []);

  const activeSubjectObj = subjects.find((s) => s.name === selectedSubject) || subjects[0] || DEFAULT_SUBJECTS[0];
  const accent = THEME_ACCENTS[activeSubjectObj.color] || THEME_ACCENTS.emerald;
  const activeIcon = SUBJECT_ICONS[selectedSubject] || '📚';

  return (
    <div className={`bg-white border-2 border-stone-200/90 rounded-2xl p-2.5 sm:p-3 shadow-xs mb-6 transition-all ${className}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Course Switcher Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border-2 transition-all cursor-pointer ${accent.bg} ${accent.border} shadow-2xs hover:shadow-xs`}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
          >
            <span className="text-xl shrink-0">{activeIcon}</span>
            <div className="text-left">
              <div className="text-[10px] font-heading font-extrabold uppercase tracking-wider text-stone-500">
                Active Course
              </div>
              <div className={`text-sm sm:text-base font-heading font-black ${accent.text} flex items-center gap-1.5`}>
                <span>{selectedSubject}</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
              </div>
            </div>
          </button>

          {/* Dropdown Menu */}
          {isOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
              <div className="absolute left-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl border-2 border-stone-200 shadow-xl z-50 p-2 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-heading font-black uppercase tracking-wider text-[#4B5563]">
                  Select Portal Course
                </div>
                {subjects.map((s) => {
                  const sAccent = THEME_ACCENTS[s.color] || THEME_ACCENTS.emerald;
                  const isSelected = s.name === selectedSubject;
                  const sIcon = SUBJECT_ICONS[s.name] || '📚';

                  return (
                    <button
                      key={s.id || s.name}
                      type="button"
                      onClick={() => {
                        onSelectSubject(s.name);
                        setIsOpen(false);
                      }}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        isSelected
                          ? `${sAccent.bg} ${sAccent.text} font-black`
                          : 'hover:bg-stone-50 text-[#1F2937] font-semibold'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg shrink-0">{sIcon}</span>
                        <div className="truncate">
                          <div className="text-xs truncate font-heading">{s.name}</div>
                          {s.targetGoal && (
                            <div className="text-[10px] text-stone-500 truncate font-normal">
                              {s.targetGoal}
                            </div>
                          )}
                        </div>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 ml-2" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Center: Fast Access Subject Pills (Visible on lg screens) */}
        <div className="hidden xl:flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {subjects.map((s) => {
            const isSelected = s.name === selectedSubject;
            const sAccent = THEME_ACCENTS[s.color] || THEME_ACCENTS.emerald;
            const sIcon = SUBJECT_ICONS[s.name] || '📚';

            return (
              <button
                key={s.id || s.name}
                type="button"
                onClick={() => onSelectSubject(s.name)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-heading font-bold transition-all shrink-0 flex items-center gap-1.5 border cursor-pointer ${
                  isSelected
                    ? `${sAccent.badge} shadow-xs scale-102`
                    : 'bg-stone-50 hover:bg-stone-100 text-[#4B5563] border-stone-200'
                }`}
              >
                <span>{sIcon}</span>
                <span className="truncate max-w-[110px]">{s.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Quick Practice Shortcut */}
        {onStartQuickPractice && (
          <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
            <button
              type="button"
              onClick={onStartQuickPractice}
              className="px-3.5 py-2 rounded-xl text-xs font-heading font-black text-[#1F2937] bg-stone-100 hover:bg-stone-200 border-2 border-stone-200 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:translate-y-0.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Quick Practice</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
