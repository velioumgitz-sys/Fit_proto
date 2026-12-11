import React, { useState, useEffect } from 'react';
import {
  Target, Scale, Flame, Footprints, Dumbbell, Bot, ArrowRight,
  Calendar, Sparkles, BookOpen, CheckCircle2, AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { SimpleLineChart, SimpleBarChart } from '../components/SimpleCharts';

export default function Dashboard({ onNavigate, onStartPlannedDay }) {
  const { user, profile, metrics } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activePlan, setActivePlan] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [weights, setWeights] = useState([]);
  const [activities, setActivities] = useState([]);
  const [nutritionToday, setNutritionToday] = useState({ logs: [], water: { mlTotal: 0, targetMl: 2500 } });
  const [analytics, setAnalytics] = useState(null);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    let mounted = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [planRes, sessRes, weightRes, actRes, nutRes, anaRes] = await Promise.all([
          api.getActivePlan(),
          api.getSessions(),
          api.getWeights(),
          api.getActivities(),
          api.getNutritionLogs(todayStr),
          api.getAnalytics()
        ]);
        if (!mounted) return;
        setActivePlan(planRes.plan);
        setSessions(sessRes.sessions || []);
        setWeights(weightRes.weights || []);
        setActivities(actRes.activities || []);
        setNutritionToday(nutRes);
        setAnalytics(anaRes.analytics);
      } catch (err) {
        if (mounted) setError(err.message || 'Failed to load dashboard data.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadDashboard();
    return () => { mounted = false; };
  }, [todayStr]);

  const todayActivity = activities.find(a => a.activityDate === todayStr) || { steps: 0, dailyStepGoal: 8000 };
  const todayCalories = (nutritionToday.logs || []).reduce((s, l) => s + Number(l.calories || 0), 0);
  const todayProtein = (nutritionToday.logs || []).reduce((s, l) => s + Number(l.proteinG || 0), 0);
  const calTarget = metrics?.recommended?.calories || 2000;
  const proteinTarget = metrics?.recommended?.proteinG || 110;

  // Next uncompleted planned day, or day 1
  const nextPlanDay = activePlan?.days?.find(d => d.exercises?.some(e => !e.completed)) || activePlan?.days?.[0] || null;

  // Last 7 days steps for activity bar chart
  const last7Bars = (() => {
    const map = {};
    activities.forEach(a => { map[a.activityDate] = a.steps; });
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      out.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        steps: map[iso] || 0
      });
    }
    return out;
  })();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-6">

      {/* Onboarding Prompt if incomplete */}
      {profile && !profile.onboardingCompleted && (
        <div className="p-4 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#172554]">
            <strong className="block font-extrabold">Complete your Fitness Profile Onboarding</strong>
            <span>Tell us your height, weight, equipment, and goals to unlock personalized plans and accurate calorie calculations.</span>
          </div>
          <button
            onClick={() => onNavigate('profile')}
            className="px-4 py-2 rounded-full bg-[#172554] text-white text-xs font-bold shrink-0"
          >
            Complete Profile →
          </button>
        </div>
      )}

      {/* Welcome Hero Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-7 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Personal Training Command Center
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Welcome back, {user?.name || 'Athlete'}
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
              Primary Goal: <strong className="text-white">{profile?.primaryGoal || 'General fitness'}</strong> •{' '}
              Level: <strong className="text-white">{profile?.experience || 'Beginner'}</strong> •{' '}
              Location: <strong className="text-white">{profile?.workoutLocation || 'Home'}</strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('exercises')}
              className="px-4 py-2.5 rounded-full glass-dark hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#FCD34D]" />
              <span>Exercise Library</span>
            </button>
            <button
              onClick={() => onNavigate('assistant')}
              className="px-4 py-2.5 rounded-full glass-dark hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>AI Assistant</span>
            </button>
            <button
              onClick={() => nextPlanDay ? onStartPlannedDay(activePlan, nextPlanDay) : onNavigate('planner')}
              className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{nextPlanDay ? `Start ${nextPlanDay.dayName}` : 'Build Workout Plan'}</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="calm-card p-5 h-28 animate-pulse bg-white/60" />
          ))}
        </div>
      ) : (
        <>
          {/* Top KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div onClick={() => onNavigate('weight')} className="calm-card p-5 cursor-pointer">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase text-[#64748B]">Current / Target Weight</span>
                <Scale className="w-4 h-4 text-[#6D28D9]" />
              </div>
              <div className="text-2xl font-black text-[#172554]">
                {profile?.currentWeightKg ?? '--'} <span className="text-xs font-semibold text-[#64748B]">kg</span>
              </div>
              <span className="text-xs text-[#475569] mt-1 block">
                Target: {profile?.targetWeightKg ? `${profile.targetWeightKg} kg` : 'Not set'}
              </span>
            </div>

            <div onClick={() => onNavigate('walking')} className="calm-card p-5 cursor-pointer">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase text-[#64748B]">Daily Steps</span>
                <Footprints className="w-4 h-4 text-[#D97706]" />
              </div>
              <div className="text-2xl font-black text-[#172554]">
                {Number(todayActivity.steps || 0).toLocaleString()}
              </div>
              <span className="text-xs text-[#475569] mt-1 block">
                Goal: {Number(todayActivity.dailyStepGoal || 8000).toLocaleString()} steps
              </span>
            </div>

            <div onClick={() => onNavigate('nutrition')} className="calm-card p-5 cursor-pointer">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase text-[#64748B]">Calories & Protein</span>
                <Flame className="w-4 h-4 text-[#B91C1C]" />
              </div>
              <div className="text-2xl font-black text-[#172554]">
                {Math.round(todayCalories)} <span className="text-xs font-semibold text-[#64748B]">/ {calTarget} kcal</span>
              </div>
              <span className="text-xs text-[#475569] mt-1 block">
                Protein: {Math.round(todayProtein)}g / {proteinTarget}g (est.)
              </span>
            </div>

            <div onClick={() => onNavigate('reports')} className="calm-card p-5 cursor-pointer">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase text-[#64748B]">Weekly Consistency</span>
                <Target className="w-4 h-4 text-[#16A34A]" />
              </div>
              <div className="text-2xl font-black text-[#16A34A]">
                {analytics?.weekly?.sessionsCompleted ?? 0} / {analytics?.weekly?.plannedSessions ?? (profile?.daysPerWeek || 3)}
              </div>
              <span className="text-xs text-[#475569] mt-1 block">
                {analytics?.weekly?.consistencyPct ?? 0}% completed this week
              </span>
            </div>
          </div>

          {/* Today's Workout + Quick Progress Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 calm-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-5 h-5 text-[#6D28D9]" />
                    <h2 className="text-lg font-black text-[#172554]">Today’s Planned Workout</h2>
                  </div>
                  <button
                    onClick={() => onNavigate('planner')}
                    className="text-xs font-bold text-[#6D28D9] hover:text-[#172554]"
                  >
                    Open Planner →
                  </button>
                </div>

                {nextPlanDay ? (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6D28D9]">
                          {activePlan.splitType}
                        </span>
                        <h3 className="text-base font-extrabold text-[#172554]">
                          {nextPlanDay.dayName}: {nextPlanDay.focus}
                        </h3>
                      </div>
                      <span className="text-xs font-bold text-[#475569]">~{nextPlanDay.estimatedMinutes} min</span>
                    </div>

                    <div className="space-y-2">
                      {nextPlanDay.exercises.map(ex => (
                        <div key={ex.order} className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-xs">
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-full bg-[#EDE9FE] text-[#6D28D9] font-black flex items-center justify-center">
                              {ex.order}
                            </span>
                            <div>
                              <span className="font-bold text-[#172554] block">{ex.name}</span>
                              <span className="text-[11px] text-[#64748B]">{ex.targetMuscle} • {ex.equipment}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-[#172554] block">{ex.sets} × {ex.reps}</span>
                            {ex.completed && (
                              <span className="text-[10px] font-bold text-[#16A34A] inline-flex items-center gap-0.5">
                                <CheckCircle2 className="w-3 h-3" /> Done
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] text-center">
                    <p className="text-sm font-bold text-[#172554]">No active workout plan yet</p>
                    <p className="text-xs text-[#64748B] mt-1">Generate a routine tailored to your goals, equipment, and schedule.</p>
                    <button
                      onClick={() => onNavigate('planner')}
                      className="mt-4 px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold"
                    >
                      Generate Personalized Plan
                    </button>
                  </div>
                )}
              </div>

              {nextPlanDay && (
                <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={() => onStartPlannedDay(activePlan, nextPlanDay)}
                    className="px-6 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <span>Start Active Workout</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onNavigate('live-coach')}
                    className="px-4 py-2 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#172554]"
                  >
                    Open Live AI Camera Coach
                  </button>
                </div>
              )}
            </div>

            {/* Progress Summary & Recent Sessions */}
            <div className="lg:col-span-5 calm-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#D97706]" />
                    <h2 className="text-lg font-black text-[#172554]">Progress Summary</h2>
                  </div>
                  <button
                    onClick={() => onNavigate('reports')}
                    className="text-xs font-bold text-[#6D28D9]"
                  >
                    Full Reports →
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <span className="font-bold text-[#172554] block mb-0.5">30-Day Training Volume</span>
                    <span className="text-[#475569]">
                      {analytics?.monthly?.sessionsCompleted ?? 0} completed session(s) •{' '}
                      {analytics?.monthly?.totalVolumeKg ?? 0} kg logged volume
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <span className="font-bold text-[#172554] block mb-0.5">Weight Trend</span>
                    <span className="text-[#475569]">{metrics?.weeklyTrend?.note}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <span className="font-bold text-[#172554] block mb-0.5">Recovery Observation</span>
                    <span className="text-[#475569]">{analytics?.recoveryPattern}</span>
                  </div>
                </div>

                <div className="mt-4">
                  <span className="text-[11px] font-bold uppercase text-[#64748B] block mb-2">Recent Workouts</span>
                  {sessions.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No workouts logged yet. Start today’s session to record your baseline.</p>
                  ) : (
                    <div className="space-y-2">
                      {sessions.slice(0, 3).map(s => (
                        <div key={s.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8FAFC] text-xs">
                          <span className="font-bold text-[#172554] truncate">{s.title}</span>
                          <span className="text-[#475569] shrink-0">
                            {s.totalReps} reps {s.totalVolumeKg > 0 ? `• ${s.totalVolumeKg}kg` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Charts Row: Weight Trend + 7-Day Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="calm-card p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-[#172554]">Weight Trend</h3>
                <button onClick={() => onNavigate('weight')} className="text-xs font-bold text-[#6D28D9]">
                  Update Weight →
                </button>
              </div>
              <SimpleLineChart
                points={weights.slice(-14)}
                valueKey="weightKg"
                labelKey="recordedDate"
                unit="kg"
                targetValue={profile?.targetWeightKg}
                emptyMessage="Log your weight across multiple days to visualize your weight trend."
              />
            </div>

            <div className="calm-card p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-[#172554]">7-Day Walking & Steps Activity</h3>
                <button onClick={() => onNavigate('walking')} className="text-xs font-bold text-[#D97706]">
                  Log Steps →
                </button>
              </div>
              <SimpleBarChart
                bars={last7Bars}
                valueKey="steps"
                labelKey="label"
                goalValue={todayActivity.dailyStepGoal}
                emptyMessage="Record daily walking steps to view your 7-day activity chart."
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
