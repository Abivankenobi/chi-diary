'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/shared/Header';
import { TeenSidebar, TeenBottomNav, TeenView } from '@/components/teen/TeenNav';
import CharacterSelector from '@/components/teen/CharacterSelector';
import RunningNotebook from '@/components/teen/RunningNotebook';
import ChatPanel from '@/components/teen/ChatPanel';
import StudyGamificationHUD from '@/components/teen/StudyGamificationHUD';
import LearningJourneyCard from '@/components/teen/LearningJourneyCard';
import ScaffoldHintSystem from '@/components/teen/ScaffoldHintSystem';
import SourceQuizWidget from '@/components/teen/SourceQuizWidget';
import ProbabilisticPromptBanner from '@/components/teen/ProbabilisticPromptBanner';
import { BookOpen, MessageSquare } from 'lucide-react';

export default function TeenPage() {
  const [characterId, setCharacterId] = useState<string>('moss');
  const [currentView, setCurrentView] = useState<TeenView>('learn');
  const [selectedSubject, setSelectedSubject] = useState<string>('Mathematics');
  const [activeTab, setActiveTab] = useState<'both' | 'notebook' | 'chat'>('both');
  const [notebookContextForChat, setNotebookContextForChat] = useState<string | undefined>(undefined);

  const handleNavigateToSubjectPractice = (subj: string) => {
    setSelectedSubject(subj);
    handleViewChange('practice');
  };

  useEffect(() => {
    fetch('/api/character')
      .then(r => r.json())
      .then(d => {
        if (d.preferences?.characterId) {
          setCharacterId(d.preferences.characterId);
        }
      })
      .catch(() => {});

    // Read view from URL search param or hash if present
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view') as TeenView;
      if (v && ['learn', 'practice', 'notebook', 'companion', 'progress'].includes(v)) {
        setCurrentView(v);
      } else if (window.location.hash) {
        const hash = window.location.hash.replace('#', '') as TeenView;
        if (['learn', 'practice', 'notebook', 'companion', 'progress'].includes(hash)) {
          setCurrentView(hash);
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

  const handleSelectCharacter = async (newCharId: string) => {
    setCharacterId(newCharId);
    try {
      await fetch('/api/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: newCharId }),
      });
    } catch (err) {
      console.error('Failed to save character preference:', err);
    }
  };

  const handleDiscussNotebookEntry = (content: string) => {
    setNotebookContextForChat(content);
    handleViewChange('companion');
    if (window.innerWidth < 1024) {
      setActiveTab('chat');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <Header />

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 flex">
        {/* Desktop Left Sidebar (256px at >=1280px, 80px at 1024-1279px) */}
        <TeenSidebar currentView={currentView} onViewChange={handleViewChange} />

        {/* Main Work Area Container */}
        <main id="main-content" className="flex-1 py-6 lg:py-8 lg:pl-8 pb-24 lg:pb-8 w-full min-w-0">
          {/* Proactive Ramp-Down Learning Prompts (Learn View) */}
          <div className={currentView === 'learn' ? 'block' : 'hidden'}>
            <ProbabilisticPromptBanner />
          </div>

          {/* Gamification HUD: Rendered once; displays banner on 'learn' and stats + matrix on 'progress' */}
          <StudyGamificationHUD
            activeView={currentView}
            onNavigateToSubjectPractice={handleNavigateToSubjectPractice}
          />

          {/* VIEW 1: LEARN (Default View) */}
          <div className={currentView === 'learn' ? 'block' : 'hidden'}>
            <LearningJourneyCard
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
            />
          </div>

          {/* VIEW 2: PRACTICE */}
          <div className={currentView === 'practice' ? 'block space-y-8' : 'hidden'}>
            <ScaffoldHintSystem
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
            />
            <SourceQuizWidget
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
            />
          </div>

          {/* VIEW 3: NOTEBOOK */}
          <div className={currentView === 'notebook' ? 'block' : 'hidden'}>
            <RunningNotebook onDiscussWithCompanion={handleDiscussNotebookEntry} />
          </div>

          {/* VIEW 4: COMPANION */}
          <div className={currentView === 'companion' ? 'block space-y-6' : 'hidden'}>
            <CharacterSelector
              selectedCharacterId={characterId}
              onSelectCharacter={handleSelectCharacter}
            />

            {/* Mobile Tab Control kept accessible in DOM */}
            <div className="lg:hidden flex items-center justify-center mb-4">
              <div className="bg-stone-100 border border-stone-200 p-1 rounded-xl flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveTab('notebook')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-heading font-bold flex items-center gap-1.5 transition-all ${
                    activeTab === 'notebook' ? 'bg-[#15803D] text-white shadow-xs' : 'text-[#4B5563]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" /> Study Notebook
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('chat')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-heading font-bold flex items-center gap-1.5 transition-all ${
                    activeTab === 'chat' ? 'bg-[#15803D] text-white shadow-xs' : 'text-[#4B5563]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Companion Chat
                </button>
              </div>
            </div>

            <ChatPanel
              characterId={characterId}
              diaryContext={notebookContextForChat}
              onClearDiaryContext={() => setNotebookContextForChat(undefined)}
            />
          </div>

          {/* VIEW 5: PROGRESS */}
          <div className={currentView === 'progress' ? 'block space-y-6' : 'hidden'}>
            <div className="bg-white rounded-2xl border-2 border-stone-200 p-5 mb-4 shadow-xs">
              <h2 className="text-xl font-heading font-black text-[#1F2937]">
                Progress &amp; Achievements
              </h2>
              <p className="text-xs text-[#4B5563] mt-1">
                Track your study streaks, star multipliers, and demonstrated capability milestones.
              </p>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< 1024px) */}
      <TeenBottomNav currentView={currentView} onViewChange={handleViewChange} />
    </div>
  );
}
