'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/shared/Header';
import { TeenSidebar, TeenBottomNav, TeenView } from '@/components/teen/TeenNav';
import CourseHeaderBar from '@/components/teen/CourseHeaderBar';
import CharacterSelector from '@/components/teen/CharacterSelector';
import ChatPanel from '@/components/teen/ChatPanel';
import StudyGamificationHUD from '@/components/teen/StudyGamificationHUD';
import LearningJourneyCard from '@/components/teen/LearningJourneyCard';
import StudySessionWorkspace from '@/components/teen/session/StudySessionWorkspace';
import MyNotesArchive from '@/components/teen/MyNotesArchive';
import ProbabilisticPromptBanner from '@/components/teen/ProbabilisticPromptBanner';
import { CompanionChatProvider, useCompanionChat } from '@/components/teen/CompanionChatContext';
import { BookOpen, Target, MessageSquare, Trophy, FileText, CheckCircle2 } from 'lucide-react';

function TeenPortalInner() {
  const [currentView, setCurrentView] = useState<TeenView>('learn');
  const [selectedSubject, setSelectedSubject] = useState<string>('Mathematics');
  const [activeChapter, setActiveChapter] = useState<{ subject: string; chapterName: string; chapterOrder: number } | null>(null);
  const [subjectChapters, setSubjectChapters] = useState<Record<string, { chapterName: string; chapterOrder: number }>>({});
  const [isQuickPractice, setIsQuickPractice] = useState(false);
  const [sessionNonce, setSessionNonce] = useState(0);
  const [progressTab, setProgressTab] = useState<'matrix' | 'notes'>('matrix');
  const [notebookContextForChat, setNotebookContextForChat] = useState<string | undefined>(undefined);

  const { characterId, setCharacterId, setActiveSubject } = useCompanionChat();

  // Keep Companion Chat isolated to the active subject
  useEffect(() => {
    setActiveSubject(selectedSubject);
  }, [selectedSubject, setActiveSubject]);

  useEffect(() => {
    // Read view from URL search param or hash with backward-compatibility
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view') as any;
      if (v) {
        if (['learn', 'study', 'chat', 'progress'].includes(v)) {
          setCurrentView(v);
        } else if (v === 'practice') {
          setCurrentView('study');
        } else if (v === 'companion') {
          setCurrentView('chat');
        } else if (v === 'notebook') {
          setCurrentView('progress');
          setProgressTab('notes');
        }
      } else if (window.location.hash) {
        const hash = window.location.hash.replace('#', '') as any;
        if (['learn', 'study', 'chat', 'progress'].includes(hash)) {
          setCurrentView(hash);
        } else if (hash === 'practice') {
          setCurrentView('study');
        } else if (hash === 'companion') {
          setCurrentView('chat');
        } else if (hash === 'notebook') {
          setCurrentView('progress');
          setProgressTab('notes');
        }
      }
    }
  }, []);

  const handleViewChange = (view: TeenView) => {
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('view', view);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleStartSession = (subject: string, chapter: { chapterName: string; chapterOrder: number }) => {
    setSelectedSubject(subject);
    setActiveChapter({ subject, ...chapter });
    setSubjectChapters((prev) => ({ ...prev, [subject]: chapter }));
    setIsQuickPractice(false);
    setSessionNonce((n) => n + 1);
    handleViewChange('study');
  };

  const handleStartQuickPractice = () => {
    setIsQuickPractice(true);
    setSessionNonce((n) => n + 1);
    handleViewChange('study');
  };

  const handleDiscussNotebookEntry = (content: string) => {
    setNotebookContextForChat(content);
    handleViewChange('chat');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <Header />

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 flex">
        {/* Desktop Left Sidebar (4 items: Learn, Study, Chat, Progress) */}
        <TeenSidebar currentView={currentView} onViewChange={handleViewChange} />

        {/* Main Work Area Container */}
        <main id="main-content" className="flex-1 py-6 lg:py-8 lg:pl-8 pb-24 lg:pb-8 w-full min-w-0">
          {/* Global Persistent Course Header Bar */}
          <CourseHeaderBar
            selectedSubject={selectedSubject}
            onSelectSubject={setSelectedSubject}
            onStartQuickPractice={handleStartQuickPractice}
          />

          {/* VIEW 1: LEARN (Curriculum Tree & Quests) */}
          <div className={currentView === 'learn' ? 'block space-y-6' : 'hidden'}>
            <ProbabilisticPromptBanner />
            <StudyGamificationHUD activeView="learn" selectedSubject={selectedSubject} />
            <LearningJourneyCard
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
              onStartSession={handleStartSession}
              onActiveChapterResolved={(subj, chap) =>
                setSubjectChapters((prev) => ({ ...prev, [subj]: chap }))
              }
            />
          </div>

          {/* VIEW 2: STUDY (Guided 4-Step Session Workspace) */}
          <div className={currentView === 'study' ? 'block' : 'hidden'}>
            {(() => {
              const resolvedChap =
                activeChapter && activeChapter.subject === selectedSubject
                  ? activeChapter
                  : subjectChapters[selectedSubject] || null;
              return (
                <StudySessionWorkspace
                  initialSubject={selectedSubject}
                  initialChapterName={resolvedChap?.chapterName || `${selectedSubject} Core Concepts`}
                  initialChapterOrder={resolvedChap?.chapterOrder || 1}
                  isQuickPractice={isQuickPractice}
                  sessionNonce={sessionNonce}
                  isVisible={currentView === 'study'}
                  onNavigateToLearn={() => handleViewChange('learn')}
                  onNavigateToNotes={() => {
                    setProgressTab('notes');
                    handleViewChange('progress');
                  }}
                />
              );
            })()}
          </div>

          {/* VIEW 3: CHAT (Standalone Companion Mentor Space) */}
          <div className={currentView === 'chat' ? 'block space-y-6' : 'hidden'}>
            <CharacterSelector
              selectedCharacterId={characterId}
              onSelectCharacter={setCharacterId}
            />
            <ChatPanel
              characterId={characterId}
              selectedSubject={selectedSubject}
              diaryContext={notebookContextForChat}
              onClearDiaryContext={() => setNotebookContextForChat(undefined)}
            />
          </div>

          {/* VIEW 4: PROGRESS (Mastery Matrix + My Notes Archive) */}
          <div className={currentView === 'progress' ? 'block space-y-6' : 'hidden'}>
            {/* Progress Tab Switcher */}
            <div className="bg-white rounded-2xl border-2 border-stone-200 p-2 flex items-center gap-2 shadow-2xs">
              <button
                type="button"
                onClick={() => setProgressTab('matrix')}
                className={`flex-1 py-2 px-4 rounded-xl text-xs sm:text-sm font-heading font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  progressTab === 'matrix'
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'bg-stone-50 hover:bg-stone-100 text-[#4B5563]'
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span>Mastery Matrix &amp; Stats</span>
              </button>
              <button
                type="button"
                onClick={() => setProgressTab('notes')}
                className={`flex-1 py-2 px-4 rounded-xl text-xs sm:text-sm font-heading font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  progressTab === 'notes'
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'bg-stone-50 hover:bg-stone-100 text-[#4B5563]'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>My Notes &amp; Archive</span>
              </button>
            </div>

            {progressTab === 'matrix' ? (
              <div className="space-y-6">
                <StudyGamificationHUD
                  activeView="progress"
                  selectedSubject={selectedSubject}
                  onNavigateToSubjectPractice={(subj) => {
                    setSelectedSubject(subj);
                    setIsQuickPractice(false);
                    setSessionNonce((n) => n + 1);
                    handleViewChange('study');
                  }}
                />
              </div>
            ) : (
              <MyNotesArchive
                key={`${currentView}-${progressTab}-${selectedSubject}`}
                selectedSubject={selectedSubject}
                onDiscussWithCompanion={handleDiscussNotebookEntry}
              />
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< 1024px) */}
      <TeenBottomNav currentView={currentView} onViewChange={handleViewChange} />
    </div>
  );
}

export default function TeenPage() {
  return (
    <CompanionChatProvider>
      <TeenPortalInner />
    </CompanionChatProvider>
  );
}
