import React, { useState, useEffect, useMemo } from 'react';
import {
  Footprints, Upload, Clock, Flame, CheckCircle2, AlertCircle, Info, Gauge
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { SimpleBarChart } from '../components/SimpleCharts';

export default function WalkingTracker() {
  useAuth();
  const [activities, setActivities] = useState([]);
  const [reportView, setReportView] = useState('weekly'); // 'daily' | 'weekly' | 'monthly'
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    activityDate: todayStr,
    steps: '',
    distanceKm: '',
    durationMin: '',
    dailyStepGoal: 8000,
    notes: ''
  });

  useEffect(() => {
    loadActivities();
  }, []);

  async function loadActivities() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getActivities();
      setActivities(res.activities || []);
    } catch (err) {
      setError(err.message || 'Failed to load activity logs.');
    } finally {
      setLoading(false);
    }
  }

  const chartBars = useMemo(() => {
    const sorted = [...activities].sort((a, b) => a.activityDate.localeCompare(b.activityDate));
    if (reportView === 'daily') {
      return sorted.slice(-10).map(a => ({ label: a.activityDate.slice(5), steps: a.steps }));
    }
    if (reportView === 'weekly') {
      const map = {};
      activities.forEach(a => { map[a.activityDate] = a.steps; });
      const out = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const iso = d.toISOString().split('T')[0];
        out.push({ label: d.toLocaleDateString('en-US', { weekday: 'short' }), steps: map[iso] || 0 });
      }
      return out;
    }
    // monthly aggregation
    const byMonth = {};
    sorted.forEach(a => {
      const m = a.activityDate.slice(0, 7);
      byMonth[m] = (byMonth[m] || 0) + Number(a.steps || 0);
    });
    return Object.entries(byMonth).map(([m, steps]) => ({ label: m, steps }));
  }, [activities, reportView]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      const res = await api.saveActivity({
        activityDate: form.activityDate,
        steps: Number(form.steps || 0),
        distanceKm: form.distanceKm !== '' ? Number(form.distanceKm) : null,
        durationMin: form.durationMin !== '' ? Number(form.durationMin) : null,
        dailyStepGoal: Number(form.dailyStepGoal || 8000),
        source: 'manual',
        notes: form.notes
      });
      setActivities(res.activities || []);
      setStatusMsg('Walking & activity entry saved!');
      setForm(prev => ({ ...prev, steps: '', distanceKm: '', durationMin: '', notes: '' }));
    } catch (err) {
      setError(err.message || 'Could not save activity entry.');
    }
  };

  // Supported CSV/JSON health export import (no fake background step claims!)
  const handleHealthFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setStatusMsg('');
    try {
      const text = await file.text();
      let importedCount = 0;
      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of list.slice(0, 30)) {
          if (item.steps != null) {
            await api.saveActivity({
              activityDate: item.date || item.activityDate || todayStr,
              steps: Number(item.steps),
              distanceKm: item.distanceKm ?? null,
              durationMin: item.durationMin ?? null,
              source: 'health_import'
            });
            importedCount++;
          }
        }
      } else {
        const lines = text.split(/\r?\n/).filter(Boolean);
        for (const line of lines.slice(0, 31)) {
          const [dateCol, stepsCol] = line.split(',').map(s => s.trim());
          if (/^\d{4}-\d{2}-\d{2}$/.test(dateCol) && !Number.isNaN(Number(stepsCol))) {
            await api.saveActivity({
              activityDate: dateCol,
              steps: Number(stepsCol),
              source: 'health_import'
            });
            importedCount++;
          }
        }
      }
      if (importedCount === 0) {
        setError('No valid step records found. Expected JSON ([{date, steps}]) or CSV (YYYY-MM-DD,steps).');
      } else {
        await loadActivities();
        setStatusMsg(`Imported ${importedCount} day(s) of supported health step data.`);
      }
    } catch {
      setError('Could not parse health export file.');
    }
  };

  const todayEntry = activities.find(a => a.activityDate === todayStr);
  const weeklySteps = activities
    .filter(a => (Date.now() - new Date(a.activityDate).getTime()) <= 7 * 86400000)
    .reduce((s, a) => s + Number(a.steps || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D97706] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Daily Steps & Cardio Habit
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Walking & Activity Tracker
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1 max-w-2xl">
              Track daily steps, distance, duration, average pace, and estimated walking calories across daily, weekly, and monthly views.
            </p>
          </div>
          <div className="px-4 py-3 rounded-2xl glass-dark text-right">
            <span className="text-[10px] uppercase font-bold text-[#94A3B8] block">Today’s Steps</span>
            <span className="text-2xl font-black text-white">
              {(todayEntry?.steps || 0).toLocaleString()}
            </span>
            <span className="text-[11px] text-[#FCD34D] block">
              7-day total: {weeklySteps.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Honest Device Sensor Disclosure */}
      <div className="p-4 rounded-2xl bg-[#EEF2F9] border border-[#CBD5E1] text-xs text-[#172554] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
        <div>
          <strong>Data Source Transparency:</strong> Standard web browsers cannot read background hardware pedometers automatically. Log your steps manually below or import an exported JSON/CSV file from your phone/watch health app (`YYYY-MM-DD,steps`).
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Entry Form + File Import */}
        <form onSubmit={handleSave} className="lg:col-span-5 calm-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[#172554] flex items-center gap-2">
              <Footprints className="w-5 h-5 text-[#D97706]" />
              <span>Log Walking Activity</span>
            </h2>
            <label className="px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] hover:border-[#6D28D9] text-[11px] font-bold text-[#172554] cursor-pointer inline-flex items-center gap-1">
              <Upload className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Import CSV/JSON</span>
              <input type="file" accept=".json,.csv,.txt" onChange={handleHealthFileImport} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-[#475569] mb-1">Date</label>
              <input
                type="date"
                required
                value={form.activityDate}
                onChange={(e) => setForm({ ...form, activityDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Steps</label>
              <input
                type="number"
                min="0"
                max="100000"
                required
                placeholder="8500"
                value={form.steps}
                onChange={(e) => setForm({ ...form, steps: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Distance (km, auto if blank)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Auto from steps"
                value={form.distanceKm}
                onChange={(e) => setForm({ ...form, distanceKm: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Duration (min, auto if blank)</label>
              <input
                type="number"
                min="0"
                placeholder="Auto from steps"
                value={form.durationMin}
                onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-[#475569] mb-1">Daily Step Goal</label>
              <input
                type="number"
                min="1000"
                max="50000"
                step="500"
                value={form.dailyStepGoal}
                onChange={(e) => setForm({ ...form, dailyStepGoal: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Notes (opt)</label>
              <input
                type="text"
                placeholder="Evening walk"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
          </div>

          <button type="submit" className="w-full py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold">
            Save Activity
          </button>
        </form>

        {/* Chart & Metrics */}
        <div className="lg:col-span-7 space-y-5">
          <div className="calm-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-black text-[#172554]">Activity Reports ({reportView})</h2>
              <div className="flex gap-1 bg-[#F1F5F9] p-1 rounded-full">
                {['daily', 'weekly', 'monthly'].map(mode => (
                  <button
                    key={mode}
                    onClick={() => setReportView(mode)}
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                      reportView === mode ? 'bg-[#D97706] text-white' : 'text-[#475569]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <SimpleBarChart
              bars={chartBars}
              valueKey="steps"
              labelKey="label"
              color="#D97706"
              goalValue={form.dailyStepGoal}
              emptyMessage="Log daily steps to view your daily, weekly, and monthly walking activity."
            />
          </div>

          {/* Activity History List */}
          <div className="calm-card p-6">
            <h3 className="text-sm font-black text-[#172554] mb-3">Recent Logged Activity</h3>
            {loading ? (
              <p className="text-xs text-[#64748B]">Loading activity...</p>
            ) : activities.length === 0 ? (
              <p className="text-xs text-[#64748B]">No walking sessions recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {activities.slice(0, 10).map(a => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                    <div>
                      <span className="font-mono font-bold text-[#475569] mr-2">{a.activityDate}</span>
                      <strong className="text-[#172554]">{Number(a.steps).toLocaleString()} steps</strong>
                      <span className="text-[#64748B] ml-2">({a.source})</span>
                    </div>
                    <div className="flex items-center gap-3 text-[#475569]">
                      <span>{a.distanceKm} km</span>
                      <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {a.durationMin}m</span>
                      {a.paceMinPerKm && (
                        <span className="inline-flex items-center gap-1"><Gauge className="w-3 h-3" /> {a.paceMinPerKm} min/km</span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[#B91C1C] font-bold">
                        <Flame className="w-3 h-3" /> ~{a.caloriesEst} kcal
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
