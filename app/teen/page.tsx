'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/shared/Header';
import CharacterSelector from '@/components/teen/CharacterSelector';
import RunningNotebook from '@/components/teen/RunningNotebook';
import ChatPanel from '@/components/teen/ChatPanel';
import StudyGamificationHUD from '@/components/teen/StudyGamificationHUD';
import LearningJourneyCard from '@/components/teen/LearningJourneyCard';
import ScaffoldHintSystem from '@/components/teen/ScaffoldHintSystem';
import SourceQuizWidget from '@/components/teen/SourceQuizWidget';
import ProbabilisticPromptBanner from '@/components/teen/ProbabilisticPromptBanner';
import { BookOpen, MessageSquare, Sparkles, ShieldCheck } from 'lucide-react';

export default function TeenPage() {
  const [characterId, setCharacterId] = useState<string>('moss');
  const [activeTab, setActiveTab] = useState<'both' | 'notebook' | 'chat'>('both');
  const [notebookContextForChat, setNotebookContextForChat] = useState<string | undefined>(undefined);

  useEffect(() => {
    fetch('/api/character')
      .then(r => r.json())
      .then(d => {
        if (d.preferences?.characterId) {
          setCharacterId(d.preferences.characterId);
        }
      })
      .catch(() => {});
  }, []);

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
    // On small screens, switch to chat view
    if (window.innerWidth < 1024) {
      setActiveTab('chat');
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Proactive Ramp-Down Learning Prompts (Probabilistic Engine) */}
        <ProbabilisticPromptBanner />

        {/* Teen Onboarding & Persona Selection */}
        <CharacterSelector
          selectedCharacterId={characterId}
          onSelectCharacter={handleSelectCharacter}
        />

        {/* Unified Learning Journey Engine (Level, XP, Quests, Weekly Consistency, Progression Paths) */}
        <LearningJourneyCard />

        {/* 3-Layer Progressive Scaffold Hint System */}
        <ScaffoldHintSystem />

        {/* Source-Linked Knowledge Check (Send Student Back to Source) */}
        <SourceQuizWidget />

        {/* Gamified Study Hours & Streaks HUD */}
        <StudyGamificationHUD />

        {/* View Switcher for responsive layouts */}
        <div className="lg:hidden flex items-center justify-center mb-6">
          <div className="bg-white border border-stone-200 p-1 rounded-xl flex items-center">
            <button
              onClick={() => setActiveTab('notebook')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                activeTab === 'notebook' ? 'bg-emerald-600 text-white' : 'text-stone-600'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Study Notebook
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                activeTab === 'chat' ? 'bg-emerald-600 text-white' : 'text-stone-600'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Companion Chat
            </button>
          </div>
        </div>

        {/* Main Work Area: Side-by-side Running Notebook & Chat */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Running Notebook Column */}
          <div className={`lg:col-span-7 ${activeTab === 'chat' ? 'hidden lg:block' : 'block'}`}>
            <RunningNotebook onDiscussWithCompanion={handleDiscussNotebookEntry} />
          </div>

          {/* Chat Panel Column */}
          <div className={`lg:col-span-5 ${activeTab === 'notebook' ? 'hidden lg:block' : 'block'}`}>
            <ChatPanel
              characterId={characterId}
              diaryContext={notebookContextForChat}
              onClearDiaryContext={() => setNotebookContextForChat(undefined)}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
