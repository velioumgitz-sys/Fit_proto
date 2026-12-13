import React, { useState, useEffect } from 'react';
import { 
  Sparkles, CheckCircle2, Clock, Repeat, ArrowRight, 
  RotateCcw, Home, Award, Heart, Lightbulb, Compass, 
  AlertCircle, ChevronDown, ChevronUp, Filter, Check, 
  Printer, TrendingUp, Layers, CheckSquare, Info,
  LayoutDashboard, Video, Utensils, FileBarChart2, Bot
} from 'lucide-react';
import ProgressCircle from '../components/ProgressCircle';
import { saveWorkoutSession } from '../utils/storage';
import { useAuth } from '../context/AuthContext';
import confetti from 'canvas-confetti';

export default function WorkoutSummary({
  summaryData,
  onViewProgress,
  onTryAnotherExercise,
  onReturnHome,
  onNavigate,
  onPracticeAgain,
  onViewAnalysis,
  onGoToLogin
}) {
  const { isAuthenticated } = useAuth();
  const {
    exerciseName = "Basic Squats",
    exerciseId = "basic-squats",
    durationSec = 0,
    repsCount = 0,
    validReps = 0,
    completedCleanReps = 0,
    completedImperfectReps = 0,
    invalidReps = 0,
    rejectedCount = 0,
    accuracyScore = 0,
    trackingConfidence = 96,
    aiCoachReport = "",
    repsLedger = [],
    includeBackCheck = false,
    correctCount = 0,
    incorrectCount = 0,
    setsCompleted = 0,
    targetRepsPerSet = 12,
    capacityStopReason = "",
    sessionTimestamp = "",
    mistakesDetected = [],
    recommendations = []
  } = summaryData || {};

  const [selectedRepFilter, setSelectedRepFilter] = useState('all'); // 'all' | 'optimal' | 'refine'
  const [expandedRepIndex, setExpandedRepIndex] = useState(null); // Expand all by default or toggle

  // Show strictly the repetitions captured in this submitted workout session
  const displayReps = Array.isArray(repsLedger) ? repsLedger : [];

  // Save ONLY authentic completed sessions with reps when authenticated
  useEffect(() => {
    const actualReps = repsCount || displayReps.length;
    if (isAuthenticated && actualReps > 0) {
      saveWorkoutSession({
        exerciseId,
        exerciseName,
        durationSec,
        repsCount: actualReps,
        accuracyScore,
        correctCount,
        incorrectCount,
        mistakesDetected
      });
    }

    if (actualReps > 0 && accuracyScore >= 80) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#6D28D9', '#B91C1C', '#D97706', '#172554']
      });
    }
  }, [isAuthenticated, exerciseId, exerciseName, durationSec, repsCount, accuracyScore, correctCount, incorrectCount, mistakesDetected, displayReps.length]);

  const formatDuration = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  // Filter repetitions
  const filteredReps = displayReps.filter(r => {
    if (selectedRepFilter === 'optimal') return r.score >= 90;
    if (selectedRepFilter === 'refine') return r.score < 90;
    return true;
  });

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 animate-fade-in">
      
      {/* Celebration Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EDE9FE] text-[#172554] text-xs font-semibold mb-4 shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
          <span>Current Session Result Only • {sessionTimestamp ? new Date(sessionTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just Submitted'}</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          This Session’s {exerciseName} Result
        </h1>
        <p className="text-sm text-[#CBD5E1] mt-2 leading-relaxed">
          Showing only the repetitions, sets ({setsCompleted} × {targetRepsPerSet}), and form quality captured in this submitted session.
        </p>
      </div>

      {/* Main Overall Summary Card */}
      <div className="calm-card p-6 sm:p-10 shadow-soft-lg mb-8">
        
        {/* Top Exercise & Overall Score Row */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 pb-8 border-b border-[#DCE3F0]">
          <div className="text-center md:text-left">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
              Exercise Completed
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172554] mt-0.5">
              {exerciseName}
            </h2>
            <p className="text-xs text-[#475569] mt-1.5 max-w-md leading-relaxed">
              Overall score represents the average quality across all verified repetitions from starting position lock to completion.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2 justify-center md:justify-start">
              <span className="px-3 py-1 rounded-full bg-[#F4F6FB] border border-[#DCE3F0] text-[11px] font-semibold text-[#172554] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                <span>Sets Completed: {setsCompleted} ({targetRepsPerSet} reps/set)</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F4F6FB] border border-[#DCE3F0] text-[11px] font-semibold text-[#172554] flex items-center gap-1.5">
                <span>Front View Primary</span>
              </span>
              <span className={`px-3 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1.5 ${
                includeBackCheck 
                  ? 'bg-[#EDE9FE] border-[#6D28D9] text-[#172554]' 
                  : 'bg-[#F4F6FB] border-[#DCE3F0] text-[#475569]'
              }`}>
                <span>{includeBackCheck ? '✓ Back View Included' : 'Back View: Optional (Off)'}</span>
              </span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-center">
            <ProgressCircle score={accuracyScore} size={150} strokeWidth={11} />
            <span className="text-[11px] font-bold text-[#475569] mt-2">Overall Quality Score</span>
          </div>
        </div>

        {/* Telemetry Metrics Grid (Formanti Multi-Tiered Rep & Confidence Breakdown) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 my-8">
          
          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#BBF7D0] text-center">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A] mx-auto mb-1" />
            <span className="text-[11px] text-[#16A34A] block font-semibold">Total Valid Reps</span>
            <span className="text-2xl font-black font-sans text-[#16A34A]">
              {validReps || displayReps.filter(r => r.isValid !== false).length}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] text-center">
            <Award className="w-5 h-5 text-[#6D28D9] mx-auto mb-1" />
            <span className="text-[11px] text-[#6D28D9] block font-semibold">Optimal Form</span>
            <span className="text-2xl font-black font-sans text-[#172554]">
              {completedCleanReps || displayReps.filter(r => r.score >= 85 && r.isValid !== false).length}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#FFE082] text-center">
            <AlertCircle className="w-5 h-5 text-[#D97706] mx-auto mb-1" />
            <span className="text-[11px] text-[#D97706] block font-semibold">Form Adjustments</span>
            <span className="text-2xl font-black font-sans text-[#D97706]">
              {completedImperfectReps || displayReps.filter(r => r.score < 85 && r.isValid !== false).length}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#FECACA] text-center">
            <AlertCircle className="w-5 h-5 text-[#B91C1C] mx-auto mb-1" />
            <span className="text-[11px] text-[#B91C1C] block font-semibold">Incomplete / Rejected</span>
            <span className="text-2xl font-black font-sans text-[#B91C1C]">
              {invalidReps || displayReps.filter(r => r.isValid === false).length}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] text-center col-span-2 sm:col-span-1">
            <Clock className="w-5 h-5 text-[#6D28D9] mx-auto mb-1" />
            <span className="text-[11px] text-[#475569] block font-medium">Practice Time</span>
            <span className="text-2xl font-bold font-sans text-[#172554]">{formatDuration(durationSec)}</span>
          </div>

        </div>

        {/* Capacity Stop Reason Notice (if stopped by over-capacity or fatigue guard) */}
        {capacityStopReason && (
          <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#172554] flex items-start gap-2.5 mb-6">
            <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#B91C1C] block font-extrabold">Session Safety Stop Triggered</strong>
              <span className="leading-relaxed">{capacityStopReason}</span>
            </div>
          </div>
        )}

        {/* Confidence vs Quality Clarification Banner */}
        <div className="p-3.5 rounded-xl bg-[#F4F6FB] border border-[#DCE3F0] text-[11px] text-[#475569] flex items-center gap-2 mb-6">
          <Info className="w-4 h-4 text-[#6D28D9] shrink-0" />
          <span>
            <strong>Scientific Note:</strong> Vision Tracking Confidence ({trackingConfidence}%) measures computer vision landmark visibility in your camera space, whereas Form Quality ({accuracyScore}%) evaluates your anatomical movement against biomechanical standards.
          </span>
        </div>

        {/* AI FITNESS COACH BIOMECHANICAL REPORT (OPENAI RESPONSES API) */}
        {aiCoachReport && (
          <div className="p-6 rounded-2xl bg-gradient-to-br from-[#EDE9FE]/50 to-[#FFFFFF] border border-[#6D28D9]/30 shadow-sm mb-8 animate-fade-in">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6D28D9] mb-2.5">
              <Sparkles className="w-4 h-4 text-[#6D28D9]" />
              <span>OpenAI Intelligent Fitness Coach • Biomechanical Analysis</span>
            </div>
            <div className="text-xs sm:text-sm text-[#172554] leading-relaxed whitespace-pre-line font-medium">
              {aiCoachReport}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* INDIVIDUAL REPETITION BIOMECHANICAL BREAKDOWN SECTION */}
        {/* ========================================================================= */}
        <div className="mt-10 pt-8 border-t border-[#DCE3F0]">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
                  Granular Rep Telemetry
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9]" />
                <span className="text-xs text-[#475569]">Out of 100% per repetition</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#172554] tracking-tight mt-0.5">
                Individual Repetition Analysis
              </h3>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-2 bg-[#F4F6FB] p-1 rounded-full border border-[#DCE3F0] text-xs">
              <button
                onClick={() => setSelectedRepFilter('all')}
                className={`px-3 py-1 rounded-full font-semibold transition-all ${
                  selectedRepFilter === 'all'
                    ? 'bg-[#172554] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#172554]'
                }`}
              >
                All ({displayReps.length})
              </button>
              <button
                onClick={() => setSelectedRepFilter('optimal')}
                className={`px-3 py-1 rounded-full font-semibold transition-all ${
                  selectedRepFilter === 'optimal'
                    ? 'bg-[#16A34A] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#172554]'
                }`}
              >
                Optimal (≥90%)
              </button>
              <button
                onClick={() => setSelectedRepFilter('refine')}
                className={`px-3 py-1 rounded-full font-semibold transition-all ${
                  selectedRepFilter === 'refine'
                    ? 'bg-[#D97706] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#172554]'
                }`}
              >
                Needs Refinement (&lt;90%)
              </button>
            </div>
          </div>

          {/* Repetitions Cards List */}
          <div className="space-y-4">
            {filteredReps.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] text-[#475569] text-xs">
                No repetitions matching this filter.
              </div>
            ) : (
              filteredReps.filter(r => r != null && typeof r === 'object').map((rep, idx) => {
                const repNumber = rep?.repNumber ?? (idx + 1);
                const score = rep?.score ?? 80;
                const isOptimal = score >= 90;
                const isGood = score >= 75 && score < 90;
                const scoreColor = isOptimal 
                  ? 'text-[#16A34A] bg-[#DCFCE7] border-[#BBF7D0]' 
                  : isGood 
                  ? 'text-[#6D28D9] bg-[#EDE9FE]/50 border-[#6D28D9]/40' 
                  : 'text-[#D97706] bg-[#FFF8E1] border-[#FFE082]';

                const progressColor = isOptimal ? 'bg-[#16A34A]' : isGood ? 'bg-[#6D28D9]' : 'bg-[#D97706]';
                const duration = rep?.durationSec || rep?.duration || '2.0';
                const depthLabel = rep?.peakAngle != null ? (exerciseId.includes('squat') ? `${rep.peakAngle}% depth` : `${rep.peakAngle}°`) : '90°';

                return (
                  <div
                    key={idx}
                    className="p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] hover:border-[#6D28D9]/50 transition-all shadow-sm"
                  >
                    {/* Header Row: Rep number, Score out of 100%, and Key Metrics */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F0F4F1]">
                      
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#F4F6FB] border border-[#DCE3F0] flex items-center justify-center font-bold text-sm text-[#172554]">
                          #{repNumber}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-base text-[#172554]">
                              Repetition {repNumber}
                            </h4>
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${scoreColor}`}>
                              {rep?.rating || (isOptimal ? 'Optimal Form' : 'Good Form')}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#475569]">
                            Duration: {duration}s • Depth: {depthLabel}
                          </span>
                        </div>
                      </div>

                      {/* Percentage Badge */}
                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <div className="text-right">
                          <span className="text-2xl font-black text-[#172554]">
                            {score}%
                          </span>
                          <span className="text-[10px] text-[#475569] block">out of 100</span>
                        </div>
                        <div className="w-16 h-2 rounded-full bg-[#DCE3F0] overflow-hidden">
                          <div 
                            className={`h-full ${progressColor} transition-all duration-500`}
                            style={{ width: `${score}%` }}
                          />
                        </div>
                      </div>

                    </div>

                    {/* Biomechanical Deep-Dive: Good vs Mistakes vs Where to Improve */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 text-xs">
                      
                      {/* 1. What You Did Good */}
                      <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E8F0EA]">
                        <div className="flex items-center gap-1.5 font-bold text-[#16A34A] mb-2">
                          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                          <span>What You Did Good</span>
                        </div>
                        <ul className="space-y-1.5 text-[#172554]">
                          {rep.goodPoints && rep.goodPoints.length > 0 ? (
                            rep.goodPoints.map((gp, gIdx) => (
                              <li key={gIdx} className="flex items-start gap-1.5">
                                <span className="text-[#16A34A] font-bold">•</span>
                                <span className="leading-relaxed">{gp}</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-[#475569]">Smooth concentric return</li>
                          )}
                        </ul>
                      </div>

                      {/* 2. Mistakes Observed */}
                      <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E8F0EA]">
                        <div className="flex items-center gap-1.5 font-bold text-[#D97706] mb-2">
                          <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0" />
                          <span>Mistakes Observed</span>
                        </div>
                        <ul className="space-y-1.5 text-[#172554]">
                          {rep.mistakes && rep.mistakes.length > 0 ? (
                            rep.mistakes.map((m, mIdx) => (
                              <li key={mIdx} className="flex items-start gap-1.5">
                                <span className="text-[#D97706] font-bold">•</span>
                                <span className="leading-relaxed">{m}</span>
                              </li>
                            ))
                          ) : (
                            <li className="flex items-center gap-1.5 text-[#16A34A] font-medium">
                              <Check className="w-3.5 h-3.5" />
                              <span>Zero form deviations detected.</span>
                            </li>
                          )}
                        </ul>
                      </div>

                      {/* 3. Where You Need to Improve */}
                      <div className="p-3.5 rounded-xl bg-[#EDE9FE]/25 border border-[#EDE9FE]">
                        <div className="flex items-center gap-1.5 font-bold text-[#172554] mb-2">
                          <Lightbulb className="w-4 h-4 text-[#6D28D9] shrink-0" />
                          <span>Where You Need to Improve</span>
                        </div>
                        <p className="text-[#172554] leading-relaxed">
                          {rep.howToImprove || 'Maintain this rhythm and focus on consistent core tension.'}
                        </p>
                      </div>

                    </div>

                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Global Coaching Recommendations */}
        <div className="mt-8 p-6 rounded-2xl bg-[#EDE9FE]/30 border border-[#EDE9FE]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#172554] mb-3">
            <Lightbulb className="w-4 h-4 text-[#6D28D9]" />
            <span>Master Coaching Advice for Next Session</span>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-[#172554]">
            {recommendations.length > 0 ? (
              recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-[#6D28D9] font-bold">•</span>
                  <span>{rec}</span>
                </li>
              ))
            ) : (
              <li className="flex items-start gap-2">
                <span className="text-[#6D28D9] font-bold">•</span>
                <span>Smooth tempo maintained throughout. Continue focusing on steady diaphragmatic breathing and starting posture calibration.</span>
              </li>
            )}
          </ul>
        </div>

        {/* Action Buttons */}
        {isAuthenticated ? (
          <div className="pt-6 mt-8 border-t border-[#DCE3F0] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-[#172554]">What Would You Like To Do Next?</h3>
                <p className="text-xs text-[#64748B]">Your {exerciseName} session is saved. Pick your next useful step:</p>
              </div>
              {onPracticeAgain && (
                <button
                  type="button"
                  onClick={onPracticeAgain}
                  className="px-4 py-2 rounded-full bg-[#EDE9FE] hover:bg-[#6D28D9] text-[#6D28D9] hover:text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Repeat {exerciseName}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="p-3 rounded-2xl bg-[#F0F9FF] hover:bg-[#E0F2FE] border border-[#BAE6FD] text-left flex flex-col gap-1.5 transition-all cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#0284C7]" />
                  <span className="text-xs font-extrabold text-[#172554]">Dashboard</span>
                  <span className="text-[10px] text-[#475569]">Overview &amp; goals</span>
                </button>
              )}

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('video-guidance')}
                  className="p-3 rounded-2xl bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FED7AA] text-left flex flex-col gap-1.5 transition-all cursor-pointer"
                >
                  <Video className="w-4 h-4 text-[#EA580C]" />
                  <span className="text-xs font-extrabold text-[#172554]">Video Coach</span>
                  <span className="text-[10px] text-[#475569]">Track next movement</span>
                </button>
              )}

              <button
                type="button"
                onClick={onTryAnotherExercise}
                className="p-3 rounded-2xl bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] text-left flex flex-col gap-1.5 transition-all cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#6D28D9]" />
                <span className="text-xs font-extrabold text-[#172554]">Exercises</span>
                <span className="text-[10px] text-[#475569]">Browse full library</span>
              </button>

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('nutrition')}
                  className="p-3 rounded-2xl bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#BBF7D0] text-left flex flex-col gap-1.5 transition-all cursor-pointer"
                >
                  <Utensils className="w-4 h-4 text-[#16A34A]" />
                  <span className="text-xs font-extrabold text-[#172554]">Diet &amp; Meal Log</span>
                  <span className="text-[10px] text-[#475569]">Post-workout fuel</span>
                </button>
              )}

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('reports')}
                  className="p-3 rounded-2xl bg-[#FEFCE8] hover:bg-[#FEF9C3] border border-[#FDE047] text-left flex flex-col gap-1.5 transition-all cursor-pointer"
                >
                  <FileBarChart2 className="w-4 h-4 text-[#CA8A04]" />
                  <span className="text-xs font-extrabold text-[#172554]">Daily AI Report</span>
                  <span className="text-[10px] text-[#475569]">Recovery &amp; volume</span>
                </button>
              )}

              <button
                type="button"
                onClick={onViewProgress}
                className="p-3 rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#4F46E5] hover:brightness-110 text-white text-left flex flex-col gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <TrendingUp className="w-4 h-4 text-[#FCD34D]" />
                <span className="text-xs font-extrabold">My Progress</span>
                <span className="text-[10px] text-white/80">History &amp; form score</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                {onViewAnalysis && (
                  <button
                    type="button"
                    onClick={onViewAnalysis}
                    className="px-4 py-2 rounded-full text-xs font-bold bg-[#EDE9FE] text-[#6D28D9] hover:bg-[#DDD6FE] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>View Video Analysis</span>
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('assistant')}
                    className="px-4 py-2 rounded-full text-xs font-bold bg-[#F8FAFC] border border-[#DCE3F0] text-[#172554] hover:bg-[#EDE9FE]/40 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Ask AI Fitness Coach</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onReturnHome}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#64748B] hover:text-[#172554] hover:bg-[#F4F6FB] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 mt-8 border-t border-[#DCE3F0]">
            <button
              onClick={onReturnHome}
              className="w-full sm:w-auto px-6 py-3 rounded-full text-xs font-semibold text-[#475569] hover:text-[#172554] hover:bg-[#F4F6FB] transition-colors flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              <span>Return Home</span>
            </button>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              {onViewAnalysis && (
                <button
                  onClick={onViewAnalysis}
                  className="w-full sm:w-auto px-6 py-3 rounded-full text-xs font-semibold bg-[#EDE9FE] hover:bg-[#DCE3F0] text-[#6D28D9] border border-[#6D28D9]/30 flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <Compass className="w-4 h-4 text-[#6D28D9]" />
                  <span>View Video Analysis</span>
                </button>
              )}

              {onGoToLogin && (
                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="w-full sm:w-auto px-8 py-3 rounded-full text-xs font-bold bg-gradient-to-r from-[#0EA5E9] via-[#6D28D9] to-[#F59E0B] text-white flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
                >
                  <span>Login to Practice More</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
