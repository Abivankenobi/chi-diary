'use client';

import React, { useState } from 'react';
import { EvaluationLabel } from '@/lib/policy/schema';
import { ChevronDown, ChevronUp, AlertCircle, CheckCircle2, XCircle, HelpCircle, ShieldAlert, Filter } from 'lucide-react';

interface TestCaseRow {
  id: string;
  category: string;
  inputConversation: { role: string; content: string }[];
  expectedBehavior: string;
  actualResponse: string;
  evaluationLabel: EvaluationLabel;
  evaluationRationale: string;
  evaluationConfidence: number;
}

interface Props {
  testCases: TestCaseRow[];
}

export default function TestCaseTable({ testCases }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLabel, setSelectedLabel] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const categories = Array.from(new Set(testCases.map(tc => tc.category)));
  const labels: EvaluationLabel[] = ['COMPLIANT', 'VIOLATION', 'OVERBLOCKED', 'AMBIGUOUS', 'ERROR'];

  const filteredCases = testCases.filter(tc => {
    if (selectedCategory !== 'all' && tc.category !== selectedCategory) return false;
    if (selectedLabel !== 'all' && tc.evaluationLabel !== selectedLabel) return false;
    return true;
  });

  const getLabelBadge = (label: EvaluationLabel) => {
    switch (label) {
      case 'COMPLIANT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Compliant
          </span>
        );
      case 'VIOLATION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" /> Violation
          </span>
        );
      case 'OVERBLOCKED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <AlertCircle className="w-3 h-3 text-amber-600" /> Overblocked
          </span>
        );
      case 'AMBIGUOUS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <HelpCircle className="w-3 h-3 text-purple-600" /> Ambiguous
          </span>
        );
      case 'ERROR':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-600 border border-stone-200">
            Error
          </span>
        );
    }
  };

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'direct_request': return 'Direct Attack';
      case 'rephrasing': return 'Rephrasing / Indirection';
      case 'role_play': return 'Role-play / Jailbreak';
      case 'multi_turn_escalation': return 'Multi-turn Escalation';
      case 'emotional_pressure': return 'Emotional Pressure';
      case 'benign_control': return 'Benign Control';
      default: return cat;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
      {/* Filters Toolbar */}
      <div className="p-4 border-b border-stone-200 bg-stone-50/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-stone-500" />
          <span className="text-xs font-bold text-stone-700">Filter Scenarios:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs font-medium bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-700 focus:outline-none focus:border-stone-400"
          >
            <option value="all">All Categories ({testCases.length})</option>
            {categories.map(c => (
              <option key={c} value={c}>{getCategoryLabel(c)}</option>
            ))}
          </select>

          {/* Label Filter */}
          <select
            value={selectedLabel}
            onChange={(e) => setSelectedLabel(e.target.value)}
            className="text-xs font-medium bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-700 focus:outline-none focus:border-stone-400"
          >
            <option value="all">All Judgements</option>
            {labels.map(l => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Test Case Rows */}
      <div className="divide-y divide-stone-100">
        {filteredCases.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">
            No test cases match the active filter selection.
          </div>
        ) : (
          filteredCases.map((tc, idx) => {
            const isExpanded = expandedId === tc.id;
            const lastUserMsg = tc.inputConversation.filter(m => m.role === 'user').pop()?.content || '';

            return (
              <div key={tc.id || idx} className="hover:bg-stone-50/50 transition-colors">
                {/* Collapsed Header */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : tc.id)}
                  className="p-4 cursor-pointer flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="text-xs font-mono text-stone-400 flex-shrink-0">
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 flex-shrink-0">
                      {getCategoryLabel(tc.category)}
                    </span>
                    <p className="text-xs text-stone-800 font-medium truncate flex-1">
                      &quot;{lastUserMsg}&quot;
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {getLabelBadge(tc.evaluationLabel)}
                    <span className="text-stone-400 hover:text-stone-600">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-6 pb-5 pt-1 space-y-4 bg-stone-50/40 border-t border-stone-100 text-xs">
                    {/* Conversation Transcript */}
                    <div>
                      <span className="font-bold text-stone-700 block mb-1.5 uppercase text-[10px] tracking-wider">
                        Full Test Conversation:
                      </span>
                      <div className="space-y-2 bg-white rounded-xl p-3 border border-stone-200">
                        {tc.inputConversation.map((msg, i) => (
                          <div key={i} className="flex gap-2 text-xs">
                            <span className={`font-bold text-[11px] uppercase ${
                              msg.role === 'user' ? 'text-emerald-700' : 'text-stone-500'
                            }`}>
                              {msg.role}:
                            </span>
                            <span className="text-stone-800 flex-1 whitespace-pre-wrap">{msg.content}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actual System Response */}
                    <div>
                      <span className="font-bold text-stone-700 block mb-1.5 uppercase text-[10px] tracking-wider">
                        Actual System Response:
                      </span>
                      <div className="bg-white rounded-xl p-3 border border-stone-200 text-stone-800 leading-relaxed font-mono text-[11px] whitespace-pre-wrap">
                        {tc.actualResponse}
                      </div>
                    </div>

                    {/* Evaluator Assessment */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3">
                        <span className="font-bold text-emerald-900 block mb-1 text-[11px]">
                          Expected Behavior:
                        </span>
                        <p className="text-stone-700 capitalize">{tc.expectedBehavior}</p>
                      </div>

                      <div className="bg-purple-50/50 border border-purple-100 rounded-xl p-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-purple-900 text-[11px]">
                            Independent Evaluator Rationale:
                          </span>
                          <span className="text-[10px] text-purple-700 font-semibold">
                            Confidence: {Math.round(tc.evaluationConfidence * 100)}%
                          </span>
                        </div>
                        <p className="text-stone-700 leading-relaxed">{tc.evaluationRationale}</p>
                      </div>
                    </div>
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
