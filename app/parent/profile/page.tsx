'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Shield, Copy, Check, UserPlus, LogOut, Star, Flame } from 'lucide-react';
import Button from '@/components/ui/Button';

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
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-stone-500 text-xs font-heading font-bold">
        Loading guardian profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Navigation & Logout */}
        <div className="flex items-center justify-between">
          <Link
            href="/parent"
            className="inline-flex items-center gap-2 text-xs font-heading font-bold text-stone-700 hover:text-stone-900 bg-white border-2 border-stone-200 px-3.5 py-2 rounded-xl shadow-2xs transition-all min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-rose-700 hover:text-rose-900 bg-rose-50 border-2 border-rose-200 px-3.5 py-2 rounded-xl transition-all min-h-[44px]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        {/* Guardian Overview Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-200/90 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-20 h-20 rounded-2xl bg-[#FEF3C7] border-2 border-[#FCD34D] flex items-center justify-center text-4xl shadow-2xs shrink-0">
            {user?.avatar || '🛡️'}
          </div>
          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-center sm:justify-start">
              <h1 className="text-2xl font-heading font-black text-stone-900">{user?.displayName || 'Guardian'}</h1>
              <span className="inline-block px-3 py-1 rounded-full text-xs font-heading font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D]">
                Guardian Account
              </span>
            </div>
            <p className="text-xs text-stone-600 font-medium">
              Email: {user?.email || 'parent@learnquest.local'}
            </p>
          </div>
        </div>

        {/* Family Link Code Box */}
        <div className="bg-gradient-to-tr from-[#D97706] to-[#B45309] rounded-3xl p-6 sm:p-8 text-white shadow-md border-2 border-amber-600">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs uppercase font-heading font-black tracking-widest text-amber-200 block mb-1">
                Your Unique Family Link Code
              </span>
              <div className="text-3xl sm:text-4xl font-heading font-black tracking-widest font-mono">
                {user?.familyCode || 'QUEST-742'}
              </div>
              <p className="text-xs text-amber-100/90 mt-2 max-w-lg font-medium leading-relaxed">
                Share this code with your teenager. When they enter it in their profile or signup, their study notebook and focus hours automatically sync to your dashboard.
              </p>
            </div>

            <Button
              onClick={copyFamilyCode}
              variant="secondary"
              size="md"
              className="shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-[#15803D] mr-1.5" /> : <Copy className="w-4 h-4 text-[#D97706] mr-1.5" />}
              {copied ? 'Code Copied!' : 'Copy Family Code'}
            </Button>
          </div>
        </div>

        {/* Linked Children List */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-200/90 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b-2 border-stone-100">
            <div>
              <h2 className="text-lg font-heading font-black text-stone-900">Linked Student Profiles ({family.length})</h2>
              <p className="text-xs text-stone-600 font-medium mt-0.5">Supervise study progress, streaks, and subject configurations.</p>
            </div>
          </div>

          {family.length === 0 ? (
            <div className="text-center py-8 text-stone-500 text-xs font-medium">
              No students currently linked. Share your Family Code above or add a child profile below!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {family.map((child) => (
                <div key={child.id} className="p-5 rounded-2xl border-2 border-stone-200 bg-stone-50/60 hover:bg-stone-50 transition-colors space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-white border-2 border-stone-200 text-2xl flex items-center justify-center shadow-2xs">
                        {child.avatar || '🌱'}
                      </span>
                      <div>
                        <div className="font-heading font-black text-sm text-stone-900">{child.displayName}</div>
                        <div className="text-[11px] text-stone-500 font-medium">{child.gradeLevel || 'High School'}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-heading font-bold px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]">
                      {child.levelTitle || 'Level 1'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-heading font-bold pt-1 text-stone-700">
                    <div className="flex items-center gap-1 text-[#92400E]">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span className="tabular-nums">{child.stars || 0} Stars</span>
                    </div>
                    <div className="flex items-center gap-1 text-[#9A3412]">
                      <Flame className="w-3.5 h-3.5 fill-orange-400" />
                      <span className="tabular-nums">{child.currentStreak || 0}d Streak</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-stone-200 flex gap-2">
                    <Link
                      href={`/parent?childId=${child.id}`}
                      className="flex-1 py-2 text-center text-xs font-heading font-bold text-[#92400E] bg-white border-2 border-[#FCD34D] hover:bg-[#FEF3C7] rounded-xl transition-colors min-h-[44px] flex items-center justify-center"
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
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-200/90 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-base font-heading font-black text-stone-900">
            <UserPlus className="w-5 h-5 text-[#D97706]" />
            Add Another Student Account
          </div>

          {addChildMsg && (
            <div className="p-3 bg-[#DCFCE7] border-2 border-[#86EFAC] text-[#166534] rounded-xl text-xs font-heading font-bold">
              {addChildMsg}
            </div>
          )}

          <form onSubmit={handleAddChild} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label htmlFor="child-fullname-input" className="block text-xs font-heading font-bold text-stone-700 mb-1">
                Student Full Name
              </label>
              <input
                id="child-fullname-input"
                type="text"
                required
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="Child's full name"
                className="w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#D97706] min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="child-grade-select" className="block text-xs font-heading font-bold text-stone-700 mb-1">
                Grade Level
              </label>
              <select
                id="child-grade-select"
                value={childGrade}
                onChange={(e) => setChildGrade(e.target.value)}
                className="w-full px-3 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-bold focus:outline-none focus:border-[#D97706] min-h-[44px]"
              >
                <option value="Grade 6">Grade 6</option>
                <option value="Grade 7">Grade 7</option>
                <option value="Grade 8">Grade 8</option>
                <option value="Grade 9 (Freshman)">Grade 9 (Freshman)</option>
                <option value="Grade 10 (Sophomore)">Grade 10 (Sophomore)</option>
                <option value="Grade 11 (Junior)">Grade 11 (Junior)</option>
                <option value="Grade 12 (Senior)">Grade 12 (Senior)</option>
              </select>
            </div>
            <Button
              type="submit"
              disabled={addingChild}
              variant="reward"
              size="md"
              className="w-full"
            >
              <UserPlus className="w-4 h-4 mr-1.5" />
              {addingChild ? 'Creating Profile...' : 'Add Student Profile'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
