'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Shield, Sparkles, Copy, Check, UserPlus, LogOut, Star, Flame, BookOpen } from 'lucide-react';

export default function ParentProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [family, setFamily] = useState<any[]>([]);
  const [copied, setCopied] = useState(false);

  // Add child form
  const [childName, setChildName] = useState('');
  const [childGrade, setChildGrade] = useState('Grade 9 (Freshman)');
  const [addingChild, setAddingChild] = useState(false);
  const [addChildMsg, setAddChildMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => {
        if (d.user) setUser(d.user);
        if (d.family) setFamily(d.family);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const copyFamilyCode = () => {
    if (user?.familyCode) {
      navigator.clipboard.writeText(user.familyCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childName.trim()) return;

    setAddingChild(true);
    setAddChildMsg(null);

    try {
      // Create child using teen signup endpoint with the parent's family code
      const cleanName = childName.trim();
      const fakeEmail = `${cleanName.toLowerCase().replace(/\s+/g, '')}.${Math.floor(Math.random() * 1000)}@${(user.familyCode || 'family').toLowerCase()}.local`;

      const res = await fetch('/api/auth/signup/teen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: cleanName,
          email: fakeEmail,
          password: 'study1234',
          gradeLevel: childGrade,
          learningStyle: 'Visual & Reflective',
          characterId: 'moss',
          familyCode: user.familyCode,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add child profile');

      setAddChildMsg(`Added ${cleanName}! Initial password is "study1234".`);
      setChildName('');

      // Refresh list
      fetch('/api/auth/me')
        .then(r => r.json())
        .then(d => {
          if (d.family) setFamily(d.family);
        });
    } catch (err: any) {
      setAddChildMsg(err.message);
    } finally {
      setAddingChild(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/auth/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center text-stone-500 text-sm">
        Loading guardian profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Navigation & Logout */}
        <div className="flex items-center justify-between">
          <Link
            href="/parent"
            className="inline-flex items-center gap-2 text-sm font-bold text-stone-600 hover:text-stone-900 bg-white border border-stone-200 px-3.5 py-1.5 rounded-xl shadow-sm transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl transition-all"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        {/* Guardian Overview Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-20 h-20 rounded-2xl bg-amber-100 border-2 border-amber-300 flex items-center justify-center text-4xl shadow-inner shrink-0">
            {user?.avatar || '🛡️'}
          </div>
          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-center sm:justify-start">
              <h1 className="text-2xl font-black text-stone-900">{user?.displayName || 'Guardian'}</h1>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
                Guardian Account
              </span>
            </div>
            <p className="text-xs text-stone-500 font-medium">
              Email: {user?.email || 'parent@learnquest.local'}
            </p>
          </div>
        </div>

        {/* Family Link Code Box */}
        <div className="bg-gradient-to-tr from-amber-500 to-amber-600 rounded-3xl p-6 sm:p-8 text-white shadow-lg shadow-amber-500/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs uppercase font-extrabold tracking-widest text-amber-200 block mb-1">
                Your Unique Family Link Code
              </span>
              <div className="text-3xl sm:text-4xl font-black tracking-widest font-mono">
                {user?.familyCode || 'QUEST-742'}
              </div>
              <p className="text-xs text-amber-100 mt-2 max-w-lg">
                Share this code with your teenager. When they enter it in their profile or signup, their study notebook and focus hours automatically sync to your dashboard.
              </p>
            </div>

            <button
              onClick={copyFamilyCode}
              className="px-5 py-3 bg-white hover:bg-amber-50 text-amber-900 font-extrabold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md shrink-0 transition-all active:scale-95"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-amber-700" />}
              {copied ? 'Code Copied!' : 'Copy Family Code'}
            </button>
          </div>
        </div>

        {/* Linked Children List */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-stone-200">
            <div>
              <h2 className="text-lg font-black text-stone-900">Linked Student Profiles ({family.length})</h2>
              <p className="text-xs text-stone-500">Supervise study progress, streaks, and subject configurations.</p>
            </div>
          </div>

          {family.length === 0 ? (
            <div className="text-center py-8 text-stone-400 text-xs">
              No students currently linked. Share your Family Code above or add a child profile below!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {family.map((child) => (
                <div key={child.id} className="p-5 rounded-2xl border border-stone-200 bg-stone-50/60 hover:bg-stone-50 transition-colors space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-white border border-stone-200 text-2xl flex items-center justify-center shadow-sm">
                        {child.avatar || '🌱'}
                      </span>
                      <div>
                        <div className="font-extrabold text-sm text-stone-900">{child.displayName}</div>
                        <div className="text-[11px] text-stone-500">{child.gradeLevel || 'High School'}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {child.levelTitle || 'Level 1'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-semibold pt-1 text-stone-600">
                    <div className="flex items-center gap-1 text-amber-700">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span>{child.stars || 0} Stars</span>
                    </div>
                    <div className="flex items-center gap-1 text-orange-700">
                      <Flame className="w-3.5 h-3.5 fill-orange-400" />
                      <span>{child.currentStreak || 0}d Streak</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-stone-200/80 flex gap-2">
                    <Link
                      href={`/parent?childId=${child.id}`}
                      className="flex-1 py-1.5 text-center text-xs font-bold text-amber-800 bg-white border border-amber-200 hover:bg-amber-50 rounded-xl transition-colors"
                    >
                      Manage Focus & Rules
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Another Child Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-base font-black text-stone-900">
            <UserPlus className="w-5 h-5 text-amber-600" />
            Add Another Student Account
          </div>

          {addChildMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold">
              {addChildMsg}
            </div>
          )}

          <form onSubmit={handleAddChild} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              placeholder="Child's full name"
              className="px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <select
              value={childGrade}
              onChange={(e) => setChildGrade(e.target.value)}
              className="px-3 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
            >
              <option value="Grade 6">Grade 6</option>
              <option value="Grade 7">Grade 7</option>
              <option value="Grade 8">Grade 8</option>
              <option value="Grade 9 (Freshman)">Grade 9 (Freshman)</option>
              <option value="Grade 10 (Sophomore)">Grade 10 (Sophomore)</option>
              <option value="Grade 11 (Junior)">Grade 11 (Junior)</option>
              <option value="Grade 12 (Senior)">Grade 12 (Senior)</option>
            </select>
            <button
              type="submit"
              disabled={addingChild}
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4" />
              {addingChild ? 'Creating Profile...' : 'Add Student Profile'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
