import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import AboutModal from './components/AboutModal';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { api } from './utils/api';

import Welcome from './pages/Welcome';
import Dashboard from './pages/Dashboard';
import ProfileOnboarding from './pages/ProfileOnboarding';
import ExerciseLibrary from './pages/ExerciseLibrary';
import WorkoutPlanner from './pages/WorkoutPlanner';
import ActiveWorkout from './pages/ActiveWorkout';
import WeightTracker from './pages/WeightTracker';
import WalkingTracker from './pages/WalkingTracker';
import NutritionPlanner from './pages/NutritionPlanner';
import ProgressReports from './pages/ProgressReports';
import FitnessAssistant from './pages/FitnessAssistant';
import SettingsPage from './pages/SettingsPage';

import ExerciseDemo from './pages/ExerciseDemo';
import LiveCoachSession from './pages/LiveCoachSession';
import VideoUpload from './pages/VideoUpload';
import AnalysisResults from './pages/AnalysisResults';
import WorkoutSummary from './pages/WorkoutSummary';
import MyProgress from './pages/MyProgress';
import BackCameraNode from './pages/BackCameraNode';

import { EXERCISES } from './data/exercises';
import { initPoseLandmarker } from './utils/poseDetection';
import { getDailyGoal } from './utils/storage';

function AppShell() {
  const { isAuthenticated } = useAuth();

  // Navigation State:
  // 'welcome' | 'dashboard' | 'profile' | 'exercises' | 'planner' | 'active-workout'
  // | 'nutrition' | 'weight' | 'walking' | 'reports' | 'assistant' | 'settings'
  // | 'demo' | 'live-coach' | 'upload' | 'analysis' | 'workout-summary' | 'my-progress' | 'back-camera-node'
  const [currentScreen, setCurrentScreen] = useState('welcome');
  const [activeSection, setActiveSection] = useState('section-home');
  const [joinSessionCode, setJoinSessionCode] = useState('');

  // Active planned day or quick exercise for ActiveWorkout
  const [activePlanDayContext, setActivePlanDayContext] = useState(null);
  const [quickWorkoutExercise, setQuickWorkoutExercise] = useState(null);

  // Detect ?join=CODE in URL query params on initial load
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.location) {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('join');
        if (code) {
          setJoinSessionCode(code.trim().toUpperCase());
          setCurrentScreen('back-camera-node');
        }
      }
    } catch (e) { }
  }, []);

  // Active Camera Exercise Selection
  const [selectedExercise, setSelectedExercise] = useState(EXERCISES[0]);
  const [demoReturnScreen, setDemoReturnScreen] = useState('exercises');
  const [uploadedVideoData, setUploadedVideoData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [dailyGoal, setDailyGoal] = useState(getDailyGoal());
  const [aboutModalOpen, setAboutModalOpen] = useState(false);

  // Initialize MediaPipe Pose Landmarker in the background
  useEffect(() => {
    initPoseLandmarker().catch(() => { });
  }, []);

  useEffect(() => {
    setDailyGoal(getDailyGoal());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentScreen]);

  // Navigation Handlers
  const handleStartMoving = () => {
    setCurrentScreen('dashboard');
  };

  const handleExploreExercises = () => {
    setCurrentScreen('exercises');
  };

  const handleSelectExercise = (exercise) => {
    setDemoReturnScreen('exercises');
    setSelectedExercise(exercise);
    setCurrentScreen('demo');
  };

  const handleStartDemo = () => {
    const basicSquat = EXERCISES.find((ex) => ex.id === 'basic-squats') || EXERCISES[0];
    setDemoReturnScreen('welcome');
    setSelectedExercise(basicSquat);
    setCurrentScreen('demo');
  };

  const handleStartLiveSession = () => {
    setCurrentScreen('live-coach');
  };

  const handleProceedToUpload = () => {
    setCurrentScreen('upload');
  };

  const handleAnalysisComplete = () => {
    setCurrentScreen('analysis');
  };

  const handleFinishWorkout = (summary) => {
    setSummaryData(summary);
    setDailyGoal(getDailyGoal());
    setCurrentScreen('workout-summary');

    // Sync Live AI Pose session into persistent SQLite database
    if (summary) {
      api.createSession({
        title: `Live AI Coach: ${summary.exerciseName || selectedExercise?.name || 'Movement'}`,
        status: 'completed',
        durationSec: summary.durationSec || 0,
        totalReps: summary.repsCount || 0,
        avgFormScore: summary.accuracyScore ?? null,
        exercises: [
          {
            exerciseId: summary.exerciseId || selectedExercise?.id || 'basic-squats',
            name: summary.exerciseName || selectedExercise?.name || 'Movement',
            status: 'completed',
            targetSets: 1,
            targetReps: String(summary.repsCount || 10),
            totalReps: summary.repsCount || 0,
            formScore: summary.accuracyScore ?? null,
            sets: [{ reps: summary.repsCount || 0, weightKg: 0, restSec: 60, completed: true }]
          }
        ]
      }).catch(() => { });
    }
  };

  const handleStartPlannedDay = (plan, day) => {
    setQuickWorkoutExercise(null);
    setActivePlanDayContext({ plan, day });
    setCurrentScreen('active-workout');
  };

  const handleStartQuickWorkout = (exercise) => {
    setActivePlanDayContext(null);
    setQuickWorkoutExercise(exercise);
    setCurrentScreen('active-workout');
  };

  const handleViewProgress = () => {
    setCurrentScreen('my-progress');
  };

  const handleAnalyzeAnotherExercise = () => {
    setCurrentScreen('exercises');
  };

  const handleUploadAnotherVideo = () => {
    setCurrentScreen('upload');
  };

  const handleSelectSection = (sectionId) => {
    setActiveSection(sectionId);
    if (currentScreen !== 'welcome') {
      setCurrentScreen('welcome');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleReturnHome = () => {
    setActiveSection('section-home');
    setCurrentScreen('welcome');
  };

  return (
    <div className="min-h-screen bg-[#EEF2F9] text-[#172554] flex flex-col font-sans selection:bg-[#EDE9FE] selection:text-[#6D28D9]">

      <Navbar
        currentScreen={currentScreen}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onNavigate={setCurrentScreen}
      />

      <main className={`flex-1 w-full ${currentScreen !== 'welcome' ? 'pt-24' : ''}`}>
        <ErrorBoundary onReset={handleReturnHome}>
          <div key={currentScreen} className="animate-page-enter">
            {currentScreen === 'welcome' && (
              <Welcome
                onStartMoving={() => setCurrentScreen('dashboard')}
                onExploreExercises={handleExploreExercises}
                onStartDemo={handleStartDemo}
                onNavigate={setCurrentScreen}
                onActiveSectionChange={setActiveSection}
              />
            )}

            {currentScreen === 'dashboard' && (
              <Dashboard
                onNavigate={setCurrentScreen}
                onStartPlannedDay={handleStartPlannedDay}
              />
            )}

            {currentScreen === 'profile' && (
              <ProfileOnboarding onNavigate={setCurrentScreen} />
            )}

            {currentScreen === 'exercises' && (
              <ExerciseLibrary
                onLaunchCameraExercise={handleSelectExercise}
                onStartQuickWorkout={handleStartQuickWorkout}
              />
            )}

            {currentScreen === 'planner' && (
              <WorkoutPlanner
                onStartPlannedDay={handleStartPlannedDay}
                onNavigate={setCurrentScreen}
              />
            )}

            {currentScreen === 'active-workout' && (
              <ActiveWorkout
                initialPlanDay={activePlanDayContext}
                initialSingleExercise={quickWorkoutExercise}
                onLaunchCameraExercise={handleSelectExercise}
                onNavigate={setCurrentScreen}
              />
            )}

            {currentScreen === 'weight' && <WeightTracker />}
            {currentScreen === 'walking' && <WalkingTracker />}
            {currentScreen === 'nutrition' && <NutritionPlanner />}
            {currentScreen === 'reports' && <ProgressReports onNavigate={setCurrentScreen} />}
            {currentScreen === 'assistant' && <FitnessAssistant />}
            {currentScreen === 'settings' && <SettingsPage onNavigate={setCurrentScreen} />}

            {currentScreen === 'demo' && selectedExercise && (
              <ExerciseDemo
                exercise={selectedExercise}
                onStartLiveSession={handleStartLiveSession}
                onProceedToUpload={handleProceedToUpload}
                onBack={() => setCurrentScreen(demoReturnScreen)}
              />
            )}

            {currentScreen === 'live-coach' && selectedExercise && (
              <LiveCoachSession
                exercise={selectedExercise}
                onFinishWorkout={handleFinishWorkout}
                onBack={() => setCurrentScreen('demo')}
              />
            )}

            {currentScreen === 'upload' && selectedExercise && (
              <VideoUpload
                exercise={selectedExercise}
                uploadedVideoData={uploadedVideoData}
                setUploadedVideoData={setUploadedVideoData}
                onAnalysisComplete={handleAnalysisComplete}
                onBack={() => setCurrentScreen('demo')}
              />
            )}

            {currentScreen === 'analysis' && selectedExercise && (
              <AnalysisResults
                exercise={selectedExercise}
                uploadedVideoData={uploadedVideoData}
                onAnalyzeAnotherExercise={handleAnalyzeAnotherExercise}
                onUploadAnotherVideo={handleUploadAnotherVideo}
                onViewProgress={handleViewProgress}
              />
            )}

            {currentScreen === 'workout-summary' && (
              <WorkoutSummary
                summaryData={summaryData}
                onViewProgress={handleViewProgress}
                onTryAnotherExercise={handleAnalyzeAnotherExercise}
                onReturnHome={handleReturnHome}
                onViewAnalysis={() => setCurrentScreen('analysis')}
              />
            )}

            {currentScreen === 'my-progress' && (
              <MyProgress
                onSelectExercise={handleSelectExercise}
                onStartWorkout={handleStartMoving}
              />
            )}

            {currentScreen === 'back-camera-node' && (
              <BackCameraNode
                initialSessionCode={joinSessionCode}
                onBack={handleReturnHome}
              />
            )}
          </div>
        </ErrorBoundary>
      </main>

      <AboutModal
        isOpen={aboutModalOpen}
        onClose={() => setAboutModalOpen(false)}
      />

    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
