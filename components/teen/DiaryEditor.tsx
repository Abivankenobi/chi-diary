'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Save, Trash2, Sparkles, MessageSquare, Shield, Clock } from 'lucide-react';

interface DiaryEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

interface Props {
  onDiscussEntry: (content: string) => void;
}

export default function DiaryEditor({ onDiscussEntry }: Props) {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  useEffect(() => {
    loadEntries();
  }, []);

  const loadEntries = async () => {
    try {
      const res = await fetch('/api/diary');
      const data = await res.json();
      if (data.entries) {
        setEntries(data.entries);
        if (data.entries.length > 0 && !selectedEntry) {
          selectEntry(data.entries[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load diary entries:', err);
    }
  };

  const selectEntry = (entry: DiaryEntry) => {
    setSelectedEntry(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setSaveStatus(null);
  };

  const handleNewEntry = () => {
    setSelectedEntry(null);
    setTitle(`Journal Entry - ${new Date().toLocaleDateString()}`);
    setContent('');
    setSaveStatus(null);
  };

  const handleSave = async () => {
    if (!content.trim()) return;
    setIsSaving(true);
    setSaveStatus('Saving...');

    try {
      if (selectedEntry) {
        // Edit existing
        const res = await fetch(`/api/diary/${selectedEntry.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, content }),
        });
        const data = await res.json();
        if (data.success) {
          setSaveStatus('Saved!');
          loadEntries();
        }
      } else {
        // Create new
        const res = await fetch('/api/diary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, content }),
        });
        const data = await res.json();
        if (data.success) {
          setSaveStatus(data.reward ? `Saved! +${data.reward.starsEarned} ⭐ earned!` : 'Saved!');
          if (data.reward) {
            window.dispatchEvent(new CustomEvent('study-reward-earned', { detail: data.reward }));
          }
          selectEntry(data.entry);
          loadEntries();
        }
      }
    } catch (err) {
      setSaveStatus('Failed to save');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleDelete = async (entryId: string) => {
    if (!confirm('Are you sure you want to delete this diary entry?')) return;
    try {
      await fetch(`/api/diary/${entryId}`, { method: 'DELETE' });
      handleNewEntry();
      loadEntries();
    } catch (err) {
      console.error('Failed to delete entry:', err);
    }
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[650px]">
      {/* Sidebar / Previous Entries */}
      <div className="bg-stone-50/80 rounded-2xl border border-stone-200/90 p-4 flex flex-col justify-between overflow-hidden">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-stone-900 text-sm flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Journal Entries
            </h3>
            <button
              onClick={handleNewEntry}
              className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[480px] pr-1">
            {entries.length === 0 ? (
              <p className="text-xs text-stone-400 italic text-center py-8">
                No entries yet. Click &quot;New&quot; to write your first reflection!
              </p>
            ) : (
              entries.map((entry) => {
                const isSelected = selectedEntry?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    onClick={() => selectEntry(entry)}
                    className={`p-3 rounded-xl cursor-pointer text-left transition-all border ${
                      isSelected
                        ? 'bg-white border-emerald-400 shadow-sm ring-1 ring-emerald-400/20'
                        : 'bg-white/60 border-stone-200/80 hover:bg-white hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-semibold text-stone-900 text-xs truncate max-w-[170px]">
                        {entry.title}
                      </h4>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(entry.id);
                        }}
                        className="text-stone-300 hover:text-rose-500 p-0.5 rounded"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-stone-500 text-[11px] line-clamp-2">
                      {entry.content}
                    </p>
                    <span className="text-[10px] text-stone-400 mt-1 block">
                      {new Date(entry.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Privacy Note */}
        <div className="pt-3 border-t border-stone-200/70 text-[11px] text-stone-500 flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
          <span>Private diary: Parent reports never reveal diary contents.</span>
        </div>
      </div>

      {/* Main Journal Editor */}
      <div className="md:col-span-2 bg-white rounded-2xl border border-stone-200/90 shadow-sm p-5 flex flex-col justify-between">
        <div className="space-y-4 flex-1 flex flex-col">
          {/* Title Input */}
          <div className="flex items-center justify-between gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Entry Title..."
              className="text-lg font-bold text-stone-900 w-full focus:outline-none border-b border-transparent focus:border-emerald-500 pb-1"
            />

            {saveStatus && (
              <span className="text-xs font-semibold px-2 py-1 rounded bg-stone-100 text-stone-600 flex-shrink-0">
                {saveStatus}
              </span>
            )}
          </div>

          {/* Content Textarea */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write freely about your day, experiences, questions, or ideas..."
            className="w-full flex-1 resize-none text-stone-800 text-sm leading-relaxed focus:outline-none placeholder:text-stone-300"
          />
        </div>

        {/* Action Toolbar */}
        <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-4 text-xs text-stone-400 font-medium">
            <span>{wordCount} words</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {selectedEntry ? 'Editing entry' : 'New entry'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onDiscussEntry(content)}
              disabled={!content.trim()}
              className="text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
              Discuss with Companion
            </button>

            <button
              onClick={handleSave}
              disabled={!content.trim() || isSaving}
              className="text-xs font-semibold px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
