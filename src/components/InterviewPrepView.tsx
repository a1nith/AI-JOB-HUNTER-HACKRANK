import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquareCode, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { postApi } from '../lib/apiClient';
import {
  listInterviewSessions,
  logActivity,
  saveInterviewSession,
} from '../lib/firestoreService';
import type {
  InterviewDifficulty,
  InterviewQuestionItem,
  InterviewSessionRecord,
  InterviewTurn,
  InterviewType,
} from '../types';

const INTERVIEW_TYPES: InterviewType[] = [
  'Mixed',
  'Technical',
  'Behavioral',
  'HR & Culture',
  'System Design',
];

const DIFFICULTIES: InterviewDifficulty[] = ['Fresher / Intern', 'Mid-Level', 'Senior'];

export function InterviewPrepView() {
  const { user, profile } = useAuth();
  const [role, setRole] = useState(profile?.preferredRoles?.[0] || 'Software Engineer');
  const [company, setCompany] = useState('');
  const [interviewType, setInterviewType] = useState<InterviewType>('Mixed');
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('Fresher / Intern');

  const [questions, setQuestions] = useState<InterviewQuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [pastSessions, setPastSessions] = useState<InterviewSessionRecord[]>([]);

  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void listInterviewSessions(user.uid).then(setPastSessions).catch(() => {});
  }, [user]);

  const startSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role.trim()) return;
    setError(null);
    setLoadingQuestions(true);
    try {
      const res = await postApi<{ questions: InterviewQuestionItem[] }>('/api/ai/interview-prep', {
        action: 'generate_questions',
        role: role.trim(),
        company: company.trim() || undefined,
        interviewType,
        difficulty,
        profile: profile || {},
      });
      setQuestions(res.questions || []);
      setCurrentIndex(0);
      setTurns([]);
      setSessionId(undefined);
      setAnswerText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate interview questions.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const submitAnswer = async () => {
    const q = questions[currentIndex];
    if (!q || !answerText.trim()) return;
    setError(null);
    setEvaluating(true);
    try {
      const evalRes = await postApi<{
        score: number;
        strengths: string[];
        improvements: string[];
        sampleStrongAnswer: string;
      }>('/api/ai/interview-prep', {
        action: 'evaluate_answer',
        role: role.trim(),
        company: company.trim() || undefined,
        interviewType,
        difficulty,
        question: q.question,
        answer: answerText.trim(),
      });

      const newTurn: InterviewTurn = {
        question: q.question,
        category: q.category,
        answer: answerText.trim(),
        score: evalRes.score,
        strengths: evalRes.strengths || [],
        improvements: evalRes.improvements || [],
        sampleStrongAnswer: evalRes.sampleStrongAnswer,
      };

      const nextTurns = [...turns, newTurn];
      setTurns(nextTurns);
      setAnswerText('');

      if (user) {
        const avg = Math.round(
          nextTurns.reduce((sum, t) => sum + t.score, 0) / nextTurns.length
        );
        const savedId = await saveInterviewSession(
          user.uid,
          {
            role: role.trim(),
            company: company.trim() || undefined,
            interviewType,
            difficulty,
            averageScore: avg,
            turns: nextTurns,
          },
          sessionId
        );
        if (!sessionId) {
          setSessionId(savedId);
          await logActivity(user.uid, {
            type: 'interview',
            title: `Started ${interviewType} mock interview`,
            description: `${role.trim()} (${difficulty})`,
          });
        }
        const refreshed = await listInterviewSessions(user.uid);
        setPastSessions(refreshed);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate answer.');
    } finally {
      setEvaluating(false);
    }
  };

  const currentQuestion = questions[currentIndex];
  const currentTurn = turns[currentIndex];

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          AI Interview Preparation Coach
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Rehearse technical, behavioral, and HR questions tailored to your target role and get structured answer feedback.
        </p>
      </div>

      {/* Session Configuration */}
      <form
        onSubmit={startSession}
        className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
      >
        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Target Role *</label>
          <input
            type="text"
            required
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="e.g., Backend Developer"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Company (Optional)</label>
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="e.g., Flipkart"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Interview Type</label>
          <select
            value={interviewType}
            onChange={(e) => setInterviewType(e.target.value as InterviewType)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {INTERVIEW_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Difficulty</label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as InterviewDifficulty)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
          <button
            type="submit"
            disabled={loadingQuestions}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {loadingQuestions ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <MessageSquareCode className="w-4 h-4" />
            )}
            {loadingQuestions ? 'Preparing Questions...' : 'Start Mock Round (5 Questions)'}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      {/* Active Question & Evaluation */}
      {currentQuestion && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-[#1E40AF] tabular-nums">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.category}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {questions.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-7 h-7 text-xs font-mono rounded-md border cursor-pointer tabular-nums ${
                    idx === currentIndex
                      ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                      : turns[idx]
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 leading-snug">
              {currentQuestion.question}
            </h2>
            <p className="text-xs text-slate-500 mt-2">
              Focus: {currentQuestion.whatInterviewersLookFor}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Tip: {currentQuestion.hint}
            </p>
          </div>

          {!currentTurn ? (
            <div className="space-y-3">
              <textarea
                rows={6}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Write your response using concrete examples, trade-offs, or STAR structure..."
                className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={evaluating || !answerText.trim()}
                  onClick={() => void submitAnswer()}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {evaluating ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {evaluating ? 'Evaluating Answer...' : 'Submit for AI Feedback'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5 pt-2">
              <div className="p-4 bg-[#F8F9FB] border border-slate-200 rounded-lg">
                <p className="text-xs font-medium text-slate-500 mb-1">Your Answer</p>
                <p className="text-sm text-slate-800 whitespace-pre-line">{currentTurn.answer}</p>
              </div>

              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="text-sm font-semibold text-slate-900">AI Coaching Evaluation</span>
                <span className="font-mono text-xl font-bold text-[#1E40AF] tabular-nums">
                  {currentTurn.score}/100
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div>
                  <h3 className="font-semibold text-emerald-800 mb-2">Strengths</h3>
                  <ul className="space-y-1.5 text-slate-700">
                    {currentTurn.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-amber-800 mb-2">What to Sharpen</h3>
                  <ul className="space-y-1.5 text-slate-700">
                    {currentTurn.improvements.map((s) => (
                      <li key={s}>· {s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-lg">
                <p className="text-xs font-semibold text-[#1E40AF] mb-1">
                  Sample High-Scoring Structure
                </p>
                <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line">
                  {currentTurn.sampleStrongAnswer}
                </p>
              </div>

              {currentIndex < questions.length - 1 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setCurrentIndex(currentIndex + 1)}
                    className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg cursor-pointer"
                  >
                    Next Question →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Past Practice Sessions */}
      {pastSessions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
            Past Mock Sessions
          </h3>
          <div className="divide-y divide-slate-100">
            {pastSessions.map((sess) => (
              <div key={sess.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-medium text-slate-900">
                    {sess.role} {sess.company ? `· ${sess.company}` : ''}
                  </p>
                  <p className="text-slate-500">
                    {sess.interviewType} · {sess.difficulty} · {sess.turns.length} answered
                  </p>
                </div>
                <span className="font-mono font-semibold text-[#1E40AF] tabular-nums">
                  {sess.averageScore !== undefined ? `${sess.averageScore}/100 avg` : 'In progress'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
