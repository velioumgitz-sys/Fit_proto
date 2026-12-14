import React, { useState, useEffect } from 'react';
import {
  Target, Scale, Flame, Footprints, Dumbbell, ArrowRight,
  Calendar, Sparkles, BookOpen, CheckCircle2, AlertCircle, X, Video,
  Play, Pause, Clock, Gauge, MapPin
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { SimpleLineChart, SimpleBarChart } from '../components/SimpleCharts';

const VETERAN_DAILY_MESSAGES = [
  {
    headline: "Welcome back! Let's start an exercise.",
    body: "You've been training with FormFit for over a month now. Pick your session and aim for clean, controlled reps on every set."
  },
  {
    headline: "Over 30 days strong — let's kick off today's workout!",
    body: "Consistency beats intensity every time. Lock in your posture early in set one and keep your tempo steady through the finish."
  },
  {
    headline: "Welcome back, veteran! Ready to move?",
    body: "After more than a month of building your habit, focus today on smooth range of motion and mindful breathing between sets."
  },
  {
    headline: "New day, fresh energy — let's start exercising!",
    body: "Review yesterday's fatigue before adding resistance. Quality alignment on your first warm-up set sets the tone for the whole session."
  },
  {
    headline: "1+ month milestone active — time to train!",
    body: "Small weekly improvements compound fast. Complete your planned movements today and compare your form score afterward."
  },
  {
    headline: "Welcome back! Your next set is waiting.",
    body: "More than a month in, your nervous system knows these movement patterns. Challenge yourself with paused depth or crisp lockouts."
  },
  {
    headline: "Another day to sharpen your discipline — let's begin!",
    body: "Hydrate before starting, take 60–90 seconds between hard sets, and finish what you scheduled for today."
  }
];

const BEGINNER_DAILY_LESSONS = [
  {
    headline: "Welcome! Let's learn something new today.",
    topic: "Daily Lesson: Knee & Toe Tracking",
    body: "During squats and lunges, press your knees gently outward so they travel in line with your 2nd and 3rd toes—this protects your joints and recruits your glutes."
  },
  {
    headline: "Welcome! Let's learn something new today.",
    topic: "Daily Lesson: Breathing Under Tension",
    body: "Inhale through your nose as you lower into a squat or pushup, brace your midsection lightly, and exhale steadily as you push back up."
  },
  {
    headline: "Welcome! Let's learn something new today.",
    topic: "Daily Lesson: Control the Lowering Phase",
    body: "Lowering slowly for 2 seconds builds more joint stability and strength than rushing fast reps. Quality form always comes before speed."
  },
  {
    headline: "Welcome! Let's learn something new today.",
    topic: "Daily Lesson: Neutral Spine Alignment",
    body: "Keep your ribs stacked over your hips and gaze slightly ahead rather than craning your neck up—this keeps your lower back supported."
  },
  {
    headline: "Welcome! Let's learn something new today.",
    topic: "Daily Lesson: Why Rest Intervals Matter",
    body: "Resting 60–90 seconds between sets lets your muscles recover enough energy to perform the next set with safe, accurate posture."
  },
  {
    headline: "Welcome! Let's learn something new today.",
    topic: "Daily Lesson: Warm-Up Before Heavy Reps",
    body: "Two minutes of arm circles, hip openers, and bodyweight half-squats raises joint lubrication and helps your camera form tracking read cleanly."
  },
  {
    headline: "Welcome! Let's learn something new today.",
    topic: "Daily Lesson: Scapular Shoulder Stability",
    body: "In planks and pushups, pull your shoulders slightly down away from your ears so your upper back—not your neck—carries the load."
  }
];

const INTERMEDIATE_DAILY_MESSAGES = [
  {
    headline: "Welcome back! Ready to train smart today?",
    body: "Focus on crisp form cues and consistent rep cadence—let's build momentum toward your 30-day milestone."
  },
  {
    headline: "Fresh daily check-in — let's start today's session.",
    body: "Track your sets, reps, and perceived difficulty carefully so your plan adapts accurately over time."
  },
  {
    headline: "New day on the mat — let's sharpen one detail.",
    body: "Notice your left-to-right balance during your warm-up set and keep each repetition smooth through full range."
  }
];

function buildDailyWelcomeContent(user, profile, sessions) {
  const now = new Date();
  const daySeed = now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate();

  const createdRaw = user?.createdAt || user?.created_at || sessions?.[sessions.length - 1]?.startedAt;
  let accountDays = 0;
  if (createdRaw) {
    const parsedMs = new Date(createdRaw).getTime();
    if (Number.isFinite(parsedMs)) {
      accountDays = Math.max(0, Math.floor((Date.now() - parsedMs) / (1000 * 60 * 60 * 24)));
    }
  }

  const isMoreThanOneMonth = accountDays >= 30;
  const isBeginner = !isMoreThanOneMonth && (!profile?.experience || profile.experience === 'Beginner');
  const firstName = (user?.name || 'Athlete').trim().split(' ')[0];

  if (isMoreThanOneMonth) {
    const pick = VETERAN_DAILY_MESSAGES[daySeed % VETERAN_DAILY_MESSAGES.length];
    return {
      mode: 'veteran',
      badge: `${accountDays}+ Days Member • Daily Workout Prompt`,
      title: `Welcome, ${firstName}!`,
      headline: pick.headline,
      topic: `Goal: ${profile?.primaryGoal || 'General fitness'} • ${profile?.workoutLocation || 'Home'}`,
      body: pick.body,
      ctaLabel: 'Start Exercise'
    };
  }

  if (isBeginner) {
    const pick = BEGINNER_DAILY_LESSONS[daySeed % BEGINNER_DAILY_LESSONS.length];
    return {
      mode: 'beginner',
      badge: 'Beginner Daily Discovery • New Tip Today',
      title: `Welcome, ${firstName}!`,
      headline: pick.headline,
      topic: pick.topic,
      body: pick.body,
      ctaLabel: 'Learn Something New'
    };
  }

  const pick = INTERMEDIATE_DAILY_MESSAGES[daySeed % INTERMEDIATE_DAILY_MESSAGES.length];
  return {
    mode: 'active',
    badge: `${profile?.experience || 'Training'} • Daily Brief`,
    title: `Welcome back, ${firstName}!`,
    headline: pick.headline,
    topic: `Goal: ${profile?.primaryGoal || 'General fitness'} • ${profile?.workoutLocation || 'Home'}`,
    body: pick.body,
    ctaLabel: 'Start Exercise'
  };
}

export default function Dashboard({ onNavigate, onStartPlannedDay, onLaunchCameraExercise, onStartDemo }) {
  const { user, profile, metrics, isAuthenticated, shouldShowWelcomePopup, dismissWelcomePopup } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activePlan, setActivePlan] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [weights, setWeights] = useState([]);
  const [activities, setActivities] = useState([]);
  const [nutritionToday, setNutritionToday] = useState({ logs: [], water: { mlTotal: 0, targetMl: 2500 } });
  const [analytics, setAnalytics] = useState(null);
  const [walkingTodayData, setWalkingTodayData] = useState(null);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    let mounted = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [planRes, sessRes, weightRes, actRes, nutRes, anaRes, walkRes] = await Promise.all([
          api.getActivePlan(),
          api.getSessions(),
          api.getWeights(),
          api.getActivities(),
          api.getNutritionLogs(todayStr),
          api.getAnalytics(),
          api.getWalkingToday(todayStr).catch(() => null)
        ]);
        if (!mounted) return;
        setActivePlan(planRes.plan);
        setSessions(sessRes.sessions || []);
        setWeights(weightRes.weights || []);
        setActivities(actRes.activities || []);
        setNutritionToday(nutRes);
        setAnalytics(anaRes.analytics);
        setWalkingTodayData(walkRes);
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

  useEffect(() => {
    if (!isAuthenticated || !shouldShowWelcomePopup) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') dismissWelcomePopup();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthenticated, shouldShowWelcomePopup, dismissWelcomePopup]);

  const dailyWelcome = buildDailyWelcomeContent(user, profile, sessions);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 animate-fade-in space-y-6">

      {/* Daily Personalized Welcome Popup (Shown once per account-holder login) */}
      {isAuthenticated && shouldShowWelcomePopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="daily-welcome-title"
        >
          <div className="relative w-full max-w-lg rounded-3xl bg-[#0B1224]/95 backdrop-blur-xl border border-white/15 text-white p-6 sm:p-7 shadow-2xl overflow-hidden">
            <div className="pillar-stripe h-1 w-full absolute top-0 left-0" />

            <button
              type="button"
              onClick={dismissWelcomePopup}
              aria-label="Close welcome message"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.18] border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-4 pr-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>{dailyWelcome.badge}</span>
              </span>

              <div>
                <p className="text-xs font-semibold text-white/60 uppercase tracking-wider">
                  {dailyWelcome.title}
                </p>
                <h2 id="daily-welcome-title" className="text-2xl sm:text-3xl font-black text-white mt-1 leading-tight">
                  {dailyWelcome.headline}
                </h2>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 space-y-1.5">
                <span className="text-xs font-extrabold text-[#2DD4BF] block">
                  {dailyWelcome.topic}
                </span>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {dailyWelcome.body}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={dismissWelcomePopup}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  dismissWelcomePopup();
                  if (dailyWelcome.mode === 'beginner') {
                    onNavigate('exercises');
                  } else if (nextPlanDay) {
                    onStartPlannedDay(activePlan, nextPlanDay);
                  } else {
                    onNavigate('planner');
                  }
                }}
                className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0EA5E9] via-[#14B8A6] to-[#F59E0B] hover:brightness-110 text-xs font-extrabold text-white inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {dailyWelcome.mode === 'beginner' ? (
                  <BookOpen className="w-3.5 h-3.5" />
                ) : (
                  <Dumbbell className="w-3.5 h-3.5" />
                )}
                <span>{dailyWelcome.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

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
                          <div className="flex items-center gap-2.5">
                            <div className="text-right">
                              <span className="font-bold text-[#172554] block">{ex.sets} × {ex.reps}</span>
                              {ex.completed && (
                                <span className="text-[10px] font-bold text-[#16A34A] inline-flex items-center gap-0.5">
                                  <CheckCircle2 className="w-3 h-3" /> Done
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onLaunchCameraExercise ? onLaunchCameraExercise(ex) : onNavigate('video-guidance')}
                              className="px-2.5 py-1.5 rounded-full bg-[#EDE9FE] hover:bg-[#6D28D9] text-[#6D28D9] hover:text-white text-[10px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer"
                              title={`Open Video Guidance & Live AI Tracker for ${ex.name}`}
                            >
                              <Video className="w-3 h-3" />
                              <span>Video Guide</span>
                            </button>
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

          {/* Walking Tracker & Calorie Burn Monitoring Section */}
          {(() => {
            const walkAct = walkingTodayData?.todayActivity || todayActivity;
            const walkSteps = Number(walkAct?.steps || 0);
            const walkGoal = Number(walkAct?.dailyStepGoal || 8000);
            const walkPct = Math.min(100, Math.round((walkSteps / Math.max(1, walkGoal)) * 100));
            const walkDistKm = Number(walkAct?.distanceKm || 0);
            const walkDurMin = Number(walkAct?.durationMin || 0);
            const walkAvgSpeed = Number(walkAct?.avgSpeedKmh || (walkDistKm > 0 && walkDurMin > 0 ? (walkDistKm / (walkDurMin / 60)) : 0));
            const walkCalories = Number(walkAct?.caloriesEst || 0);
            const activeWalkSession = walkingTodayData?.activeSession || null;

            return (
              <div className="calm-card p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Footprints className="w-5 h-5 text-[#D97706]" />
                      <h2 className="text-lg font-black text-[#172554]">Walking Tracker &amp; Calorie Burn Monitoring</h2>
                      {activeWalkSession && (
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          activeWalkSession.status === 'active'
                            ? 'bg-[#DCFCE7] text-[#16A34A]'
                            : 'bg-[#FEF3C7] text-[#D97706]'
                        }`}>
                          {activeWalkSession.status === 'active' ? 'Live Walk Active' : 'Walk Paused'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Estimated active walking calories are tracked separately from your total daily calorie target ({calTarget} kcal/day).
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('walking')}
                    className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
                  >
                    {activeWalkSession?.status === 'active' ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-white" />
                    )}
                    <span>{activeWalkSession ? 'Resume / Manage Walking Session' : 'Start Walking Session'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <span className="text-[10px] font-bold uppercase text-[#64748B] block">Steps Today</span>
                    <span className="text-xl font-black text-[#172554] mt-0.5 block">{walkSteps.toLocaleString()}</span>
                    <span className="text-[11px] text-[#475569]">{walkPct}% of {walkGoal.toLocaleString()}</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA]">
                    <span className="text-[10px] font-bold uppercase text-[#D97706] flex items-center gap-1">
                      <Flame className="w-3 h-3" /> Active Burn
                    </span>
                    <span className="text-xl font-black text-[#172554] mt-0.5 block">{Math.round(walkCalories)} kcal</span>
                    <span className="text-[11px] text-[#475569]">Est. MET walking</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD]">
                    <span className="text-[10px] font-bold uppercase text-[#0284C7] flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Distance
                    </span>
                    <span className="text-xl font-black text-[#172554] mt-0.5 block">{walkDistKm.toFixed(2)} km</span>
                    <span className="text-[11px] text-[#475569]">GPS / step track</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <span className="text-[10px] font-bold uppercase text-[#64748B] flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Duration
                    </span>
                    <span className="text-xl font-black text-[#172554] mt-0.5 block">{walkDurMin} min</span>
                    <span className="text-[11px] text-[#475569]">Today&apos;s walk time</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] col-span-2 sm:col-span-1">
                    <span className="text-[10px] font-bold uppercase text-[#64748B] flex items-center gap-1">
                      <Gauge className="w-3 h-3" /> Avg Speed
                    </span>
                    <span className="text-xl font-black text-[#172554] mt-0.5 block">{Number(walkAvgSpeed || 0).toFixed(1)} km/h</span>
                    <span className="text-[11px] text-[#475569]">Pace {walkAct?.paceMinPerKm ? `${walkAct.paceMinPerKm} min/km` : '--'}</span>
                  </div>
                </div>

                {/* Daily Step Goal Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#475569]">Daily Step Goal Progress</span>
                    <span className="font-extrabold text-[#16A34A]">{walkSteps.toLocaleString()} / {walkGoal.toLocaleString()} steps ({walkPct}%)</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#F4F6FB] border border-[#DCE3F0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0EA5E9] via-[#14B8A6] to-[#F59E0B] transition-all duration-500"
                      style={{ width: `${walkPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
