import React, { useState, useEffect, useMemo } from 'react';
import {
  Scale, Ruler, TrendingDown, ShieldCheck, Trash2, AlertCircle, Camera, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { SimpleLineChart } from '../components/SimpleCharts';

export default function WeightTracker() {
  const { profile, refreshProfile } = useAuth();
  const [weights, setWeights] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [weeklyTrend, setWeeklyTrend] = useState(null);
  const [chartView, setChartView] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];

  const [weightForm, setWeightForm] = useState({
    recordedDate: todayStr,
    weightKg: '',
    bodyFatPct: '',
    notes: '',
    photoConsent: false,
    photoDataUrl: ''
  });

  const [measForm, setMeasForm] = useState({
    recordedDate: todayStr,
    waistCm: '',
    chestCm: '',
    armCm: '',
    thighCm: '',
    hipCm: '',
    notes: ''
  });

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [wRes, mRes] = await Promise.all([api.getWeights(), api.getMeasurements()]);
      setWeights(wRes.weights || []);
      setWeeklyTrend(wRes.weeklyTrend || null);
      setMeasurements(mRes.measurements || []);
    } catch (err) {
      setError(err.message || 'Failed to load weight and measurement data.');
    } finally {
      setLoading(false);
    }
  }

  // Compute weekly averages and monthly averages for charts
  const chartPoints = useMemo(() => {
    if (chartView === 'daily') return weights.slice(-30);

    const grouped = {};
    weights.forEach(w => {
      const d = new Date(w.recordedDate);
      let key;
      if (chartView === 'weekly') {
        const jan1 = new Date(d.getFullYear(), 0, 1);
        const weekNum = Math.ceil((((d - jan1) / 86400000) + jan1.getDay() + 1) / 7);
        key = `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
      } else {
        key = w.recordedDate.slice(0, 7);
      }
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(Number(w.weightKg));
    });

    return Object.entries(grouped).map(([label, vals]) => ({
      recordedDate: label,
      weightKg: Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10
    }));
  }, [weights, chartView]);

  const handlePhotoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('Please choose an image smaller than 1 MB for private storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setWeightForm(prev => ({ ...prev, photoDataUrl: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const handleAddWeight = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    if (weightForm.photoDataUrl && !weightForm.photoConsent) {
      setError('Please confirm explicit consent before uploading a progress photo.');
      return;
    }
    try {
      const res = await api.addWeight({
        recordedDate: weightForm.recordedDate,
        weightKg: Number(weightForm.weightKg),
        bodyFatPct: weightForm.bodyFatPct ? Number(weightForm.bodyFatPct) : null,
        notes: weightForm.notes,
        photoConsent: weightForm.photoConsent,
        photoDataUrl: weightForm.photoConsent ? weightForm.photoDataUrl : null
      });
      setWeights(res.weights || []);
      setWeightForm(prev => ({ ...prev, weightKg: '', bodyFatPct: '', notes: '', photoDataUrl: '' }));
      setStatusMsg('Weight entry saved! Multi-day trend updated.');
      await refreshProfile();
      const wRes = await api.getWeights();
      setWeeklyTrend(wRes.weeklyTrend || null);
    } catch (err) {
      setError(err.message || 'Could not save weight entry.');
    }
  };

  const handleDeleteWeight = async (id) => {
    try {
      const res = await api.deleteWeight(id);
      setWeights(res.weights || []);
    } catch (err) {
      setError(err.message || 'Failed to delete entry.');
    }
  };

  const handleAddMeasurement = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      const res = await api.addMeasurement(measForm);
      setMeasurements(res.measurements || []);
      setMeasForm({ recordedDate: todayStr, waistCm: '', chestCm: '', armCm: '', thighCm: '', hipCm: '', notes: '' });
      setStatusMsg('Body measurements logged!');
    } catch (err) {
      setError(err.message || 'Could not save body measurements.');
    }
  };

  const latestWeight = weights[weights.length - 1]?.weightKg ?? profile?.currentWeightKg;
  const firstWeight = weights[0]?.weightKg;
  const targetWeight = profile?.targetWeightKg;
  const latestMeas = measurements[measurements.length - 1];
  const prevMeas = measurements.length >= 2 ? measurements[measurements.length - 2] : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Trend-First Body Analytics
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Body Weight & Measurements
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1 max-w-2xl">
              Evaluate 7-day and monthly averages rather than reacting to single-day water fluctuations.
            </p>
          </div>

          <div className="px-4 py-3 rounded-2xl glass-dark text-right">
            <span className="text-[10px] uppercase font-bold text-[#94A3B8] block">Latest vs Target</span>
            <span className="text-xl font-black text-white">
              {latestWeight ?? '--'} kg
              {targetWeight ? <span className="text-xs text-[#FCD34D] ml-1.5">→ {targetWeight} kg</span> : null}
            </span>
          </div>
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

      {/* Trend Chart + Summary Cards */}
      <div className="calm-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-[#172554] flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-[#6D28D9]" />
              <span>Weight Trend Visualization</span>
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              {weeklyTrend?.note || 'Log morning weigh-ins consistently to compute multi-day trends.'}
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-full self-start">
            {['daily', 'weekly', 'monthly'].map(mode => (
              <button
                key={mode}
                onClick={() => setChartView(mode)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                  chartView === mode ? 'bg-[#6D28D9] text-white' : 'text-[#475569]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <SimpleLineChart
          points={chartPoints}
          valueKey="weightKg"
          labelKey="recordedDate"
          unit="kg"
          targetValue={targetWeight}
          emptyMessage="Add at least 1–2 weigh-ins below to build your weight trend chart."
        />

        {firstWeight != null && latestWeight != null && weights.length >= 2 && (
          <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
              <span className="text-[#64748B] block">Starting Logged</span>
              <strong className="text-sm text-[#172554]">{firstWeight} kg</strong>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
              <span className="text-[#64748B] block">Overall Change</span>
              <strong className="text-sm text-[#172554]">
                {(latestWeight - firstWeight) > 0 ? '+' : ''}{(latestWeight - firstWeight).toFixed(1)} kg
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
              <span className="text-[#64748B] block">To Target</span>
              <strong className="text-sm text-[#6D28D9]">
                {targetWeight ? `${(targetWeight - latestWeight).toFixed(1)} kg` : 'No target set'}
              </strong>
            </div>
          </div>
        )}
      </div>

      {/* Forms: Log Weight (Left) + Log Measurements (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddWeight} className="calm-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#172554] font-black text-base">
            <Scale className="w-5 h-5 text-[#6D28D9]" />
            <span>Update Body Weight</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#475569] mb-1">Date</label>
              <input
                type="date"
                required
                value={weightForm.recordedDate}
                onChange={(e) => setWeightForm({ ...weightForm, recordedDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#475569] mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min="30"
                max="300"
                required
                placeholder="70.5"
                value={weightForm.weightKg}
                onChange={(e) => setWeightForm({ ...weightForm, weightKg: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#475569] mb-1">Body Fat % (opt)</label>
              <input
                type="number"
                step="0.1"
                min="3"
                max="65"
                placeholder="Optional"
                value={weightForm.bodyFatPct}
                onChange={(e) => setWeightForm({ ...weightForm, bodyFatPct: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
              />
            </div>
          </div>

          <input
            type="text"
            placeholder="Optional notes (e.g., morning fasted weigh-in)"
            value={weightForm.notes}
            onChange={(e) => setWeightForm({ ...weightForm, notes: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
          />

          {/* Explicit Consent-Gated Progress Photo */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] space-y-2 text-xs">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={weightForm.photoConsent}
                onChange={(e) => setWeightForm({
                  ...weightForm,
                  photoConsent: e.target.checked,
                  photoDataUrl: e.target.checked ? weightForm.photoDataUrl : ''
                })}
                className="mt-0.5"
              />
              <span className="text-[#172554]">
                <strong>Explicit Consent for Progress Photo (Optional):</strong> Store a private progress photo inside my isolated account.
              </span>
            </label>
            {weightForm.photoConsent && (
              <div className="flex items-center gap-3 pt-1">
                <label className="px-3 py-1.5 rounded-full bg-[#EDE9FE] text-[#6D28D9] font-bold cursor-pointer inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Choose Photo (&lt; 1 MB)</span>
                  <input type="file" accept="image/*" onChange={handlePhotoFile} className="hidden" />
                </label>
                {weightForm.photoDataUrl && <span className="text-[#16A34A] font-bold">Photo ready</span>}
              </div>
            )}
          </div>

          <button type="submit" className="w-full py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold">
            Save Weight Entry
          </button>
        </form>

        <form onSubmit={handleAddMeasurement} className="calm-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#172554] font-black text-base">
            <Ruler className="w-5 h-5 text-[#D97706]" />
            <span>Log Body Measurements (cm)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-[#475569] mb-1">Date</label>
              <input
                type="date"
                value={measForm.recordedDate}
                onChange={(e) => setMeasForm({ ...measForm, recordedDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Waist (cm)</label>
              <input
                type="number"
                step="0.1"
                placeholder="80"
                value={measForm.waistCm}
                onChange={(e) => setMeasForm({ ...measForm, waistCm: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Chest (cm)</label>
              <input
                type="number"
                step="0.1"
                placeholder="98"
                value={measForm.chestCm}
                onChange={(e) => setMeasForm({ ...measForm, chestCm: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Arm (cm)</label>
              <input
                type="number"
                step="0.1"
                placeholder="34"
                value={measForm.armCm}
                onChange={(e) => setMeasForm({ ...measForm, armCm: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Thigh (cm)</label>
              <input
                type="number"
                step="0.1"
                placeholder="56"
                value={measForm.thighCm}
                onChange={(e) => setMeasForm({ ...measForm, thighCm: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Hip (cm)</label>
              <input
                type="number"
                step="0.1"
                placeholder="95"
                value={measForm.hipCm}
                onChange={(e) => setMeasForm({ ...measForm, hipCm: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
          </div>

          {latestMeas && (
            <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs space-y-1">
              <strong className="text-[#172554] block">Latest Measurement Comparison ({latestMeas.recordedDate})</strong>
              <div className="flex flex-wrap gap-3 text-[#475569]">
                {['waistCm', 'chestCm', 'armCm', 'thighCm', 'hipCm'].map(key => {
                  const val = latestMeas[key];
                  if (val == null) return null;
                  const prevVal = prevMeas?.[key];
                  const diff = prevVal != null ? (val - prevVal).toFixed(1) : null;
                  return (
                    <span key={key} className="font-semibold">
                      {key.replace('Cm', '')}: <strong className="text-[#172554]">{val}cm</strong>
                      {diff !== null ? ` (${Number(diff) > 0 ? `+${diff}` : diff})` : ''}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <button type="submit" className="w-full py-2.5 rounded-full bg-[#172554] hover:bg-[#0F172A] text-white text-xs font-extrabold">
            Save Measurements
          </button>
        </form>
      </div>

      {/* Recent Weight History Table */}
      <div className="calm-card p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-black text-[#172554]">Weight History Log</h3>
          <span className="text-[11px] text-[#64748B] flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" /> Private to your account
          </span>
        </div>

        {loading ? (
          <p className="text-xs text-[#64748B]">Loading weigh-ins...</p>
        ) : weights.length === 0 ? (
          <p className="text-xs text-[#64748B]">No weight entries logged yet.</p>
        ) : (
          <div className="space-y-2">
            {[...weights].reverse().slice(0, 12).map(w => (
              <div key={w.id} className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-[#475569]">{w.recordedDate}</span>
                  <span className="font-black text-[#172554]">{w.weightKg} kg</span>
                  {w.bodyFatPct != null && <span className="text-[#6D28D9] font-semibold">{w.bodyFatPct}% BF</span>}
                  {w.notes && <span className="text-[#64748B] hidden sm:inline">— {w.notes}</span>}
                  {w.photoDataUrl && (
                    <img src={w.photoDataUrl} alt="Progress" className="w-8 h-8 rounded-lg object-cover border border-[#DCE3F0]" />
                  )}
                </div>
                <button
                  onClick={() => handleDeleteWeight(w.id)}
                  className="p-1.5 rounded-full text-[#94A3B8] hover:text-[#B91C1C]"
                  title="Delete entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
