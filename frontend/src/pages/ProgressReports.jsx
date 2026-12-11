import React, { useState, useEffect } from 'react';
import {
  FileText, Calendar, Trophy, Activity, Utensils, HeartPulse,
  CheckCircle2, AlertCircle, Sparkles, ArrowRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { SimpleLineChart } from '../components/SimpleCharts';

export default function ProgressReports({ onNavigate }) {
  const { profile, refreshProfile } = useAuth();
  const [tab, setTab] = useState('daily'); // 'daily' | 'analytics'
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailyReport, setDailyReport] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applyingAdj, setApplyingAdj] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadReports();
  }, [reportDate]);

  async function loadReports() {
    setLoading(true);
    setError('');
    try {
      const [dRes, aRes] = await Promise.all([
        api.getDailyReport(reportDate),
        api.getAnalytics()
      ]);
      setDailyReport(dRes.report);
      setAnalytics(aRes.analytics);
    } catch (err) {
      setError(err.message || 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }

  const handleConfirmAdjustment = async () => {
    if (!analytics?.proposedAdjustment) return;
    setApplyingAdj(true);
    setError('');
    setStatusMsg('');
    try {
      await api.applyPlanAdjustment({
        confirmed: true,
        nextDaysPerWeek: analytics.proposedAdjustment.nextDaysPerWeek
      });
      await refreshProfile();
      await loadReports();
      setStatusMsg('Confirmed! Your workout plan has been updated based on your logged performance.');
    } catch (err) {
      setError(err.message || 'Could not apply plan adjustment.');
    } finally {
      setApplyingAdj(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Evidence-Based Analytics
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Daily AI & Weekly Progress Reports
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
              Synthesized strictly from your logged workouts, steps, nutrition, sleep, and multi-day weight trends.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <input
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="px-3.5 py-2 rounded-full bg-white text-[#172554] text-xs font-bold"
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setTab('daily')}
          className={`px-5 py-2.5 rounded-full text-xs font-extrabold transition-all ${
            tab === 'daily' ? 'bg-[#6D28D9] text-white shadow-md' : 'bg-white border border-[#DCE3F0] text-[#172554]'
          }`}
        >
          Daily AI Fitness Report
        </button>
        <button
          onClick={() => setTab('analytics')}
          className={`px-5 py-2.5 rounded-full text-xs font-extrabold transition-all ${
            tab === 'analytics' ? 'bg-[#172554] text-white shadow-md' : 'bg-white border border-[#DCE3F0] text-[#172554]'
          }`}
        >
          Weekly & Monthly Progress Analysis
        </button>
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

      {loading ? (
        <div className="calm-card p-10 text-center text-xs text-[#64748B]">Generating reports from your database logs...</div>
      ) : tab === 'daily' && dailyReport ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Today's Workout Summary & 2. Exercises Completed & 3. Volume */}
          <div className="calm-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#172554] font-black text-base">
              <FileText className="w-5 h-5 text-[#6D28D9]" />
              <span>1–3. Workout Summary, Exercises & Volume</span>
            </div>
            <p className="text-sm font-bold text-[#172554]">{dailyReport.workoutSummary.statusText}</p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
                <span className="text-[10px] font-bold uppercase text-[#64748B] block">Sessions</span>
                <span className="text-xl font-black text-[#172554]">{dailyReport.workoutSummary.sessionsCompleted}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
                <span className="text-[10px] font-bold uppercase text-[#64748B] block">Total Reps</span>
                <span className="text-xl font-black text-[#172554]">{dailyReport.workoutSummary.totalReps}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
                <span className="text-[10px] font-bold uppercase text-[#64748B] block">Volume</span>
                <span className="text-xl font-black text-[#6D28D9]">{dailyReport.totalTrainingVolumeKg} kg</span>
              </div>
            </div>
            <div>
              <span className="text-xs font-bold text-[#475569] block mb-1.5">Exercises Completed:</span>
              {dailyReport.exercisesCompleted.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No exercises completed on {dailyReport.date}.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {dailyReport.exercisesCompleted.map((name, i) => (
                    <span key={i} className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 4. Daily Activity & 5. Nutrition Summary */}
          <div className="calm-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#172554] font-black text-base">
              <Activity className="w-5 h-5 text-[#D97706]" />
              <span>4–5. Daily Activity & Nutrition Summary</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs space-y-1">
              <strong className="text-[#172554] block">Walking & Steps ({dailyReport.activitySummary.source})</strong>
              <p className="text-[#475569]">
                {dailyReport.activitySummary.steps.toLocaleString()} / {dailyReport.activitySummary.stepGoal.toLocaleString()} steps •{' '}
                {dailyReport.activitySummary.distanceKm} km • {dailyReport.activitySummary.durationMin} min • ~{dailyReport.activitySummary.caloriesEst} kcal est.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs space-y-1">
              <strong className="text-[#172554] flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-[#B91C1C]" /> Nutrition & Water (Estimated)
              </strong>
              <p className="text-[#475569]">
                {dailyReport.nutritionSummary.calories} / {dailyReport.nutritionSummary.calorieTarget} kcal •{' '}
                Protein {dailyReport.nutritionSummary.proteinG}g / {dailyReport.nutritionSummary.proteinTargetG}g •{' '}
                Carbs {dailyReport.nutritionSummary.carbsG}g • Fat {dailyReport.nutritionSummary.fatG}g
              </p>
              <p className="text-[#0284C7] font-semibold">
                Hydration: {dailyReport.nutritionSummary.waterMl} / {dailyReport.nutritionSummary.waterTargetMl} ml
              </p>
            </div>
          </div>

          {/* 6. Progress Observations */}
          <div className="calm-card p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#172554] font-black text-base">
              <Sparkles className="w-5 h-5 text-[#6D28D9]" />
              <span>6. Progress Observations</span>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#475569]">
              {dailyReport.progressObservations.map((obs, i) => <li key={i}>{obs}</li>)}
            </ul>
          </div>

          {/* 7. Recovery Recommendations & 8. Tomorrow's Suggested Activities */}
          <div className="calm-card p-6 space-y-4">
            <div>
              <div className="flex items-center gap-2 text-[#172554] font-black text-base mb-2">
                <HeartPulse className="w-5 h-5 text-[#B91C1C]" />
                <span>7. Recovery Recommendations</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[#475569]">
                {dailyReport.recoveryRecommendations.map((rec, i) => <li key={i}>{rec}</li>)}
              </ul>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0]">
              <h4 className="text-xs font-extrabold uppercase text-[#6D28D9] mb-1.5">
                8. Tomorrow’s Suggested Activities
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[#172554] font-medium">
                {dailyReport.tomorrowSuggestedActivities.map((sug, i) => <li key={i}>{sug}</li>)}
              </ul>
            </div>
          </div>
        </div>
      ) : tab === 'analytics' && analytics ? (
        <div className="space-y-6">
          {/* Weekly & Monthly KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="calm-card p-5">
              <span className="text-[10px] font-bold uppercase text-[#64748B]">Weekly Consistency</span>
              <div className="text-2xl font-black text-[#16A34A] mt-1">{analytics.weekly.consistencyPct}%</div>
              <span className="text-xs text-[#475569]">
                {analytics.weekly.sessionsCompleted} / {analytics.weekly.plannedSessions} workouts ({analytics.weekly.missedWorkouts} missed)
              </span>
            </div>
            <div className="calm-card p-5">
              <span className="text-[10px] font-bold uppercase text-[#64748B]">Exercise Completion</span>
              <div className="text-2xl font-black text-[#172554] mt-1">{analytics.exerciseCompletionRatePct}%</div>
              <span className="text-xs text-[#475569]">Logged exercises completed</span>
            </div>
            <div className="calm-card p-5">
              <span className="text-[10px] font-bold uppercase text-[#64748B]">30-Day Volume</span>
              <div className="text-2xl font-black text-[#6D28D9] mt-1">{analytics.monthly.totalVolumeKg} kg</div>
              <span className="text-xs text-[#475569]">{analytics.monthly.sessionsCompleted} sessions in 30 days</span>
            </div>
            <div className="calm-card p-5">
              <span className="text-[10px] font-bold uppercase text-[#64748B]">Nutrition Adherence</span>
              <div className="text-2xl font-black text-[#D97706] mt-1">
                {analytics.nutritionAdherencePct != null ? `${analytics.nutritionAdherencePct}%` : '--'}
              </div>
              <span className="text-xs text-[#475569]">
                {analytics.weekly.avgDailySteps.toLocaleString()} avg daily steps (7d)
              </span>
            </div>
          </div>

          {/* Plan Adjustment Confirmation Card */}
          {analytics.proposedAdjustment && (
            <div className="calm-card p-6 border-2 border-[#6D28D9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-black uppercase text-[#6D28D9]">Suggested Next-Week Adjustment (Confirmation Required)</span>
                <h3 className="text-lg font-black text-[#172554] mt-0.5">{analytics.proposedAdjustment.title}</h3>
                <p className="text-xs text-[#475569] mt-1">{analytics.proposedAdjustment.reason}</p>
              </div>
              <button
                onClick={handleConfirmAdjustment}
                disabled={applyingAdj}
                className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0 disabled:opacity-60"
              >
                <span>{applyingAdj ? 'Updating Plan...' : 'Confirm & Adjust Plan'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Weight Trend + Personal Records */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 calm-card p-6">
              <h3 className="text-base font-black text-[#172554] mb-1">30-Day Weight Trend</h3>
              <p className="text-xs text-[#64748B] mb-3">{analytics.weightTrend?.note}</p>
              <SimpleLineChart
                points={analytics.weightPoints || []}
                valueKey="weightKg"
                labelKey="recordedDate"
                unit="kg"
                targetValue={profile?.targetWeightKg}
              />
            </div>

            <div className="lg:col-span-5 calm-card p-6 space-y-4">
              <div>
                <h3 className="text-base font-black text-[#172554] flex items-center gap-2 mb-2">
                  <Trophy className="w-4 h-4 text-[#D97706]" />
                  <span>Personal Records</span>
                </h3>
                {analytics.personalRecords.length === 0 ? (
                  <p className="text-xs text-[#64748B]">Complete exercises in Active Workout to log your personal records.</p>
                ) : (
                  <div className="space-y-2">
                    {analytics.personalRecords.map((pr, i) => (
                      <div key={i} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8FAFC] text-xs">
                        <strong className="text-[#172554]">{pr.exerciseName}</strong>
                        <span className="font-bold text-[#D97706]">
                          {pr.maxWeightKg > 0 ? `${pr.maxWeightKg} kg` : `${pr.totalReps} reps`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] text-xs">
                <strong className="text-[#172554] block mb-1">Recovery Pattern</strong>
                <p className="text-[#475569]">{analytics.recoveryPattern}</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
