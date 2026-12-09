import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight, ShieldCheck, Sparkles, ChevronRight,
  Activity, Flame, Target, Play, Cpu, Smartphone, Award, Zap
} from 'lucide-react';
import { EXERCISES } from '../data/exercises';
import { generateKinematicLandmarks } from '../utils/poseDetection';
import { drawSkeletonOnCanvas } from '../utils/skeletonRenderer';

const PILLARS = [
  {
    id: 'ambition',
    name: 'AMBITION',
    subtitle: 'Aim higher every week',
    description: 'Set clear daily rep intentions and unlock progressive posture mastery across 7 foundational movements.',
    bg: '#6D28D9',
    glow: 'rgba(109, 40, 217, 0.45)',
    badge: '01'
  },
  {
    id: 'self-belief',
    name: 'SELF-BELIEF',
    subtitle: 'Trust your technique',
    description: 'Real-time biomechanical cues validate what you do right and gently correct alignment before bad habits form.',
    bg: '#B91C1C',
    glow: 'rgba(185, 28, 28, 0.45)',
    badge: '02'
  },
  {
    id: 'hard-work',
    name: 'HARD WORK',
    subtitle: 'Own every repetition',
    description: 'Every full repetition counts with instant depth telemetry, tempo tracking, and per-rep quality scoring.',
    bg: '#D97706',
    glow: 'rgba(217, 119, 6, 0.45)',
    badge: '03'
  },
  {
    id: 'discipline',
    name: 'DISCIPLINE',
    subtitle: 'Consistency over intensity',
    description: 'Zero setup friction. Open your browser anywhere, practice privately on-device, and build lasting streaks.',
    bg: '#172554',
    glow: 'rgba(30, 58, 138, 0.55)',
    badge: '04'
  }
];

const TICKER_ITEMS = [
  'AMBITION',
  'SELF-BELIEF',
  'HARD WORK',
  'DISCIPLINE',
  '33-JOINT POSE AI',
  '7 BEGINNER MOVEMENTS',
  '100% ON-DEVICE PRIVACY',
  'DUAL-CAMERA SYNC'
];

export default function Welcome({
  onStartMoving,
  onExploreExercises,
  onSelectExerciseDirectly,
  dailyGoal
}) {
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [previewExerciseIdx, setPreviewExerciseIdx] = useState(0);
  const [liveSimDepth, setLiveSimDepth] = useState(0);
  const canvasRef = useRef(null);

  const completedReps = dailyGoal?.completedRepsToday || 0;
  const targetReps = dailyGoal?.targetReps || 12;
  const goalPct = Math.min(100, Math.round((completedReps / targetReps) * 100));

  const activePillar = PILLARS[activePillarIdx];
  const previewExercise = EXERCISES[previewExerciseIdx] || EXERCISES[0];

  // Gentle auto-cycle for the 4 pillars
  useEffect(() => {
    const id = setInterval(() => {
      setActivePillarIdx(prev => (prev + 1) % PILLARS.length);
    }, 4500);
    return () => clearInterval(id);
  }, []);

  // 60fps Live Kinetic Skeleton Canvas inside Hero Studio Preview
  useEffect(() => {
    let rafId;
    const startTime = performance.now();

    const renderFrame = (now) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const elapsedSec = (now - startTime) / 1000;
        const progress = (elapsedSec % 2.8) / 2.8;
        const depthPct = Math.round(((1 - Math.cos(progress * Math.PI * 2)) / 2) * 100);
        setLiveSimDepth(depthPct);

        const lm = generateKinematicLandmarks(previewExercise.id, progress, false, 1.0);
        drawSkeletonOnCanvas(ctx, lm, {
          accentColor: previewExercise.accentColor || '#6D28D9',
          dangerColor: '#B91C1C',
          warningColor: '#D97706',
          exerciseId: previewExercise.id,
          showAngles: false,
          showDualExoskeleton: false,
          showGhostTarget: false,
          showDepthHUD: false,
          isMirrored: false
        });
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [previewExercise.id, previewExercise.accentColor]);

  return (
    <div className="min-h-[calc(100vh-4.2rem)] flex flex-col bg-[#EEF2F9]">

      {/* ===================================================================== */}
      {/* HERO STAGE — FULL-BLEED ATHLETIC MOTION STUDIO                       */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden hero-mesh-bg text-white">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />

        {/* Animated Ambient Aura Orbs */}
        <div
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-[110px] opacity-55 pointer-events-none animate-wave-slow transition-colors duration-1000"
          style={{ backgroundColor: activePillar.bg }}
        />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#B91C1C]/25 blur-[120px] pointer-events-none animate-float-reverse" />
        <div className="absolute -bottom-24 left-1/3 w-80 h-80 rounded-full bg-[#D97706]/20 blur-[110px] pointer-events-none animate-float-gentle" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

            {/* LEFT HERO COLUMN (7 cols) */}
            <div className="lg:col-span-7 text-center lg:text-left">

              {/* Animated Studio Badge */}
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full glass-dark text-xs font-bold mb-6 animate-stagger stagger-1">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D97706] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#D97706]" />
                </span>
                <span className="text-[#E2E8F0] tracking-wide">On-Device 33-Joint AI Biomechanics</span>
              </div>

              {/* Bold Editorial Headline */}
              <h1 className="text-4xl sm:text-6xl xl:text-[4rem] font-black tracking-tight text-white leading-[1.06] animate-stagger stagger-2">
                Precision Form. <br />
                <span className="pillar-gradient-text">Unstoppable Habit.</span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-xl mx-auto lg:mx-0 animate-stagger stagger-3">
                Master {EXERCISES.length} simple, beginner-friendly bodyweight movements with live pose tracking, instant rep counting, and real-time voice coaching—100% private in your browser.
              </p>

              {/* Interactive 4-Pillar Mindset Selector (Exact User Palette) */}
              <div className="mt-8 animate-stagger stagger-4">
                <div className="rounded-2xl overflow-hidden border border-white/15 shadow-2xl grid grid-cols-2 sm:grid-cols-4">
                  {PILLARS.map((pillar, idx) => {
                    const isActive = idx === activePillarIdx;
                    return (
                      <button
                        key={pillar.id}
                        type="button"
                        onClick={() => setActivePillarIdx(idx)}
                        style={{ backgroundColor: pillar.bg }}
                        className={`relative px-3.5 py-3 text-left transition-all duration-300 cursor-pointer ${
                          isActive ? 'brightness-110 ring-2 ring-inset ring-white/80 z-10' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black tracking-wider text-white">{pillar.name}</span>
                          <span className="text-[9px] font-mono text-white/75">{pillar.badge}</span>
                        </div>
                        <span className="text-[10px] text-white/85 font-medium block mt-0.5 truncate">
                          {pillar.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Animated Pillar Insight Bar */}
                <div
                  key={activePillar.id}
                  className="mt-3 px-4 py-2.5 rounded-xl glass-dark flex items-center gap-3 text-left animate-fade-in"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activePillar.bg, boxShadow: `0 0 12px ${activePillar.bg}` }}
                  />
                  <p className="text-xs text-[#E2E8F0] leading-snug">
                    <strong className="text-white">{activePillar.name}:</strong> {activePillar.description}
                  </p>
                </div>
              </div>

              {/* Hero CTAs */}
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 animate-stagger stagger-5">
                <button
                  onClick={onStartMoving}
                  className="w-full sm:w-auto px-8 py-4 rounded-full font-extrabold text-sm btn-shimmer text-white flex items-center justify-center gap-2.5 active:scale-95"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Start Live Training</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={onExploreExercises}
                  className="w-full sm:w-auto px-7 py-4 rounded-full font-bold text-sm glass-dark hover:bg-white/15 text-white flex items-center justify-center gap-2 transition-all duration-300 hover:translate-y-[-1px]"
                >
                  <span>Explore All {EXERCISES.length} Exercises</span>
                  <ChevronRight className="w-4 h-4 text-[#D97706]" />
                </button>
              </div>

              {/* Compact Studio Metrics */}
              <div className="mt-9 pt-7 border-t border-white/10 grid grid-cols-3 gap-6 max-w-lg mx-auto lg:mx-0 animate-stagger stagger-6">
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-white">{EXERCISES.length}</div>
                  <span className="text-[11px] text-[#94A3B8] font-medium">Easy Exercises</span>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-[#F59E0B]">33</div>
                  <span className="text-[11px] text-[#94A3B8] font-medium">Tracked Joints</span>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-[#A78BFA]">0 ms</div>
                  <span className="text-[11px] text-[#94A3B8] font-medium">Cloud Upload</span>
                </div>
              </div>
            </div>

            {/* RIGHT HERO COLUMN: LIVE INTERACTIVE AI SKELETON STUDIO (5 cols) */}
            <div className="lg:col-span-5 animate-stagger stagger-4">
              <div className="relative rounded-3xl overflow-hidden glass-dark shadow-[0_30px_70px_-15px_rgba(0,0,0,0.65)] border border-white/15">
                <div className="h-1.5 w-full pillar-stripe" />

                <div className="p-5 sm:p-6">
                  {/* Studio Header */}
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] animate-pulse" />
                      <div>
                        <span className="text-xs font-extrabold text-white block leading-none">
                          Interactive Pose Preview
                        </span>
                        <span className="text-[10px] text-[#94A3B8] font-mono">
                          {previewExercise.name} • {previewExercise.repRange}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onSelectExerciseDirectly(previewExercise)}
                      className="px-3 py-1.5 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[11px] font-bold transition-all flex items-center gap-1 shadow-sm"
                    >
                      <span>Practice</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Live Animated Canvas Viewport */}
                  <div className="relative my-4 rounded-2xl bg-[#070B19] border border-white/10 aspect-[4/3] overflow-hidden flex items-center justify-center">
                    {/* Subtle Scanner Sweep Line */}
                    <div className="absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-[#6D28D9]/20 to-transparent pointer-events-none animate-scanline" />

                    <canvas
                      ref={canvasRef}
                      width={440}
                      height={330}
                      className="w-full h-full object-contain relative z-10"
                    />

                    {/* Top-Left Live HUD Pill */}
                    <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full bg-[#0F172A]/85 border border-white/15 text-[10px] font-bold text-white flex items-center gap-1.5 backdrop-blur-md">
                      <Activity className="w-3 h-3 text-[#D97706]" />
                      <span>Motion Range: {liveSimDepth}%</span>
                    </div>

                    {/* Bottom-Right Pillar Tag */}
                    <div
                      className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider text-white shadow-md"
                      style={{ backgroundColor: previewExercise.accentColor || '#6D28D9' }}
                    >
                      {previewExercise.pillarLabel || 'FOCUS'}
                    </div>
                  </div>

                  {/* Interactive Movement Switcher Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {EXERCISES.map((ex, idx) => {
                      const active = idx === previewExerciseIdx;
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => setPreviewExerciseIdx(idx)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                            active
                              ? 'bg-white text-[#172554] shadow-sm scale-[1.03]'
                              : 'bg-white/[0.07] text-[#CBD5E1] hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          {ex.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Daily Discipline Goal Footer inside Card */}
                  <div className="mt-4 p-3.5 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#D97706]/20 border border-[#D97706]/40 flex items-center justify-center">
                        <Flame className="w-4 h-4 text-[#F59E0B]" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-white block">Today's Rep Target</span>
                        <span className="text-[10px] text-[#94A3B8]">{completedReps} of {targetReps} reps done</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#6D28D9] via-[#B91C1C] to-[#D97706] rounded-full transition-all duration-700"
                          style={{ width: `${goalPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#FCD34D]">{goalPct}%</span>
                    </div>
                  </div>

                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* CONTINUOUS ANIMATED TICKER STRIP                                      */}
      {/* ===================================================================== */}
      <div className="w-full bg-[#172554] border-y border-white/10 py-3 overflow-hidden select-none">
        <div className="flex w-max animate-marquee">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((label, idx) => {
            const dotColors = ['#6D28D9', '#B91C1C', '#D97706', '#38BDF8'];
            return (
              <div key={idx} className="flex items-center gap-4 px-5 text-xs font-black tracking-[0.18em] text-white/90 whitespace-nowrap">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: dotColors[idx % dotColors.length] }}
                />
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* BENTO CAPABILITIES & WORKFLOW GRID                                    */}
      {/* ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#B91C1C]">
              Why FormFit Studio
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#172554] mt-1">
              Built Like a Personal Movement Coach
            </h2>
          </div>
          <p className="text-sm text-[#475569] max-w-md">
            Designed to keep beginners safe, motivated, and consistent without wearables or complicated setup.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">

          {/* Bento Tile 1 (Wide Dark Card - Discipline) */}
          <div className="md:col-span-7 bento-dark p-7 text-white flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute right-0 top-0 w-56 h-56 rounded-full bg-[#6D28D9]/20 blur-3xl pointer-events-none group-hover:scale-125 transition-transform duration-700" />
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black tracking-wider uppercase mb-4">
                <Cpu className="w-3 h-3" />
                Live Computer Vision
              </span>
              <h3 className="text-2xl font-extrabold text-white mb-2">
                Real-Time Rep Counting & Form Scoring
              </h3>
              <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed max-w-lg">
                Every repetition is tracked across start, peak depth, and return phases—scoring your balance out of 100% and calling out knee tracking, spine alignment, or range of motion in real time.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-3 text-xs text-[#E2E8F0]">
              <span className="px-3 py-1 rounded-full bg-white/10 font-semibold">Instant Audio Cues</span>
              <span className="px-3 py-1 rounded-full bg-white/10 font-semibold">Live Depth Meter</span>
              <span className="px-3 py-1 rounded-full bg-white/10 font-semibold">Per-Rep Ledger</span>
            </div>
          </div>

          {/* Bento Tile 2 (Ambition Light Card) */}
          <div className="md:col-span-5 calm-card p-7 flex flex-col justify-between relative overflow-hidden group">
            <div className="h-1.5 w-full bg-[#B91C1C] absolute top-0 left-0" />
            <div>
              <div className="w-11 h-11 rounded-2xl bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-[#172554] mb-2">
                100% On-Device Privacy
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                Your camera stream stays inside your browser memory using local WebAssembly pose detection. Zero videos are uploaded or stored on external servers.
              </p>
            </div>
            <div className="mt-5 text-xs font-bold text-[#B91C1C] flex items-center gap-1.5">
              <span>Zero Cloud Storage • Works Locally</span>
            </div>
          </div>

          {/* Bento Tile 3 (Hard Work Amber Card) */}
          <div className="md:col-span-5 calm-card p-7 flex flex-col justify-between relative overflow-hidden group">
            <div className="h-1.5 w-full bg-[#D97706] absolute top-0 left-0" />
            <div>
              <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Smartphone className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-[#172554] mb-2">
                Live Webcam, Video Upload, or 2nd Cam
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                Train live with your laptop/phone webcam, upload a recorded clip for side-by-side comparison, or pair a second phone via QR code for back-view spine checks.
              </p>
            </div>
            <div className="mt-5 text-xs font-bold text-[#D97706]">
              <span>Flexible Multi-Angle Setup</span>
            </div>
          </div>

          {/* Bento Tile 4 (Purple Accent Card) */}
          <div className="md:col-span-7 rounded-3xl p-7 text-white bg-gradient-to-br from-[#6D28D9] via-[#5B21B6] to-[#172554] shadow-xl flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-[#D97706]/25 blur-2xl pointer-events-none" />
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-full bg-white/15 text-white text-[10px] font-black tracking-wider uppercase">
                  Beginner Ready
                </span>
                <Zap className="w-5 h-5 text-[#FCD34D] group-hover:rotate-12 transition-transform" />
              </div>
              <h3 className="text-2xl font-extrabold text-white mb-2">
                {EXERCISES.length} Simple Exercises, Ready in One Click
              </h3>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed max-w-lg">
                From Basic & Wide Sumo Squats to Forward Lunges, Standing Calf Raises, Standing Knee Raises, Jumping Jacks, and Pushups—start with zero equipment.
              </p>
            </div>
            <div className="mt-6">
              <button
                onClick={onExploreExercises}
                className="px-6 py-3 rounded-full bg-white text-[#172554] hover:bg-[#FEF3C7] font-extrabold text-xs inline-flex items-center gap-2 shadow-md transition-all hover:scale-[1.03]"
              >
                <span>Open Movement Library</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* ===================================================================== */}
      {/* QUICK-LAUNCH 7 EXERCISES GALLERY                                      */}
      {/* ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6D28D9]">
              Quick Start Library
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#172554] mt-1">
              Jump Straight Into a Movement
            </h2>
          </div>
          <button
            onClick={onExploreExercises}
            className="text-xs font-bold text-[#6D28D9] hover:text-[#172554] flex items-center gap-1 transition-colors"
          >
            <span>Filter & Search All {EXERCISES.length}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {EXERCISES.map((exercise, idx) => (
            <div
              key={exercise.id}
              onClick={() => onSelectExerciseDirectly(exercise)}
              className={`calm-card cursor-pointer group flex flex-col justify-between overflow-hidden animate-stagger stagger-${Math.min(7, idx + 1)}`}
            >
              <div className="h-1.5 w-full transition-all duration-300 group-hover:h-2" style={{ backgroundColor: exercise.accentColor || '#6D28D9' }} />
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-2">
                    <span>{exercise.category}</span>
                    <span
                      className="px-2 py-0.5 rounded-full text-white font-black"
                      style={{ backgroundColor: exercise.accentColor || '#6D28D9' }}
                    >
                      {exercise.pillarLabel || 'FOCUS'}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#172554] group-hover:text-[#6D28D9] transition-colors">
                    {exercise.name}
                  </h3>
                  <p className="text-xs text-[#475569] mt-1.5 line-clamp-2 leading-relaxed">
                    {exercise.shortDescription}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-bold text-[#172554] group-hover:text-[#6D28D9] transition-colors">
                  <span className="text-[#475569] font-semibold">{exercise.repRange}</span>
                  <span className="inline-flex items-center gap-1">
                    <span>Start</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* STUDIO FOOTER                                                         */}
      {/* ===================================================================== */}
      <footer className="mt-auto bg-[#0F172A] text-[#CBD5E1] border-t border-white/10">
        <div className="h-1 w-full pillar-stripe" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-black text-white text-sm tracking-tight">
              FORM<span className="text-[#D97706]">FIT</span>
            </span>
            <span className="text-white/25">|</span>
            <span className="font-semibold tracking-wide text-[#94A3B8]">
              AMBITION • SELF-BELIEF • HARD WORK • DISCIPLINE
            </span>
          </div>
          <p className="text-[#94A3B8]">
            100% Client-Side MediaPipe Pose Intelligence
          </p>
        </div>
      </footer>

    </div>
  );
}
