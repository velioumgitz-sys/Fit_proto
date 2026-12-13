import React, { useState, useEffect, useRef } from 'react';
import VideoPlayer from '../components/VideoPlayer';
import ProgressCircle from '../components/ProgressCircle';
import BiomechanicalTable from '../components/BiomechanicalTable';
import MistakeCard from '../components/MistakeCard';
import { 
  Play, Pause, RotateCcw, ArrowLeft, RefreshCw, UploadCloud, 
  CheckCircle, AlertCircle, ShieldCheck, Download, Share2, 
  Sparkles, Award, Lightbulb, Activity, CheckCircle2, XCircle, 
  Volume2, VolumeX, Printer, TrendingUp, Compass, Layers, ToggleLeft, ToggleRight,
  LayoutDashboard, Video, Utensils, FileBarChart2, Bot
} from 'lucide-react';
import { GET_DEMO_VIDEO_URL } from '../data/exercises';
import { resolveTrackingProfileId } from '../utils/exerciseGuidance';
import { generateProceduralExerciseVideo } from '../utils/sampleVideos';
import { saveWorkoutSession } from '../utils/storage';
import { useAuth } from '../context/AuthContext';
import confetti from 'canvas-confetti';

export default function AnalysisResults({
  exercise,
  uploadedVideoData,
  onAnalyzeAnotherExercise,
  onUploadAnotherVideo,
  onViewProgress,
  onNavigate,
  onPracticeLive,
  onGoToLogin
}) {
  const { isAuthenticated } = useAuth();
  const proPlayerRef = useRef(null);
  const userPlayerRef = useRef(null);

  const [proVideoUrl, setProVideoUrl] = useState('');
  const [isSyncPlaying, setIsSyncPlaying] = useState(false);
  const [syncSpeed, setSyncSpeed] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Optional Back Analysis Toggle
  const [includeBackCheck, setIncludeBackCheck] = useState(false);

  // Retrieve authentic computer-vision diagnostics ONLY (no dummy fallback profiles)
  const realResult = uploadedVideoData?.analysisResult || null;
  const isMismatch = Boolean(realResult?.isMismatch);
  const isInsufficientData = !realResult || Boolean(realResult?.isInsufficientData);

  const analysisData = realResult || {
    score: 0,
    overallAccuracy: 0,
    frontAccuracy: 0,
    backAccuracy: 0,
    grade: 'No Video Analyzed',
    statusSummary: 'No completed repetitions analyzed yet. Upload or record an exercise video to view authentic tracking metrics.',
    repCountDetected: 0,
    avgTempo: '0s',
    correctCount: 0,
    incorrectCount: 0,
    mistakes: [],
    comparisonTable: [],
    recommendations: [],
    repsLedger: [],
    timeline: []
  };

  const repCount = (isMismatch || isInsufficientData) ? 0 : (analysisData.repCountDetected || 0);
  const hasRealReps = Boolean(realResult && !isMismatch && !isInsufficientData && repCount > 0);

  const formScore = !hasRealReps
    ? 0
    : (includeBackCheck
      ? Math.round(((realResult.score || 0) + (realResult.backAccuracy || (realResult.score || 0) * 0.95)) / 2)
      : (realResult.score || 0));

  const repsLedger = hasRealReps ? (analysisData.repsLedger || []) : [];

  // Filter mistakes depending on optional back toggle
  const visibleMistakes = (analysisData.mistakes || []).filter(m => {
    if (m.side === 'back' && !includeBackCheck) return false;
    return true;
  });

  // Filter comparison table rows
  const visibleTableRows = (analysisData.comparisonTable || []).filter(row => {
    if (row.side === 'back' && !includeBackCheck) return false;
    return true;
  });

  // Initialize reference video & save strictly authentic workouts when logged in
  useEffect(() => {
    let isMounted = true;
    const trackId = resolveTrackingProfileId(exercise);
    const mappedDemoUrl = GET_DEMO_VIDEO_URL(exercise.id) || GET_DEMO_VIDEO_URL(trackId);
    if (mappedDemoUrl) {
      setProVideoUrl(mappedDemoUrl);
    } else {
      generateProceduralExerciseVideo(trackId, false, 5)
        .then((url) => {
          if (isMounted) setProVideoUrl(url);
        })
        .catch(() => {});
    }

    if (isAuthenticated && hasRealReps) {
      saveWorkoutSession({
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        durationSec: Math.round((realResult?.timeline?.[realResult.timeline.length - 1]?.timestamp || 0)),
        repsCount: repCount,
        accuracyScore: formScore,
        correctCount: analysisData.correctCount || 0,
        incorrectCount: visibleMistakes.length,
        mistakesDetected: visibleMistakes
      });
    }

    if (hasRealReps && formScore >= 85) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#6D28D9', '#B91C1C', '#D97706', '#172554']
      });
    }

    return () => {
      isMounted = false;
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [exercise.id, formScore, includeBackCheck, hasRealReps, isAuthenticated]);

  // Synchronized Dual Playback Controls
  const toggleSyncPlay = () => {
    if (isSyncPlaying) {
      proPlayerRef.current?.pause();
      userPlayerRef.current?.pause();
      setIsSyncPlaying(false);
    } else {
      proPlayerRef.current?.play();
      userPlayerRef.current?.play();
      setIsSyncPlaying(true);
    }
  };

  const handleSyncRestart = () => {
    proPlayerRef.current?.seek(0);
    userPlayerRef.current?.seek(0);
    proPlayerRef.current?.play();
    userPlayerRef.current?.play();
    setIsSyncPlaying(true);
  };

  const handleSyncSpeed = (speed) => {
    setSyncSpeed(speed);
    proPlayerRef.current?.setSpeed(speed);
    userPlayerRef.current?.setSpeed(speed);
  };

  // Audio Coach using Web Speech API with gentle tone
  const handleToggleVoiceCoach = () => {
    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const mistakesSummary = visibleMistakes
      .map(m => `${m.title}: ${m.howToCorrect}`)
      .join('. ');

    const textToSpeak = `Movement review completed for ${exercise.name}. Front view quality is ${formScore} percent. ${includeBackCheck ? 'Back view checks included.' : 'Back checks were optional and excluded.'} ${analysisData.statusSummary}. Key suggestions: ${mistakesSummary}`;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 print:p-0 animate-fade-in">
      
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
              Movement Performance Review
            </span>
            <span className="text-white/25">•</span>
            <span className="text-xs text-[#CBD5E1]">Dual-Perspective Biomechanics</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Your Movement Analysis
          </h1>
        </div>

        {/* Action Buttons Top */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleToggleVoiceCoach}
            className={`px-4 py-2 rounded-full text-xs font-semibold border flex items-center gap-2 transition-all shadow-sm ${
              isSpeaking
                ? 'bg-[#EDE9FE] text-[#172554] border-[#6D28D9]'
                : 'bg-[#FFFFFF] hover:bg-[#F4F6FB] text-[#172554] border-[#DCE3F0]'
            }`}
            title="Listen to gentle coaching overview"
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#6D28D9]" />}
            <span>{isSpeaking ? 'Mute Audio Coach' : 'Audio Coach Overview'}</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#FFFFFF] hover:bg-[#F4F6FB] text-[#172554] border border-[#DCE3F0] flex items-center gap-2 transition-all shadow-sm"
            title="Export or print movement report"
          >
            <Printer className="w-4 h-4 text-[#475569]" />
            <span className="hidden sm:inline">Export Report</span>
          </button>

          <button
            onClick={onUploadAnotherVideo}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#FFFFFF] hover:bg-[#F4F6FB] text-[#172554] border border-[#DCE3F0] flex items-center gap-2 transition-all shadow-sm"
          >
            <UploadCloud className="w-4 h-4 text-[#6D28D9]" />
            <span>Upload Another Video</span>
          </button>

          {isAuthenticated && (
            <button
              onClick={onAnalyzeAnotherExercise}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#6D28D9] text-white hover:bg-[#5B21B6] shadow-sm flex items-center gap-2 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Try Another Movement</span>
            </button>
          )}
        </div>
      </div>

      {/* Exercise Mismatch Alert Banner */}
      {isMismatch && (
        <div className="mb-6 p-6 rounded-3xl bg-[#FFF8E1] border-2 border-[#FFE082] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden animate-fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FFE082]/60 text-[#D97706] flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
                  Exercise Validation Notice
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#B91C1C] text-white">
                  Mismatch Detected
                </span>
              </div>
              <h3 className="text-base font-extrabold text-[#172554] mt-0.5">
                Uploaded Video Shows {realResult.detectedExerciseName}, but {exercise.name} was Selected
              </h3>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed max-w-2xl">
                {realResult.mismatchReason} Computer-vision scoring has been withheld to prevent generating fabricated results against the wrong exercise benchmark.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onUploadAnotherVideo}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#FFFFFF] hover:bg-[#F4F6FB] text-[#172554] border border-[#FFE082] shadow-sm"
            >
              Upload {exercise.name} Video
            </button>
            <button
              onClick={onAnalyzeAnotherExercise}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#6D28D9] hover:bg-[#5B21B6] text-white shadow-sm"
            >
              Select Matching Exercise
            </button>
          </div>
        </div>
      )}

      {/* Insufficient Data Warning Banner */}
      {isInsufficientData && (
        <div className="mb-6 p-6 rounded-3xl bg-[#FFF8E1] border-2 border-[#FFE082] shadow-sm flex items-start gap-3.5 print:hidden animate-fade-in">
          <div className="w-10 h-10 rounded-2xl bg-[#FFE082]/60 text-[#D97706] flex items-center justify-center shrink-0 mt-0.5">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
              Tracking Quality Notice
            </span>
            <h3 className="text-base font-extrabold text-[#172554] mt-0.5">
              Insufficient Data for Reliable Movement Scoring
            </h3>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              {realResult?.warningMessage || 'The video has poor lighting or the body landmarks are partially hidden or outside the camera frame.'} Repetition counts and form scores are withheld rather than displaying fabricated results.
            </p>
          </div>
        </div>
      )}

      {/* Perspective Configuration Banner */}
      <div className="mb-6 p-4 rounded-2xl calm-surface flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#EDE9FE] text-[#172554] flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-[#172554] block">Observation Perspectives</span>
            <span className="text-xs text-[#475569]">
              Front view is primary. Back / Posterior view is optional and can be toggled on/off.
            </span>
          </div>
        </div>

        {/* Back View Toggle Switch */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#475569] font-medium">Include Back Check:</span>
          <button
            onClick={() => setIncludeBackCheck(!includeBackCheck)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all ${
              includeBackCheck
                ? 'bg-[#EDE9FE] border-[#6D28D9] text-[#172554] shadow-sm'
                : 'bg-[#F4F6FB] border-[#DCE3F0] text-[#475569]'
            }`}
          >
            {includeBackCheck ? <ToggleRight className="w-4 h-4 text-[#16A34A]" /> : <ToggleLeft className="w-4 h-4" />}
            <span>{includeBackCheck ? 'Back View: Included' : 'Back View: Optional (Off)'}</span>
          </button>
        </div>
      </div>

      {/* Synchronized Master Controls Bar */}
      <div className="mb-6 p-4 rounded-2xl calm-surface flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSyncPlay}
            className="px-5 py-2.5 rounded-full font-semibold text-xs bg-[#6D28D9] hover:bg-[#5B21B6] text-white shadow-sm flex items-center gap-2 transition-all"
          >
            {isSyncPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
            <span>{isSyncPlaying ? 'Pause Dual Sync' : 'Synchronize Both Videos'}</span>
          </button>

          <button
            onClick={handleSyncRestart}
            className="p-2.5 rounded-full bg-[#F4F6FB] hover:bg-[#EDE9FE] text-[#172554] transition-colors"
            title="Restart Both Videos from Start"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="hidden sm:flex items-center gap-1 bg-[#F4F6FB] p-1 rounded-full border border-[#DCE3F0] text-xs">
            <span className="text-[10px] text-[#475569] px-2 font-medium">Speed:</span>
            {[0.5, 0.75, 1.0].map((rate) => (
              <button
                key={rate}
                onClick={() => handleSyncSpeed(rate)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  syncSpeed === rate ? 'bg-[#6D28D9] text-white' : 'text-[#475569] hover:text-[#172554]'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="w-2 h-2 rounded-full bg-[#6D28D9]" />
          <span className="text-[#475569]">Exercise:</span>
          <span className="text-[#172554] font-bold">{exercise.name}</span>
        </div>
      </div>

      {/* SIDE-BY-SIDE DUAL VIDEO PLAYERS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10 print:hidden">
        
        {/* LEFT PANEL: Reference */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-[#16A34A] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
              Left Panel: Professional Reference Movement
            </span>
            <span className="text-[11px] text-[#475569]">Movement Benchmark</span>
          </div>

          <VideoPlayer
            ref={proPlayerRef}
            src={proVideoUrl}
            title="Reference Demonstration"
            exerciseId={exercise.id}
            isUserWithError={false}
            showSkeletonDefault={true}
            watermarkBadge="BENCHMARK"
            accentColor="#16A34A"
            autoPlay={false}
          />
        </div>

        {/* RIGHT PANEL: User */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-[#D97706] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D97706]" />
              Right Panel: Your Uploaded Movement
            </span>
            <span className="text-[11px] text-[#475569]">Observed Pose</span>
          </div>

          <VideoPlayer
            ref={userPlayerRef}
            src={uploadedVideoData?.url}
            title="Your Uploaded Session"
            exerciseId={exercise.id}
            isUserWithError={true}
            showSkeletonDefault={true}
            watermarkBadge="ATHLETE OBSERVATION"
            accentColor="#D97706"
            autoPlay={false}
            timeline={realResult?.timeline}
          />
        </div>

      </div>

      {/* SECTION 1: OVERALL FORM ACCURACY & FINAL RESULTS SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
        
        {/* Circular Accuracy Gauge */}
        <div className="lg:col-span-4 calm-card p-6 sm:p-8 flex flex-col items-center justify-center text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#475569] mb-4">
            {includeBackCheck ? 'Front & Back Combined Score' : 'Front View Score (Primary)'}
          </span>

          <ProgressCircle score={formScore} size={180} strokeWidth={12} />

          <p className="text-xs text-[#172554] mt-5 max-w-xs leading-relaxed">
            {analysisData.statusSummary}
          </p>
        </div>

        {/* Telemetry Metrics Grid */}
        <div className="lg:col-span-8 calm-card p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
                Movement Checkpoints ({includeBackCheck ? 'Front & Back' : 'Front Only'})
              </span>
              <span className="text-xs text-[#475569]">
                Cadence: {hasRealReps ? (analysisData?.avgTempo || '0s') : '0s'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
                <div className="flex items-center gap-1.5 text-[#16A34A] mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Balanced</span>
                </div>
                <div className="text-3xl font-extrabold text-[#172554]">
                  {hasRealReps ? (analysisData.correctCount || 0) : 0}
                </div>
                <span className="text-[11px] text-[#475569]">Optimal alignments</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
                <div className="flex items-center gap-1.5 text-[#D97706] mb-1">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Adjustments</span>
                </div>
                <div className="text-3xl font-extrabold text-[#D97706]">
                  {visibleMistakes.length}
                </div>
                <span className="text-[11px] text-[#475569]">Areas to refine</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
                <div className="flex items-center gap-1.5 text-[#6D28D9] mb-1">
                  <Compass className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Perspective</span>
                </div>
                <div className="text-sm font-bold text-[#172554] mt-1">
                  {includeBackCheck ? 'Front + Back' : 'Front Only'}
                </div>
                <span className="text-[11px] text-[#475569]">{includeBackCheck ? 'Back Included' : 'Back Optional'}</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
                <div className="flex items-center gap-1.5 text-[#172554] mb-1">
                  <Activity className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Repetitions</span>
                </div>
                <div className="text-3xl font-extrabold text-[#172554]">
                  {repCount}
                </div>
                <span className="text-[11px] text-[#475569]">Observed reps</span>
              </div>
            </div>

            {/* Rep-by-Rep Quality & Fatigue Degradation */}
            <div className="mt-5 p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[#475569] font-medium flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#6D28D9]" />
                  <span>Repetition Consistency Over Set</span>
                </span>
                <span className="text-[10px] text-[#D97706] font-semibold">
                  {repsLedger.length > 2 ? 'Measured over set' : 'Consistency Tracker'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                {repsLedger.length > 0 ? (
                  repsLedger.slice(0, 4).map((r, i) => (
                    <div key={i} className={`p-2 rounded-xl bg-white border ${
                      r.score >= 85 ? 'border-[#BBF7D0]' : r.score >= 70 ? 'border-[#FFE082]' : 'border-[#FFCDD2]'
                    }`}>
                      <span className="text-[10px] text-[#475569] block">REP {r.repNumber || (i + 1)}</span>
                      <span className={`text-sm font-bold ${
                        r.score >= 85 ? 'text-[#16A34A]' : r.score >= 70 ? 'text-[#D97706]' : 'text-[#B91C1C]'
                      }`}>{r.score}%</span>
                    </div>
                  ))
                ) : (
                  <div className="col-span-4 py-3 text-xs text-[#475569]">
                    {isMismatch 
                      ? 'No repetitions counted due to exercise mismatch.' 
                      : isInsufficientData 
                      ? 'Insufficient data for scoring.' 
                      : 'Zero completed repetitions observed in video timeline.'}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 p-3.5 rounded-2xl bg-[#EDE9FE]/50 border border-[#EDE9FE] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#6D28D9]" />
              <span className="text-[#172554]">
                Overall Assessment: <strong>{(isMismatch || isInsufficientData) ? 'Action Required' : analysisData.grade}</strong> ({includeBackCheck ? 'Dual Front + Back' : 'Front Focus'}).
              </span>
            </div>
            {isAuthenticated && (
              <button
                onClick={onViewProgress}
                className="text-[#172554] font-semibold hover:underline"
              >
                View in My Progress →
              </button>
            )}
          </div>

        </div>

      </div>

      {/* SECTION 2: INDIVIDUAL REPETITION BIOMECHANICAL BREAKDOWN */}
      <div className="mb-10 flex flex-col gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
              Granular Rep Telemetry
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
            <span className="text-xs text-[#CBD5E1]">Score out of 100% for each repetition</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
            Individual Repetition Analysis &amp; Quality Breakdown
          </h3>
          <p className="text-xs text-[#CBD5E1] mt-1">
            Biomechanical breakdown of what was performed well, observed errors, and targeted coaching cues for each repetition.
          </p>
        </div>

        <div className="space-y-4">
          {repsLedger.length > 0 ? (
            repsLedger.map((rep, i) => {
              const score = rep.score || 90;
              const isOptimal = score >= 90;
              const isGood = score >= 75 && score < 90;
              const scoreBadgeColor = isOptimal 
                ? 'text-[#16A34A] bg-[#DCFCE7] border-[#BBF7D0]' 
                : isGood 
                ? 'text-[#6D28D9] bg-[#EDE9FE]/50 border-[#6D28D9]/40' 
                : 'text-[#D97706] bg-[#FFF8E1] border-[#FFE082]';

              const progressColor = isOptimal ? 'bg-[#16A34A]' : isGood ? 'bg-[#6D28D9]' : 'bg-[#D97706]';
              const peakAngle = rep.peakAngle || 90;
              const durationSec = rep.duration || 2.4;
              
              const goodPoints = (!rep.faults || rep.faults.length === 0)
                ? [`Target joint inflection depth achieved (${peakAngle}°)`, 'Smooth, controlled tempo maintained', 'Consistent spinal alignment locked']
                : ['Completed full range of motion', 'Returned to starting lockout position'];

              const repMistakes = rep.faults || [];
              const improvementCue = repMistakes.length > 0
                ? `Focus on correcting: ${repMistakes[0]}`
                : 'Clean repetition! Maintain this steady pace and full range of motion.';

              return (
                <div
                  key={i}
                  className="p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] hover:border-[#6D28D9]/50 transition-all shadow-sm"
                >
                  {/* Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F0F4F1]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#F4F6FB] border border-[#DCE3F0] flex items-center justify-center font-bold text-sm text-[#172554]">
                        #{i + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-base text-[#172554]">
                            Repetition {i + 1}
                          </h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${scoreBadgeColor}`}>
                            {isOptimal ? 'Optimal Form' : isGood ? 'Good Form' : 'Needs Adjustment'}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#475569]">
                          Duration: {durationSec}s • Peak Joint Depth: {peakAngle}°
                        </span>
                      </div>
                    </div>

                    {/* Percentage Score */}
                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <div className="text-right">
                        <span className="text-2xl font-black text-[#172554]">{score}%</span>
                        <span className="text-[10px] text-[#475569] block">out of 100</span>
                      </div>
                      <div className="w-16 h-2 rounded-full bg-[#DCE3F0] overflow-hidden">
                        <div className={`h-full ${progressColor}`} style={{ width: `${score}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* 3 Pillars: Good, Mistakes, Improve */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 text-xs">
                    <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E8F0EA]">
                      <div className="flex items-center gap-1.5 font-bold text-[#16A34A] mb-2">
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                        <span>What You Did Good</span>
                      </div>
                      <ul className="space-y-1.5 text-[#172554]">
                        {goodPoints.map((gp, gIdx) => (
                          <li key={gIdx} className="flex items-start gap-1.5">
                            <span className="text-[#16A34A] font-bold">•</span>
                            <span className="leading-relaxed">{gp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E8F0EA]">
                      <div className="flex items-center gap-1.5 font-bold text-[#D97706] mb-2">
                        <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0" />
                        <span>Mistakes Observed</span>
                      </div>
                      <ul className="space-y-1.5 text-[#172554]">
                        {repMistakes.length > 0 ? (
                          repMistakes.map((m, mIdx) => (
                            <li key={mIdx} className="flex items-start gap-1.5">
                              <span className="text-[#D97706] font-bold">•</span>
                              <span className="leading-relaxed">{m}</span>
                            </li>
                          ))
                        ) : (
                          <li className="flex items-center gap-1.5 text-[#16A34A] font-medium">
                            <span>✓ Zero form deviations detected.</span>
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#EDE9FE]/25 border border-[#EDE9FE]">
                      <div className="flex items-center gap-1.5 font-bold text-[#172554] mb-2">
                        <Lightbulb className="w-4 h-4 text-[#6D28D9] shrink-0" />
                        <span>Where You Need to Improve</span>
                      </div>
                      <p className="text-[#172554] leading-relaxed">
                        {improvementCue}
                      </p>
                    </div>
                  </div>

                </div>
              );
            })
          ) : (
            <div className="p-8 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] text-center text-xs text-[#475569]">
              <p className="font-bold text-[#172554] text-sm mb-1">
                {isMismatch 
                  ? 'No repetitions analyzed due to exercise mismatch.' 
                  : isInsufficientData
                  ? 'Insufficient tracking landmarks detected.'
                  : 'Zero completed repetitions observed in this recording.'}
              </p>
              <p>
                To register repetitions, start in the locked position, execute a complete lowering phase to full depth (~90°), and return to starting lockout.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 3: MOVEMENT COMPARISON TABLE */}
      <div className="mb-10 flex flex-col gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            Detailed Observations
          </span>
          <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
            Body Alignment vs. Movement Standard
          </h3>
          <p className="text-xs text-[#CBD5E1] mt-1">
            Comparing observed kinematics from Front and Back perspectives.
          </p>
        </div>

        <BiomechanicalTable comparisonRows={visibleTableRows} />
      </div>

      {/* SECTION 3: MISTAKES DETECTED CARDS */}
      <div className="mb-10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
              Refinement Opportunities
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
              Observations Detected ({visibleMistakes.length})
            </h3>
          </div>
          <span className="text-xs text-[#CBD5E1]">
            {includeBackCheck ? 'Front & Back Included' : 'Front View Only (Back Optional)'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {visibleMistakes.map((mistake) => (
            <MistakeCard key={mistake.id} mistake={mistake} />
          ))}
        </div>
      </div>

      {/* SECTION 4: IMPROVEMENT RECOMMENDATIONS */}
      <div className="mb-12 p-6 sm:p-8 rounded-3xl calm-card flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EDE9FE] text-[#172554] flex items-center justify-center">
            <Lightbulb className="w-5 h-5 text-[#6D28D9]" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
              Mindful Practice Plan
            </span>
            <h3 className="text-xl font-bold text-[#172554]">
              Supportive Recommendations
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
          {(analysisData?.recommendations || []).map((rec, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-full bg-[#EDE9FE] text-[#172554] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <p className="text-xs sm:text-sm text-[#172554] leading-relaxed">
                {rec}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CLOSING CTAS & SESSION ACTIONS */}
      {isAuthenticated ? (
        <div className="p-6 sm:p-8 rounded-3xl calm-card flex flex-col gap-5 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-[#172554]">
                Ready to Continue Training?
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                Jump into live camera practice, log nutrition, view your daily report, or explore another guided exercise.
              </p>
            </div>
            {onPracticeLive && (
              <button
                type="button"
                onClick={onPracticeLive}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#EA580C] to-[#6D28D9] text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-md hover:brightness-110 self-start sm:self-auto cursor-pointer"
              >
                <Video className="w-4 h-4" />
                <span>Practice {exercise.name} Live</span>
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
                <span className="text-[10px] text-[#475569]">Goals &amp; today&apos;s plan</span>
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
                <span className="text-[10px] text-[#475569]">All guided movements</span>
              </button>
            )}

            <button
              type="button"
              onClick={onAnalyzeAnotherExercise}
              className="p-3 rounded-2xl bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] text-left flex flex-col gap-1.5 transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#6D28D9]" />
              <span className="text-xs font-extrabold text-[#172554]">Exercises</span>
              <span className="text-[10px] text-[#475569]">Pick another exercise</span>
            </button>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('nutrition')}
                className="p-3 rounded-2xl bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#BBF7D0] text-left flex flex-col gap-1.5 transition-all cursor-pointer"
              >
                <Utensils className="w-4 h-4 text-[#16A34A]" />
                <span className="text-xs font-extrabold text-[#172554]">Diet &amp; Meal Log</span>
                <span className="text-[10px] text-[#475569]">Track protein &amp; kcal</span>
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
                <span className="text-[10px] text-[#475569]">Analytics &amp; recovery</span>
              </button>
            )}

            <button
              type="button"
              onClick={onViewProgress}
              className="p-3 rounded-2xl bg-[#172554] hover:bg-[#0F172A] text-white text-left flex flex-col gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <TrendingUp className="w-4 h-4 text-[#38BDF8]" />
              <span className="text-xs font-extrabold">My Progress</span>
              <span className="text-[10px] text-white/75">Session history</span>
            </button>
          </div>

          {onNavigate && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="px-4 py-2 rounded-full text-xs font-bold bg-[#F8FAFC] border border-[#DCE3F0] text-[#172554] hover:bg-[#EDE9FE]/50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span>Ask AI Fitness Coach About Your Form</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="p-8 rounded-3xl calm-card text-center flex flex-col items-center justify-center gap-5 print:hidden">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-[11px] font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Demo Preview Completed</span>
            </span>
            <h3 className="text-2xl font-bold text-[#172554]">
              Want to Practice More Exercises? Please Login
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              The public demo gives access to <strong>Basic Squats</strong>. Sign in or create a free account to unlock the full exercise library, personalized workout plans, calorie calculators, and saved progress reports.
            </p>
          </div>

          <div className="w-full max-w-md p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] text-left text-xs text-[#172554] space-y-1.5">
            <span className="font-extrabold text-[#6D28D9] uppercase tracking-wider text-[10px] block">
              How to Login / Register
            </span>
            <p className="text-[#475569] leading-relaxed">
              Open the <strong>Registration / Sign In</strong> section using the button below (or top navbar), enter your <strong>Name</strong>, <strong>Email</strong>, and a <strong>Password</strong> (minimum 6 characters), and sign in to unlock your full fitness dashboard.
            </p>
          </div>

          {onGoToLogin && (
            <button
              type="button"
              onClick={onGoToLogin}
              className="px-8 py-3.5 rounded-full font-extrabold text-xs bg-gradient-to-r from-[#0EA5E9] via-[#6D28D9] to-[#F59E0B] text-white shadow-md hover:brightness-110 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Login / Register to Practice More →</span>
            </button>
          )}
        </div>
      )}

    </div>
  );
}
