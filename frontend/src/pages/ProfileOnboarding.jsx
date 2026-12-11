import React, { useState, useEffect } from 'react';
import {
  User, Target, Dumbbell, HeartPulse, Calculator, CheckCircle2,
  AlertTriangle, Edit3, RotateCcw, ArrowRight, ArrowLeft, Info, Droplets
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PRIMARY_GOALS = [
  'Muscle gain', 'Fat loss', 'Weight maintenance', 'Strength', 'Endurance', 'General fitness'
];
const SECONDARY_GOALS = [
  'Posture & Mobility', 'Core Stability', 'Athletic Conditioning', 'Daily Step Habit', 'Stress Relief'
];
const EQUIPMENT_OPTIONS = [
  'No equipment', 'Dumbbells', 'Barbell', 'Resistance bands', 'Cable machine',
  'Bench', 'Smith machine', 'Kettlebell', 'Pull-up bar', 'Gym machines'
];
const ALLERGY_OPTIONS = ['dairy', 'gluten', 'nuts', 'soy', 'eggs', 'fish'];

export default function ProfileOnboarding({ onNavigate }) {
  const { profile, metrics, saveProfile, updateTargets } = useAuth();

  const [step, setStep] = useState(1); // 1: Body, 2: Goals & Training, 3: Lifestyle & Safety
  const [wizardMode, setWizardMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Editable Nutrition Override state
  const [editingTargets, setEditingTargets] = useState(false);
  const [targetForm, setTargetForm] = useState({ calories: 2000, proteinG: 120, carbsG: 220, fatG: 65 });

  const [form, setForm] = useState({
    name: '',
    age: 28,
    sex: 'male',
    heightCm: 170,
    currentWeightKg: 70,
    targetWeightKg: '',
    experience: 'Beginner',
    primaryGoal: 'General fitness',
    secondaryGoals: [],
    availableEquipment: ['No equipment'],
    workoutLocation: 'Home',
    daysPerWeek: 3,
    preferredDurationMin: 30,
    activityLevel: 'light',
    dietaryPreference: 'Balanced',
    allergies: [],
    budgetTier: 'Moderate',
    sleepHours: 7.5,
    injuriesLimitations: ''
  });

  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name || '',
        age: profile.age ?? 28,
        sex: profile.sex || 'male',
        heightCm: profile.heightCm ?? 170,
        currentWeightKg: profile.currentWeightKg ?? 70,
        targetWeightKg: profile.targetWeightKg ?? '',
        experience: profile.experience || 'Beginner',
        primaryGoal: profile.primaryGoal || 'General fitness',
        secondaryGoals: profile.secondaryGoals || [],
        availableEquipment: profile.availableEquipment?.length ? profile.availableEquipment : ['No equipment'],
        workoutLocation: profile.workoutLocation || 'Home',
        daysPerWeek: profile.daysPerWeek ?? 3,
        preferredDurationMin: profile.preferredDurationMin ?? 30,
        activityLevel: profile.activityLevel || 'light',
        dietaryPreference: profile.dietaryPreference || 'Balanced',
        allergies: profile.allergies || [],
        budgetTier: profile.budgetTier || 'Moderate',
        sleepHours: profile.sleepHours ?? 7.5,
        injuriesLimitations: profile.injuriesLimitations || ''
      });
      setWizardMode(!profile.onboardingCompleted);
    }
  }, [profile]);

  useEffect(() => {
    if (metrics?.recommended) {
      setTargetForm({
        calories: metrics.recommended.calories,
        proteinG: metrics.recommended.proteinG,
        carbsG: metrics.recommended.carbsG,
        fatG: metrics.recommended.fatG
      });
    }
  }, [metrics]);

  const toggleArrayValue = (field, value) => {
    setForm(prev => {
      const current = prev[field] || [];
      const exists = current.includes(value);
      const updated = exists ? current.filter(v => v !== value) : [...current, value];
      if (field === 'availableEquipment' && updated.length === 0) {
        return { ...prev, [field]: ['No equipment'] };
      }
      return { ...prev, [field]: updated };
    });
  };

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await saveProfile({
        ...form,
        age: Number(form.age),
        heightCm: Number(form.heightCm),
        currentWeightKg: Number(form.currentWeightKg),
        targetWeightKg: form.targetWeightKg === '' ? null : Number(form.targetWeightKg),
        daysPerWeek: Number(form.daysPerWeek),
        preferredDurationMin: Number(form.preferredDurationMin),
        sleepHours: Number(form.sleepHours),
        onboardingCompleted: true
      });
      setWizardMode(false);
      setStatusMsg('Profile & fitness calculations saved!');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCustomTargets = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      await updateTargets(targetForm);
      setEditingTargets(false);
      setStatusMsg('Custom nutrition targets updated.');
    } catch (err) {
      setErrorMsg(err.message || 'Could not update targets.');
    }
  };

  const handleResetTargets = async () => {
    setErrorMsg('');
    try {
      await updateTargets({ resetToRecommended: true });
      setEditingTargets(false);
      setStatusMsg('Reset nutrition targets to calculated recommendations.');
    } catch (err) {
      setErrorMsg(err.message || 'Could not reset targets.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-8">

      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Smart User Profile & Biometric Calculator
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              {wizardMode ? 'Personalize Your Fitness Ecosystem' : 'My Profile & Fitness Calculator'}
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1 max-w-2xl">
              {wizardMode
                ? 'Complete this 3-step onboarding so your workouts, nutrition targets, and AI coaching adapt to your exact body & schedule.'
                : 'Update your profile anytime. All workout plans, calorie estimates, and AI reports recalculate automatically.'}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {!wizardMode && (
              <button
                onClick={() => { setWizardMode(true); setStep(1); }}
                className="px-4 py-2.5 rounded-full glass-dark hover:bg-white/20 text-white text-xs font-bold"
              >
                Guided Setup
              </button>
            )}
            {onNavigate && (
              <button
                onClick={() => onNavigate('planner')}
                className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <span>Generate Workout Plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* LEFT (7 cols): Profile Onboarding / Editor Form */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-7 calm-card p-6 sm:p-7 space-y-6">
          {wizardMode && (
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
              {[1, 2, 3].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStep(s)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    step === s
                      ? 'bg-[#6D28D9] text-white shadow-sm'
                      : step > s
                        ? 'bg-[#EDE9FE] text-[#6D28D9]'
                        : 'bg-[#F8FAFC] text-[#64748B]'
                  }`}
                >
                  {s === 1 ? '1. Body Metrics' : s === 2 ? '2. Goals & Setup' : '3. Lifestyle & Safety'}
                </button>
              ))}
            </div>
          )}

          {/* Section 1: Body Metrics */}
          {(!wizardMode || step === 1) && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#172554] font-extrabold text-sm">
                <User className="w-4 h-4 text-[#6D28D9]" />
                <span>Personal & Body Measurements</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#475569] mb-1">Age (yrs)</label>
                    <input
                      type="number"
                      min="13"
                      max="95"
                      required
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#475569] mb-1">Sex (BMR calc)</label>
                    <select
                      value={form.sex}
                      onChange={(e) => setForm({ ...form, sex: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Prefer neutral</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Height (cm)</label>
                  <input
                    type="number"
                    min="100"
                    max="240"
                    step="0.5"
                    required
                    value={form.heightCm}
                    onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Current Weight (kg)</label>
                  <input
                    type="number"
                    min="30"
                    max="300"
                    step="0.1"
                    required
                    value={form.currentWeightKg}
                    onChange={(e) => setForm({ ...form, currentWeightKg: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Target Weight (kg, opt)</label>
                  <input
                    type="number"
                    min="30"
                    max="300"
                    step="0.1"
                    placeholder="Optional"
                    value={form.targetWeightKg}
                    onChange={(e) => setForm({ ...form, targetWeightKg: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Goals & Training */}
          {(!wizardMode || step === 2) && (
            <div className="space-y-4 pt-2 border-t border-[#E2E8F0]">
              <div className="flex items-center gap-2 text-[#172554] font-extrabold text-sm">
                <Target className="w-4 h-4 text-[#B91C1C]" />
                <span>Goals, Experience & Training Setup</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Experience Level</label>
                  <select
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Primary Fitness Goal</label>
                  <select
                    value={form.primaryGoal}
                    onChange={(e) => setForm({ ...form, primaryGoal: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  >
                    {PRIMARY_GOALS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5">Secondary Fitness Goals</label>
                <div className="flex flex-wrap gap-2">
                  {SECONDARY_GOALS.map(g => {
                    const active = form.secondaryGoals.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleArrayValue('secondaryGoals', g)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                          active ? 'bg-[#6D28D9] text-white border-[#6D28D9]' : 'bg-[#F8FAFC] text-[#475569] border-[#DCE3F0]'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Workout Location</label>
                  <select
                    value={form.workoutLocation}
                    onChange={(e) => setForm({ ...form, workoutLocation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  >
                    <option value="Home">Home</option>
                    <option value="Gym">Gym</option>
                    <option value="Outdoor">Outdoor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Workout Days / Week</label>
                  <select
                    value={form.daysPerWeek}
                    onChange={(e) => setForm({ ...form, daysPerWeek: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  >
                    {[2, 3, 4, 5, 6].map(d => <option key={d} value={d}>{d} days / week</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Session Duration (min)</label>
                  <select
                    value={form.preferredDurationMin}
                    onChange={(e) => setForm({ ...form, preferredDurationMin: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  >
                    {[10, 15, 30, 45, 60].map(m => <option key={m} value={m}>{m} minutes</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5 flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Available Equipment</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {EQUIPMENT_OPTIONS.map(eq => {
                    const active = form.availableEquipment.includes(eq);
                    return (
                      <button
                        key={eq}
                        type="button"
                        onClick={() => toggleArrayValue('availableEquipment', eq)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                          active ? 'bg-[#172554] text-white border-[#172554]' : 'bg-[#F8FAFC] text-[#475569] border-[#DCE3F0]'
                        }`}
                      >
                        {eq}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Lifestyle, Nutrition & Safety */}
          {(!wizardMode || step === 3) && (
            <div className="space-y-4 pt-2 border-t border-[#E2E8F0]">
              <div className="flex items-center gap-2 text-[#172554] font-extrabold text-sm">
                <HeartPulse className="w-4 h-4 text-[#D97706]" />
                <span>Daily Activity, Diet, Sleep & Physical Safety</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Daily Activity Level</label>
                  <select
                    value={form.activityLevel}
                    onChange={(e) => setForm({ ...form, activityLevel: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  >
                    <option value="sedentary">Sedentary (desk job)</option>
                    <option value="light">Lightly Active (1–3 sessions/wk)</option>
                    <option value="moderate">Moderately Active (3–5 sessions/wk)</option>
                    <option value="active">Very Active (6–7 sessions/wk)</option>
                    <option value="very_active">Athlete / Physical Job</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Dietary Preference</label>
                  <select
                    value={form.dietaryPreference}
                    onChange={(e) => setForm({ ...form, dietaryPreference: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  >
                    <option value="Balanced">Balanced (All Foods)</option>
                    <option value="High-Protein">High-Protein</option>
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Eggetarian">Eggetarian</option>
                    <option value="Vegan">Vegan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Typical Sleep Duration (hours)</label>
                  <input
                    type="number"
                    min="3"
                    max="14"
                    step="0.5"
                    value={form.sleepHours}
                    onChange={(e) => setForm({ ...form, sleepHours: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1">Meal Budget Preference</label>
                  <select
                    value={form.budgetTier}
                    onChange={(e) => setForm({ ...form, budgetTier: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                  >
                    <option value="Budget">Budget-Friendly</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Premium">Flexible / Premium</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5">Food Allergies / Restrictions</label>
                <div className="flex flex-wrap gap-2">
                  {ALLERGY_OPTIONS.map(al => {
                    const active = form.allergies.includes(al);
                    return (
                      <button
                        key={al}
                        type="button"
                        onClick={() => toggleArrayValue('allergies', al)}
                        className={`px-3 py-1 rounded-full text-xs font-bold border capitalize ${
                          active ? 'bg-[#B91C1C] text-white border-[#B91C1C]' : 'bg-[#F8FAFC] text-[#475569] border-[#DCE3F0]'
                        }`}
                      >
                        {al}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">
                  Existing Injuries, Physical Limitations, or Restrictions
                </label>
                <textarea
                  rows={2}
                  value={form.injuriesLimitations}
                  onChange={(e) => setForm({ ...form, injuriesLimitations: e.target.value })}
                  placeholder="e.g., mild right knee sensitivity, lower back stiffness, wrist discomfort..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
                />
                <p className="text-[11px] text-[#64748B] mt-1">
                  Mentioning knee, lower back, shoulder, wrist, or ankle limitations automatically adapts your generated workout plans.
                </p>
              </div>
            </div>
          )}

          {/* Wizard / Save Buttons */}
          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
            {wizardMode && step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-5 py-2.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#172554] flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
            ) : <div />}

            {wizardMode && step < 3 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="px-6 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="px-7 py-3 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-2 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{saving ? 'Calculating & Saving...' : 'Save Profile & Recalculate'}</span>
              </button>
            )}
          </div>
        </form>

        {/* RIGHT (5 cols): Intelligent Fitness Calculator */}
        <div className="lg:col-span-5 space-y-5">
          <div className="calm-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#6D28D9]" />
                <h2 className="text-lg font-black text-[#172554]">Intelligent Fitness Calculator</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingTargets(!editingTargets)}
                className="text-xs font-bold text-[#6D28D9] hover:text-[#172554] flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editingTargets ? 'Cancel' : 'Edit Targets'}</span>
              </button>
            </div>

            {metrics ? (
              <div className="space-y-4">
                {/* Key Biometric Estimates */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <span className="text-[10px] font-bold uppercase text-[#64748B] block">BMI (Screening)</span>
                    <span className="text-xl font-black text-[#172554]">{metrics.bmi}</span>
                    <span className="text-[10px] text-[#475569] block truncate">{metrics.bmiCategory}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <span className="text-[10px] font-bold uppercase text-[#64748B] block">BMR (Resting)</span>
                    <span className="text-xl font-black text-[#172554]">{metrics.bmr}</span>
                    <span className="text-[10px] text-[#475569] block">kcal / day</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <span className="text-[10px] font-bold uppercase text-[#64748B] block">Est. TDEE</span>
                    <span className="text-xl font-black text-[#6D28D9]">{metrics.tdee}</span>
                    <span className="text-[10px] text-[#475569] block">kcal / day</span>
                  </div>
                </div>

                {/* Goal Calorie & Macro Targets */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-[#172554] to-[#0F172A] text-white">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FCD34D]">
                      Daily Target ({metrics.inputsUsed.goal})
                    </span>
                    {metrics.recommended.isCustomized && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/15 font-bold">Custom</span>
                    )}
                  </div>
                  <div className="text-3xl font-black">
                    {metrics.recommended.calories} <span className="text-sm font-semibold text-[#CBD5E1]">kcal / day</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-white/10 text-center">
                    <div>
                      <span className="text-sm font-black text-[#A78BFA] block">{metrics.recommended.proteinG}g</span>
                      <span className="text-[10px] text-[#94A3B8]">Protein</span>
                    </div>
                    <div>
                      <span className="text-sm font-black text-[#FCD34D] block">{metrics.recommended.carbsG}g</span>
                      <span className="text-[10px] text-[#94A3B8]">Carbs</span>
                    </div>
                    <div>
                      <span className="text-sm font-black text-[#FCA5A5] block">{metrics.recommended.fatG}g</span>
                      <span className="text-[10px] text-[#94A3B8]">Fat</span>
                    </div>
                    <div>
                      <span className="text-sm font-black text-[#38BDF8] flex items-center justify-center gap-0.5">
                        <Droplets className="w-3 h-3" />
                        {(metrics.recommended.hydrationMl / 1000).toFixed(1)}L
                      </span>
                      <span className="text-[10px] text-[#94A3B8]">Water est.</span>
                    </div>
                  </div>
                </div>

                {/* Custom Target Editor */}
                {editingTargets && (
                  <form onSubmit={handleSaveCustomTargets} className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] space-y-3">
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="block font-bold text-[#475569] mb-1">Calories (kcal)</label>
                        <input
                          type="number"
                          min="1200"
                          max="6000"
                          value={targetForm.calories}
                          onChange={(e) => setTargetForm({ ...targetForm, calories: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#DCE3F0] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-[#475569] mb-1">Protein (g)</label>
                        <input
                          type="number"
                          min="30"
                          max="400"
                          value={targetForm.proteinG}
                          onChange={(e) => setTargetForm({ ...targetForm, proteinG: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#DCE3F0] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-[#475569] mb-1">Carbs (g)</label>
                        <input
                          type="number"
                          min="30"
                          max="700"
                          value={targetForm.carbsG}
                          onChange={(e) => setTargetForm({ ...targetForm, carbsG: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#DCE3F0] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-[#475569] mb-1">Fat (g)</label>
                        <input
                          type="number"
                          min="20"
                          max="250"
                          value={targetForm.fatG}
                          onChange={(e) => setTargetForm({ ...targetForm, fatG: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#DCE3F0] bg-white"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleResetTargets}
                        className="text-xs font-bold text-[#475569] hover:text-[#172554] flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset to Calculated</span>
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-full bg-[#6D28D9] text-white text-xs font-bold"
                      >
                        Save Custom Targets
                      </button>
                    </div>
                  </form>
                )}

                {/* Weekly Progress Trend */}
                <div className="p-3.5 rounded-2xl bg-[#FEF3C7]/40 border border-[#FDE68A] text-xs text-[#172554]">
                  <strong className="block mb-0.5">Weekly Trend Projection & Observation</strong>
                  <p className="text-[#475569]">
                    Projected safe pace: <strong>{metrics.weeklyTrend.projectedKgPerWeek > 0 ? `+${metrics.weeklyTrend.projectedKgPerWeek}` : metrics.weeklyTrend.projectedKgPerWeek} kg/week</strong>. {metrics.weeklyTrend.note}
                  </p>
                </div>

                {/* Calculation Methods, Assumptions & Limitations */}
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs space-y-2">
                  <div className="font-bold text-[#172554] flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-[#6D28D9]" />
                    <span>Methodology, Assumptions & Limitations</span>
                  </div>
                  <p className="text-[#475569]"><strong>BMR:</strong> {metrics.methodology.bmrFormula}</p>
                  <p className="text-[#475569]"><strong>TDEE:</strong> {metrics.methodology.tdeeMethod}</p>
                  <p className="text-[#475569]"><strong>Strategy:</strong> {metrics.methodology.goalStrategy}</p>
                  <ul className="list-disc pl-4 text-[#64748B] space-y-1 pt-1">
                    {metrics.methodology.limitations.map((lim, i) => <li key={i}>{lim}</li>)}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">Save your profile to view your personalized estimates.</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
