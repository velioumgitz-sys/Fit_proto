import React, { useState, useEffect } from 'react';
import {
  Utensils, Search, Droplets, Plus, Trash2, Sparkles, Info, AlertCircle, CheckCircle2,
  MapPin, Building2, Camera, BarChart3, ChevronDown, ChevronUp, Flame, Activity, Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import {
  DietOnboardingPanel,
  PgMenuAnalyzerPanel,
  FoodMediaUploadPanel,
  WeeklyNutritionReportPanel
} from '../components/RegionalDietPanels';

const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner', 'Additional Snacks'];

export default function NutritionPlanner() {
  const { metrics, profile, refreshProfile } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [activeTab, setActiveTab] = useState('regional-plan'); // 'regional-plan' | 'setup' | 'pg-menu' | 'diary' | 'weekly'

  // Daily Logs & Food Catalog State
  const [logs, setLogs] = useState([]);
  const [history, setHistory] = useState([]);
  const [water, setWater] = useState({ mlTotal: 0, targetMl: 2500 });
  const [foods, setFoods] = useState([]);
  const [foodSearch, setFoodSearch] = useState('');
  const [dietFilter, setDietFilter] = useState('All');

  // Regional Diet, Onboarding, PG Menu & Weekly Report State
  const [dietForm, setDietForm] = useState({
    country: 'India',
    state: 'Tamil Nadu',
    city: '',
    area: '',
    livingSituation: 'home',
    dietMode: 'regional',
    cookingSetup: 'Full kitchen',
    dietaryPreference: profile?.dietaryPreference || 'Balanced',
    budgetTier: profile?.budgetTier || 'Moderate',
    weeklyEmailConsent: false
  });
  const [planBundle, setPlanBundle] = useState(null);
  const [pgMenus, setPgMenus] = useState([]);
  const [weeklyBundle, setWeeklyBundle] = useState(null);
  const [expandedRecipeIdx, setExpandedRecipeIdx] = useState(0);
  const [displayModeChoice, setDisplayModeChoice] = useState('active'); // 'active' | 'alternate'

  const [selectedMealType, setSelectedMealType] = useState('Breakfast');
  const [servingsMap, setServingsMap] = useState({});
  const [customFood, setCustomFood] = useState({ foodName: '', calories: '', proteinG: '', carbsG: '', fatG: '', fibreG: '' });
  const [savingSetup, setSavingSetup] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    loadAllForDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    api.getFoods({ search: foodSearch, diet: dietFilter })
      .then(res => setFoods(res.foods || []))
      .catch(() => {});
  }, [foodSearch, dietFilter]);

  async function loadAllForDate(date) {
    try {
      const [dayRes, profRes, planRes, pgRes, weekRes] = await Promise.all([
        api.getNutritionLogs(date),
        api.getDietProfile().catch(() => null),
        api.getRegionalDietPlan(date).catch(() => null),
        api.getPgMenus().catch(() => ({ menus: [] })),
        api.getWeeklyNutritionReport(date).catch(() => null)
      ]);

      setLogs(dayRes.logs || []);
      setHistory(dayRes.history || []);
      setWater(dayRes.water || { mlTotal: 0, targetMl: metrics?.recommended?.hydrationMl || 2500 });

      if (profRes?.dietProfile) {
        const dp = profRes.dietProfile;
        setDietForm({
          country: dp.country || 'India',
          state: dp.state || 'Tamil Nadu',
          city: dp.city || '',
          area: dp.area || '',
          livingSituation: dp.livingSituation || 'home',
          dietMode: dp.dietMode || 'regional',
          cookingSetup: dp.cookingSetup || 'Full kitchen',
          dietaryPreference: profRes.existingFitnessProfile?.dietaryPreference || profile?.dietaryPreference || 'Balanced',
          budgetTier: profRes.existingFitnessProfile?.budgetTier || profile?.budgetTier || 'Moderate',
          weeklyEmailConsent: Boolean(dp.weeklyEmailConsent)
        });
      }

      if (planRes) setPlanBundle(planRes);
      if (pgRes?.menus) setPgMenus(pgRes.menus);
      if (weekRes) setWeeklyBundle(weekRes);
    } catch (err) {
      setError(err.message || 'Failed to load nutrition data.');
    }
  }

  const adjusted = planBundle?.plan?.adjustedTargets || {};
  const calTarget = adjusted.calories || metrics?.recommended?.calories || 2000;
  const proteinTarget = adjusted.proteinG || metrics?.recommended?.proteinG || 120;
  const carbsTarget = adjusted.carbsG || metrics?.recommended?.carbsG || 220;
  const fatTarget = adjusted.fatG || metrics?.recommended?.fatG || 65;
  const fibreTarget = adjusted.fibreG || 28;
  const waterTarget = adjusted.hydrationMl || metrics?.recommended?.hydrationMl || water.targetMl || 2500;

  const totals = logs.reduce(
    (acc, item) => ({
      calories: acc.calories + Number(item.calories || 0),
      proteinG: acc.proteinG + Number(item.proteinG || 0),
      carbsG: acc.carbsG + Number(item.carbsG || 0),
      fatG: acc.fatG + Number(item.fatG || 0),
      fibreG: acc.fibreG + Number(item.fibreG || 0)
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
  );

  const handleSaveDietSetup = async (e) => {
    e.preventDefault();
    setSavingSetup(true);
    setError('');
    setStatusMsg('');
    try {
      await api.updateDietProfile(dietForm);
      await refreshProfile();
      await loadAllForDate(selectedDate);
      setStatusMsg('Location, living situation, and regional diet preferences saved.');
      setActiveTab(dietForm.livingSituation === 'pg' && pgMenus.length === 0 ? 'pg-menu' : 'regional-plan');
    } catch (err) {
      setError(err.message || 'Could not save diet preferences.');
    } finally {
      setSavingSetup(false);
    }
  };

  const handleSavePgMenu = async (payload) => {
    setError('');
    const res = await api.savePgMenu(payload);
    await loadAllForDate(selectedDate);
    setStatusMsg('PG weekly menu analysed and synced to your daily recommendations.');
    return res;
  };

  const handleDeletePgMenu = async (id) => {
    try {
      await api.deletePgMenu(id);
      await loadAllForDate(selectedDate);
      setStatusMsg('PG menu removed.');
    } catch (err) {
      setError(err.message || 'Failed to delete PG menu.');
    }
  };

  const handleLogFoodItem = async (food, mealTypeOverride = null, servingsOverride = null) => {
    setError('');
    setStatusMsg('');
    const servings = servingsOverride ?? Number(servingsMap[food.id] || 1);
    try {
      await api.addNutritionLog({
        logDate: selectedDate,
        mealType: mealTypeOverride || selectedMealType,
        foodId: food.id,
        servings,
        sourceType: 'database'
      });
      await loadAllForDate(selectedDate);
      setStatusMsg(`Logged ${food.name} (${servings} serving${servings === 1 ? '' : 's'}).`);
    } catch (err) {
      setError(err.message || 'Could not log food item.');
    }
  };

  const handleLogSuggestedMeal = async (meal) => {
    setError('');
    setStatusMsg('');
    try {
      await api.addNutritionLog({
        logDate: selectedDate,
        mealType: meal.mealType || selectedMealType,
        foodName: meal.name,
        servingLabel: meal.portion || '1 serving',
        calories: meal.scaledCalories ?? meal.calories,
        proteinG: meal.scaledProteinG ?? meal.proteinG,
        carbsG: meal.scaledCarbsG ?? meal.carbsG,
        fatG: meal.scaledFatG ?? meal.fatG,
        fibreG: meal.scaledFibreG ?? meal.fibreG ?? 5,
        servings: 1,
        sourceType: 'suggestion'
      });
      await loadAllForDate(selectedDate);
      setStatusMsg(`Logged recommended ${meal.mealType}: ${meal.name}.`);
    } catch (err) {
      setError(err.message || 'Could not log recommended meal.');
    }
  };

  const handleConfirmMediaDishes = async (chosenDishes, analysisMeta) => {
    setError('');
    setStatusMsg('');
    try {
      for (const d of chosenDishes) {
        await api.addNutritionLog({
          logDate: selectedDate,
          mealType: selectedMealType,
          foodName: d.name,
          servingLabel: d.estimatedPortion || '1 serving',
          calories: d.calories,
          proteinG: d.proteinG,
          carbsG: d.carbsG,
          fatG: d.fatG,
          fibreG: d.fibreG || 0,
          servings: 1,
          sourceType: analysisMeta?.framesAnalyzed > 1 ? 'vision_video' : 'vision_photo',
          detectedIngredients: d.visibleIngredients || [],
          isProcessed: Boolean(d.isProcessed),
          confidence: d.confidence ?? null,
          comparisonNote: analysisMeta?.comparisonWithRecommended || ''
        });
      }
      await loadAllForDate(selectedDate);
      setStatusMsg(`Confirmed and saved ${chosenDishes.length} dish(es) to ${selectedMealType}.`);
    } catch (err) {
      setError(err.message || 'Failed to save confirmed food items.');
    }
  };

  const handleAddCustomFood = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      await api.addNutritionLog({
        logDate: selectedDate,
        mealType: selectedMealType,
        foodName: customFood.foodName,
        calories: Number(customFood.calories || 0),
        proteinG: Number(customFood.proteinG || 0),
        carbsG: Number(customFood.carbsG || 0),
        fatG: Number(customFood.fatG || 0),
        fibreG: Number(customFood.fibreG || 0),
        servings: 1,
        sourceType: 'manual'
      });
      setCustomFood({ foodName: '', calories: '', proteinG: '', carbsG: '', fatG: '', fibreG: '' });
      await loadAllForDate(selectedDate);
      setStatusMsg('Custom meal entry logged.');
    } catch (err) {
      setError(err.message || 'Could not log custom meal.');
    }
  };

  const handleDeleteLog = async (id) => {
    try {
      await api.deleteNutritionLog(id);
      await loadAllForDate(selectedDate);
    } catch (err) {
      setError(err.message || 'Failed to remove log.');
    }
  };

  const handleAddWater = async (deltaMl) => {
    const nextMl = Math.max(0, (water.mlTotal || 0) + deltaMl);
    try {
      const res = await api.saveWater({ logDate: selectedDate, mlTotal: nextMl, targetMl: waterTarget });
      setWater(res.water);
    } catch (err) {
      setError(err.message || 'Could not update water intake.');
    }
  };

  const handleSendWeeklyEmail = async (payload) => {
    setSendingEmail(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await api.sendWeeklyNutritionEmail({ endDate: selectedDate, ...payload });
      await loadAllForDate(selectedDate);
      setStatusMsg(res?.emailReport?.deliveryNote || 'Weekly report processed.');
      return res;
    } catch (err) {
      setError(err.message || 'Failed to send weekly email report.');
      return null;
    } finally {
      setSendingEmail(false);
    }
  };

  const regionalPlan = planBundle?.plan;
  const shownMealPlan = displayModeChoice === 'alternate' && regionalPlan?.alternatePlan
    ? regionalPlan.alternatePlan
    : regionalPlan?.activePlan;

  const tabs = [
    { id: 'regional-plan', label: 'Regional Diet & Recipes', icon: Sparkles },
    { id: 'setup', label: 'Location & Living Setup', icon: MapPin },
    { id: 'pg-menu', label: 'PG Weekly Menu', icon: Building2 },
    { id: 'diary', label: 'Photo / Video & Food Diary', icon: Camera },
    { id: 'weekly', label: 'Weekly AI & Email', icon: BarChart3 }
  ];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#D97706] to-[#B91C1C] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              AI Personalized Regional Diet &amp; Nutrition Assistant
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Regional Diet, Living Setup &amp; Smart Food Diary
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
              {regionalPlan?.locationLabel ? `${regionalPlan.locationLabel} • ` : ''}
              {dietForm.livingSituation === 'pg' ? 'PG / Hostel Mode' : dietForm.livingSituation === 'rented' ? 'Rented Room Mode' : 'Home Kitchen Mode'} •{' '}
              {profile?.dietaryPreference || 'Balanced'} • Goal: {profile?.primaryGoal || 'General fitness'} • Target: {calTarget} kcal/day
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 rounded-full bg-white text-[#172554] text-xs font-bold"
            />
          </div>
        </div>
      </div>

      {/* Workout-Activity Connected Energy Banner */}
      {adjusted?.explanation && (
        <div className="p-4 rounded-2xl bg-[#EEF2F9] border border-[#CBD5E1] text-xs text-[#172554] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Activity className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            <div>
              <strong className="font-extrabold text-[#172554]">
                Workout × Nutrition Sync ({adjusted.activityDayType}):
              </strong>{' '}
              <span>{adjusted.explanation}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-bold shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#D97706] border border-[#FED7AA] inline-flex items-center gap-1">
              <Flame className="w-3 h-3" /> {adjusted.todayWorkoutCalories || 0} kcal workout
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#F0F9FF] text-[#0284C7] border border-[#BAE6FD]">
              {Number(adjusted.todaySteps || 0).toLocaleString()} steps
            </span>
          </div>
        </div>
      )}

      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Daily Macro Progress & Water Tracker (Existing layout preserved cleanly) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 calm-card p-6">
          <h2 className="text-base font-black text-[#172554] mb-4">Daily Intake vs Activity-Adjusted Target ({selectedDate})</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Calories (est.)', val: Math.round(totals.calories), target: calTarget, unit: 'kcal', color: '#6D28D9' },
              { label: 'Protein', val: Math.round(totals.proteinG), target: proteinTarget, unit: 'g', color: '#B91C1C' },
              { label: 'Carbs', val: Math.round(totals.carbsG), target: carbsTarget, unit: 'g', color: '#D97706' },
              { label: 'Fat', val: Math.round(totals.fatG), target: fatTarget, unit: 'g', color: '#172554' },
              { label: 'Fibre', val: Math.round(totals.fibreG), target: fibreTarget, unit: 'g', color: '#16A34A' }
            ].map(m => {
              const pct = Math.min(100, Math.round((m.val / Math.max(1, m.target)) * 100));
              return (
                <div key={m.label} className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                  <span className="text-[10px] font-bold uppercase text-[#64748B] block">{m.label}</span>
                  <div className="text-base font-black text-[#172554] mt-0.5">
                    {m.val} <span className="text-[11px] font-semibold text-[#64748B]">/ {m.target}{m.unit}</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full mt-2 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: m.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Water Tracker */}
        <div className="lg:col-span-4 calm-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-black text-[#172554] flex items-center gap-2">
                <Droplets className="w-5 h-5 text-[#0284C7]" />
                <span>Water Intake</span>
              </h2>
              <span className="text-xs font-bold text-[#0284C7]">
                {Math.round(((water.mlTotal || 0) / waterTarget) * 100)}%
              </span>
            </div>
            <div className="text-2xl font-black text-[#172554]">
              {water.mlTotal || 0} <span className="text-xs font-semibold text-[#64748B]">/ {waterTarget} ml (est.)</span>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <button onClick={() => handleAddWater(250)} className="flex-1 py-2 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-xs font-extrabold cursor-pointer">
              +250 ml
            </button>
            <button onClick={() => handleAddWater(500)} className="flex-1 py-2 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold cursor-pointer">
              +500 ml
            </button>
            <button onClick={() => handleAddWater(-250)} className="px-3 py-2 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#64748B] cursor-pointer">
              -250
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs for AI Diet Hub */}
      <div className="flex flex-wrap gap-2">
        {tabs.map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#0284C7] to-[#6D28D9] text-white shadow-md'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20 border border-white/15'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Regional Plan & Recipes */}
      {activeTab === 'regional-plan' && regionalPlan && (
        <div className="space-y-6">
          <div className="calm-card p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-[#172554] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#6D28D9]" />
                  <span>{regionalPlan.regionMatched} — {shownMealPlan?.modeLabel}</span>
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">{regionalPlan.disclaimer}</p>
              </div>

              {regionalPlan.alternatePlan && (
                <div className="flex items-center gap-1.5 bg-[#F8FAFC] p-1 rounded-full border border-[#DCE3F0]">
                  <button
                    type="button"
                    onClick={() => setDisplayModeChoice('active')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      displayModeChoice === 'active' ? 'bg-[#6D28D9] text-white' : 'text-[#475569]'
                    }`}
                  >
                    {regionalPlan.activePlan.modeLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayModeChoice('alternate')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      displayModeChoice === 'alternate' ? 'bg-[#6D28D9] text-white' : 'text-[#475569]'
                    }`}
                  >
                    {regionalPlan.alternatePlan.modeLabel}
                  </button>
                </div>
              )}
            </div>

            {shownMealPlan?.totals && (
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#172554] bg-[#F8FAFC] px-4 py-2.5 rounded-2xl border border-[#DCE3F0]">
                <span>Est. Day Plan Total:</span>
                <span className="text-[#6D28D9]">{shownMealPlan.totals.calories} kcal</span>
                <span>• {shownMealPlan.totals.proteinG}g Protein</span>
                <span>• {shownMealPlan.totals.carbsG}g Carbs</span>
                <span>• {shownMealPlan.totals.fatG}g Fat</span>
                <span>• {shownMealPlan.totals.fibreG}g Fibre</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(shownMealPlan?.meals || []).map((meal, idx) => {
                const isOpen = expandedRecipeIdx === idx;
                return (
                  <div key={meal.mealType} className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#6D28D9]">
                          {meal.mealType} • {meal.dietType}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleLogSuggestedMeal(meal)}
                          className="px-3 py-1 rounded-full bg-[#16A34A] hover:brightness-110 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Log Meal
                        </button>
                      </div>
                      <h4 className="text-sm font-black text-[#172554]">{meal.name}</h4>
                      <p className="text-xs text-[#475569]">
                        <strong>Portion ({meal.portionMultiplier}×):</strong> {meal.portion}
                      </p>
                      <div className="text-[11px] font-bold text-[#172554]">
                        ~{meal.scaledCalories} kcal • {meal.scaledProteinG}g P • {meal.scaledCarbsG}g C • {meal.scaledFatG}g F • {meal.scaledFibreG}g Fibre
                      </div>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setExpandedRecipeIdx(isOpen ? -1 : idx)}
                        className="text-xs font-extrabold text-[#0284C7] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isOpen ? 'Hide Ingredients & Steps' : 'Show Ingredients & Step-by-Step Cooking'}</span>
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {isOpen && (
                        <div className="mt-2.5 pt-2.5 border-t border-[#E2E8F0] space-y-2 text-xs text-[#334155]">
                          {meal.ingredients?.length > 0 && (
                            <div>
                              <strong className="text-[#172554] block">Ingredients:</strong>
                              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                                {meal.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
                              </ul>
                            </div>
                          )}
                          {meal.steps?.length > 0 && (
                            <div>
                              <strong className="text-[#172554] block">Step-by-Step Cooking ({regionalPlan.cookingSetup}):</strong>
                              <ol className="list-decimal pl-4 space-y-0.5 text-[11px]">
                                {meal.steps.map((st, i) => <li key={i}>{st}</li>)}
                              </ol>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pre/Post Workout Timing + Affordable Living-Situation Grocery Kit */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 calm-card p-6 space-y-3 text-xs">
              <h3 className="text-sm font-black text-[#172554] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0284C7]" />
                <span>Workout Meal Timing</span>
              </h3>
              <div className="p-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD]">
                <strong className="text-[#0369A1] block">Pre-Workout Fuel</strong>
                <p className="text-[#172554] mt-0.5">{regionalPlan.workoutTimingTips?.preWorkout}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0]">
                <strong className="text-[#16A34A] block">Post-Workout Recovery</strong>
                <p className="text-[#172554] mt-0.5">{regionalPlan.workoutTimingTips?.postWorkout}</p>
              </div>
            </div>

            <div className="lg:col-span-7 calm-card p-6 space-y-3 text-xs">
              <h3 className="text-sm font-black text-[#172554]">
                {regionalPlan.affordableProteinKit?.title || 'Smart Regional Add-Ons'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(regionalPlan.affordableProteinKit?.items || []).map((item, i) => (
                  <div key={i} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[#172554]">{item.item}</strong>
                      <span className="text-[10px] font-bold text-[#16A34A] shrink-0">{item.approxCost}</span>
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1">{item.benefit}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Location & Living Setup */}
      {activeTab === 'setup' && (
        <DietOnboardingPanel
          dietForm={dietForm}
          setDietForm={setDietForm}
          fitnessSnapshot={planBundle?.fitnessSnapshot}
          profile={profile}
          onSave={handleSaveDietSetup}
          saving={savingSetup}
        />
      )}

      {/* TAB 3: PG Weekly Menu Upload & Analyzer */}
      {activeTab === 'pg-menu' && (
        <PgMenuAnalyzerPanel
          savedMenus={pgMenus}
          onMenuSaved={handleSavePgMenu}
          onDeleteMenu={handleDeletePgMenu}
        />
      )}

      {/* TAB 4: AI Food Photo/Video Logger, Regional Food DB, Custom Entry & 5-Slot Food Diary */}
      {activeTab === 'diary' && (
        <div className="space-y-6">
          <FoodMediaUploadPanel
            selectedDate={selectedDate}
            selectedMealType={selectedMealType}
            setSelectedMealType={setSelectedMealType}
            mealSlots={MEAL_SLOTS}
            onAnalyzeMedia={(payload) => api.analyzeFoodMedia(payload)}
            onConfirmAndLog={handleConfirmMediaDishes}
          />

          {/* Daily Coaching Constructive Suggestions */}
          {planBundle?.dailyCoaching && (
            <div className="calm-card p-5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm font-black text-[#172554]">Daily Nutrition Coaching ({selectedDate})</strong>
                {planBundle.dailyCoaching.recommendedComparison && (
                  <span className="text-[11px] font-bold text-[#6D28D9]">
                    {planBundle.dailyCoaching.recommendedComparison}
                  </span>
                )}
              </div>
              <ul className="space-y-1 text-[#334155]">
                {(planBundle.dailyCoaching.suggestions || []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Food DB Search + Custom Entry */}
            <div className="lg:col-span-6 space-y-5">
              <div className="calm-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-black text-[#172554] flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-[#B91C1C]" />
                    <span>Search Regional &amp; Fitness Food DB</span>
                  </h3>
                  <select
                    value={selectedMealType}
                    onChange={(e) => setSelectedMealType(e.target.value)}
                    className="px-3 py-1.5 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-xs font-extrabold"
                  >
                    {MEAL_SLOTS.map(mt => <option key={mt} value={mt}>Log to: {mt}</option>)}
                  </select>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search idli, pesarattu, poha, paneer, ragi, chana..."
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
                    />
                  </div>
                  <select
                    value={dietFilter}
                    onChange={(e) => setDietFilter(e.target.value)}
                    className="px-3 py-2 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold"
                  >
                    <option value="All">All Diets</option>
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Vegan">Vegan</option>
                    <option value="Eggetarian">Eggetarian</option>
                  </select>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {foods.map(f => (
                    <div key={f.id} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <strong className="text-[#172554] block truncate">{f.name}</strong>
                        <span className="text-[11px] text-[#64748B] block truncate">{f.servingLabel}</span>
                        <span className="text-[10px] font-bold text-[#475569]">
                          ~{f.calories} kcal • {f.proteinG}g P • {f.carbsG}g C • {f.fatG}g F • {f.fibreG ?? 0}g Fibre
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min="0.25"
                          max="10"
                          step="0.25"
                          value={servingsMap[f.id] ?? 1}
                          onChange={(e) => setServingsMap(prev => ({ ...prev, [f.id]: e.target.value }))}
                          className="w-14 px-2 py-1 rounded-lg bg-white border border-[#DCE3F0] text-xs font-bold text-center"
                          title="Servings"
                        />
                        <button
                          onClick={() => handleLogFoodItem(f)}
                          className="px-3 py-1.5 rounded-full bg-[#172554] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAddCustomFood} className="calm-card p-5 space-y-3">
                <h4 className="text-sm font-black text-[#172554]">Log Custom Food / Homemade Meal</h4>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                  <input
                    type="text"
                    required
                    placeholder="Food name"
                    value={customFood.foodName}
                    onChange={(e) => setCustomFood({ ...customFood, foodName: e.target.value })}
                    className="col-span-2 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
                  />
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="kcal"
                    value={customFood.calories}
                    onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })}
                    className="px-2 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Protein g"
                    value={customFood.proteinG}
                    onChange={(e) => setCustomFood({ ...customFood, proteinG: e.target.value })}
                    className="px-2 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Carbs g"
                    value={customFood.carbsG}
                    onChange={(e) => setCustomFood({ ...customFood, carbsG: e.target.value })}
                    className="px-2 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Fat g"
                    value={customFood.fatG}
                    onChange={(e) => setCustomFood({ ...customFood, fatG: e.target.value })}
                    className="px-2 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Fibre (g)"
                    value={customFood.fibreG}
                    onChange={(e) => setCustomFood({ ...customFood, fibreG: e.target.value })}
                    className="w-28 px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
                  />
                  <button type="submit" className="px-5 py-2 rounded-full btn-shimmer text-white text-xs font-extrabold cursor-pointer">
                    Add to {selectedMealType}
                  </button>
                </div>
              </form>
            </div>

            {/* Right: 5-Slot Food Diary + History */}
            <div className="lg:col-span-6 space-y-5">
              <div className="calm-card p-6 space-y-3.5">
                <h3 className="text-base font-black text-[#172554]">Food Diary for {selectedDate}</h3>
                {MEAL_SLOTS.map(mt => {
                  const mealLogs = logs.filter(l =>
                    l.mealType === mt || (mt === 'Evening Snacks' && l.mealType === 'Snacks')
                  );
                  return (
                    <div key={mt} className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black text-[#172554]">{mt}</span>
                        <span className="text-[11px] font-bold text-[#6D28D9]">
                          ~{Math.round(mealLogs.reduce((s, x) => s + Number(x.calories), 0))} kcal
                        </span>
                      </div>
                      {mealLogs.length === 0 ? (
                        <p className="text-[11px] text-[#94A3B8]">Nothing logged for {mt.toLowerCase()} yet.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {mealLogs.map(item => (
                            <div key={item.id} className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs">
                              <div className="min-w-0">
                                <strong className="text-[#172554] block truncate">
                                  {item.foodName}
                                  {item.sourceType?.startsWith('vision_') && (
                                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0284C7] text-[9px] font-bold">
                                      Vision Log
                                    </span>
                                  )}
                                </strong>
                                <span className="text-[10px] text-[#64748B]">
                                  {item.servingLabel} • ~{Math.round(item.calories)} kcal ({item.proteinG}g P / {item.carbsG}g C / {item.fatG}g F{item.fibreG ? ` / ${item.fibreG}g Fibre` : ''})
                                </span>
                              </div>
                              <button onClick={() => handleDeleteLog(item.id)} className="p-1 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {history.length > 0 && (
                <div className="calm-card p-5">
                  <h4 className="text-sm font-black text-[#172554] mb-2">Recent Nutrition History</h4>
                  <div className="space-y-1.5 text-xs">
                    {history.slice(0, 7).map(h => (
                      <div key={h.log_date} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8FAFC]">
                        <span className="font-mono font-bold text-[#475569]">{h.log_date}</span>
                        <span className="font-bold text-[#172554]">
                          ~{Math.round(h.calories)} kcal • {Math.round(h.proteinG)}g P • {Math.round(h.carbsG)}g C • {Math.round(h.fatG)}g F
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: 7-Day Weekly AI Nutrition Intelligence & Email Delivery */}
      {activeTab === 'weekly' && (
        <WeeklyNutritionReportPanel
          weeklyData={weeklyBundle?.weeklyReport}
          registeredEmail={weeklyBundle?.registeredEmail}
          weeklyEmailConsent={weeklyBundle?.weeklyEmailConsent}
          emailHistory={weeklyBundle?.emailHistory}
          onSendEmail={handleSendWeeklyEmail}
          sendingEmail={sendingEmail}
        />
      )}

    </div>
  );
}
