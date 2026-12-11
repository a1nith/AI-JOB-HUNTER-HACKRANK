import React, { useState } from 'react';
import { Calendar, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createApplication,
  deleteApplication,
  logActivity,
  updateApplication,
} from '../lib/firestoreService';
import type { ApplicationStage, JobApplicationRecord } from '../types';

const STAGES: { id: ApplicationStage; label: string; color: string }[] = [
  { id: 'saved', label: 'Saved', color: 'text-slate-700' },
  { id: 'applied', label: 'Applied', color: 'text-[#1E40AF]' },
  { id: 'assessment', label: 'Assessment', color: 'text-amber-700' },
  { id: 'interview', label: 'Interview', color: 'text-emerald-700' },
  { id: 'offer', label: 'Offer', color: 'text-emerald-800' },
  { id: 'rejected', label: 'Rejected', color: 'text-red-700' },
];

export function ApplicationTrackerView() {
  const { user, applications } = useAuth();
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [stageFilter, setStageFilter] = useState<'all' | ApplicationStage>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingApp, setEditingApp] = useState<JobApplicationRecord | null>(null);

  // Add Form state
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [status, setStatus] = useState<ApplicationStage>('applied');
  const [appliedDate, setAppliedDate] = useState(new Date().toISOString().slice(0, 10));
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !jobTitle.trim() || !company.trim()) return;
    setSaving(true);
    try {
      await createApplication(user.uid, {
        jobId: `manual-${Date.now()}`,
        jobTitle: jobTitle.trim(),
        company: company.trim(),
        location: location.trim() || undefined,
        employmentType,
        status,
        appliedDate: appliedDate || undefined,
        deadline: deadline || undefined,
        notes: notes.trim() || undefined,
      });
      await logActivity(user.uid, {
        type: 'application',
        title: `Tracked ${jobTitle.trim()}`,
        description: `${company.trim()} · Stage: ${status}`,
      });
      setJobTitle('');
      setCompany('');
      setLocation('');
      setNotes('');
      setDeadline('');
      setShowAddForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleStageChange = async (app: JobApplicationRecord, nextStage: ApplicationStage) => {
    if (!user || !app.id) return;
    await updateApplication(user.uid, app.id, {
      status: nextStage,
      appliedDate:
        nextStage === 'applied' && !app.appliedDate
          ? new Date().toISOString().slice(0, 10)
          : app.appliedDate,
    });
    await logActivity(user.uid, {
      type: 'application',
      title: `Moved ${app.jobTitle} to ${nextStage}`,
      description: app.company,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingApp?.id) return;
    await updateApplication(user.uid, editingApp.id, {
      status: editingApp.status,
      appliedDate: editingApp.appliedDate,
      interviewDate: editingApp.interviewDate,
      deadline: editingApp.deadline,
      notes: editingApp.notes,
    });
    setEditingApp(null);
  };

  const filtered =
    stageFilter === 'all'
      ? applications
      : applications.filter((a) => a.status === stageFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Application Tracker</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage applications across recruitment stages, interview dates, and follow-up notes.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'board' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Table
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Application
          </button>
        </div>
      </div>

      {/* Add Application Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Log New Application
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role Title *</label>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., SDE Intern"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company *</label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g., Razorpay"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru / Remote"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stage</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStage)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Applied Date</label>
              <input
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Referral contact, assessment link, or prep reminders..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] rounded-lg cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Application'}
            </button>
          </div>
        </form>
      )}

      {/* Stage Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setStageFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
            stageFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All ({applications.length})
        </button>
        {STAGES.map((st) => {
          const count = applications.filter((a) => a.status === st.id).length;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStageFilter(st.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer tabular-nums ${
                stageFilter === st.id
                  ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {applications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No applications tracked yet
          </h2>
          <p className="text-sm text-slate-600 mt-1 mb-5">
            Track roles directly from Job Discovery or log an external application manually.
          </p>
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] rounded-lg cursor-pointer"
          >
            Log First Application
          </button>
        </div>
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(stageFilter === 'all' ? STAGES : STAGES.filter((s) => s.id === stageFilter)).map(
            (stage) => {
              const items = filtered.filter((a) => a.status === stage.id);
              return (
                <div
                  key={stage.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <h3 className={`text-sm font-semibold ${stage.color}`}>{stage.label}</h3>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No applications</p>
                  ) : (
                    <div className="space-y-3">
                      {items.map((app) => (
                        <div
                          key={app.id}
                          className="border border-slate-200 rounded-lg p-3.5 bg-[#F8F9FB] space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {app.jobTitle}
                              </p>
                              <p className="text-xs text-slate-600 truncate">
                                {app.company} {app.location ? `· ${app.location}` : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => app.id && user && void deleteApplication(user.uid, app.id)}
                              title="Remove application"
                              className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {(app.appliedDate || app.interviewDate || app.deadline) && (
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 font-mono tabular-nums">
                              {app.appliedDate && <span>Applied: {app.appliedDate}</span>}
                              {app.interviewDate && (
                                <span className="text-emerald-700 inline-flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  Interview: {app.interviewDate}
                                </span>
                              )}
                              {app.deadline && <span>Due: {app.deadline}</span>}
                            </div>
                          )}

                          {app.notes && (
                            <p className="text-xs text-slate-600 line-clamp-2">{app.notes}</p>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <select
                              value={app.status}
                              onChange={(e) =>
                                void handleStageChange(app, e.target.value as ApplicationStage)
                              }
                              className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            >
                              {STAGES.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.label}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => setEditingApp({ ...app })}
                              className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
                            >
                              Edit details
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50">
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4">Applied</th>
                <th className="py-3 px-4">Interview</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-slate-900">{app.jobTitle}</td>
                  <td className="py-3 px-4 text-slate-600">{app.company}</td>
                  <td className="py-3 px-4">
                    <select
                      value={app.status}
                      onChange={(e) =>
                        void handleStageChange(app, e.target.value as ApplicationStage)
                      }
                      className="px-2.5 py-1 text-xs border border-slate-300 rounded bg-white"
                    >
                      {STAGES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                    {app.appliedDate || '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                    {app.interviewDate || '—'}
                  </td>
                  <td className="py-3 px-4 text-right space-x-3">
                    <button
                      type="button"
                      onClick={() => setEditingApp({ ...app })}
                      className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => app.id && user && void deleteApplication(user.uid, app.id)}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal */}
      {editingApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {editingApp.jobTitle} · {editingApp.company}
              </h3>
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Stage</label>
                <select
                  value={editingApp.status}
                  onChange={(e) =>
                    setEditingApp({ ...editingApp, status: e.target.value as ApplicationStage })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Applied Date</label>
                <input
                  type="date"
                  value={editingApp.appliedDate || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, appliedDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interview Date
                </label>
                <input
                  type="date"
                  value={editingApp.interviewDate || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, interviewDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Deadline</label>
                <input
                  type="date"
                  value={editingApp.deadline || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, deadline: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={4}
                value={editingApp.notes || ''}
                onChange={(e) => setEditingApp({ ...editingApp, notes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
