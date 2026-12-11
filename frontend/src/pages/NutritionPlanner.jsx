import React, { useState, useEffect } from 'react';
import {
  Utensils, Search, Droplets, Plus, Trash2, Sparkles, Info, AlertCircle, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

export default function NutritionPlanner() {
  const { metrics, profile } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [logs, setLogs] = useState([]);
  const [history, setHistory] = useState([]);
  const [water, setWater] = useState({ mlTotal: 0, targetMl: 2500 });
  const [foods, setFoods] = useState([]);
  const [foodSearch, setFoodSearch] = useState('');
  const [dietFilter, setDietFilter] = useState('All');
  const [suggestions, setSuggestions] = useState(null);

  const [selectedMealType, setSelectedMealType] = useState('Breakfast');
  const [servingsMap, setServingsMap] = useState({});
  const [customFood, setCustomFood] = useState({ foodName: '', calories: '', proteinG: '', carbsG: '', fatG: '' });
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    loadNutritionDay(selectedDate);
    loadSuggestions();
  }, [selectedDate]);

  useEffect(() => {
    api.getFoods({ search: foodSearch, diet: dietFilter })
      .then(res => setFoods(res.foods || []))
      .catch(() => {});
  }, [foodSearch, dietFilter]);

  async function loadNutritionDay(date) {
    try {
      const res = await api.getNutritionLogs(date);
      setLogs(res.logs || []);
      setHistory(res.history || []);
      setWater(res.water || { mlTotal: 0, targetMl: metrics?.recommended?.hydrationMl || 2500 });
    } catch (err) {
      setError(err.message || 'Failed to load nutrition logs.');
    }
  }

  async function loadSuggestions() {
    try {
      const res = await api.getMealSuggestions();
      setSuggestions(res);
    } catch {}
  }

  const calTarget = metrics?.recommended?.calories || 2000;
  const proteinTarget = metrics?.recommended?.proteinG || 120;
  const carbsTarget = metrics?.recommended?.carbsG || 220;
  const fatTarget = metrics?.recommended?.fatG || 65;
  const waterTarget = metrics?.recommended?.hydrationMl || water.targetMl || 2500;

  const totals = logs.reduce(
    (acc, item) => ({
      calories: acc.calories + Number(item.calories || 0),
      proteinG: acc.proteinG + Number(item.proteinG || 0),
      carbsG: acc.carbsG + Number(item.carbsG || 0),
      fatG: acc.fatG + Number(item.fatG || 0)
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );

  const handleLogFoodItem = async (food, mealTypeOverride = null, servingsOverride = null) => {
    setError('');
    setStatusMsg('');
    const servings = servingsOverride ?? Number(servingsMap[food.id] || 1);
    try {
      const res = await api.addNutritionLog({
        logDate: selectedDate,
        mealType: mealTypeOverride || selectedMealType,
        foodId: food.id,
        servings
      });
      setLogs(res.logs || []);
      setStatusMsg(`Logged ${food.name} (${servings} serving${servings === 1 ? '' : 's'}).`);
    } catch (err) {
      setError(err.message || 'Could not log food item.');
    }
  };

  const handleAddCustomFood = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      const res = await api.addNutritionLog({
        logDate: selectedDate,
        mealType: selectedMealType,
        foodName: customFood.foodName,
        calories: Number(customFood.calories || 0),
        proteinG: Number(customFood.proteinG || 0),
        carbsG: Number(customFood.carbsG || 0),
        fatG: Number(customFood.fatG || 0),
        servings: 1
      });
      setLogs(res.logs || []);
      setCustomFood({ foodName: '', calories: '', proteinG: '', carbsG: '', fatG: '' });
      setStatusMsg('Custom meal entry logged.');
    } catch (err) {
      setError(err.message || 'Could not log custom meal.');
    }
  };

  const handleDeleteLog = async (id) => {
    try {
      await api.deleteNutritionLog(id);
      await loadNutritionDay(selectedDate);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Nutrition, Hydration & Meal Suggestions
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Nutrition & Meal Planner
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
              Tailored for {profile?.dietaryPreference || 'Balanced'} diet • Goal: {profile?.primaryGoal || 'General fitness'} • Target: {calTarget} kcal/day
            </p>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 rounded-full bg-white text-[#172554] text-xs font-bold self-start sm:self-auto"
          />
        </div>
      </div>

      {/* Estimated Nutrition Disclaimer */}
      <div className="p-3.5 rounded-2xl bg-[#EEF2F9] border border-[#CBD5E1] text-xs text-[#172554] flex items-start gap-2">
        <Info className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
        <span>
          <strong>Estimated Nutritional Values:</strong> Built-in food items and meal plans use standard approximate values. Check packaged nutrition labels for exact counts.
        </span>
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

      {/* Daily Macro Progress & Water Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 calm-card p-6">
          <h2 className="text-base font-black text-[#172554] mb-4">Daily Intake vs Target ({selectedDate})</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Calories (est.)', val: Math.round(totals.calories), target: calTarget, unit: 'kcal', color: '#6D28D9' },
              { label: 'Protein', val: Math.round(totals.proteinG), target: proteinTarget, unit: 'g', color: '#B91C1C' },
              { label: 'Carbohydrates', val: Math.round(totals.carbsG), target: carbsTarget, unit: 'g', color: '#D97706' },
              { label: 'Fat', val: Math.round(totals.fatG), target: fatTarget, unit: 'g', color: '#172554' }
            ].map(m => {
              const pct = Math.min(100, Math.round((m.val / Math.max(1, m.target)) * 100));
              return (
                <div key={m.label} className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                  <span className="text-[10px] font-bold uppercase text-[#64748B] block">{m.label}</span>
                  <div className="text-lg font-black text-[#172554] mt-0.5">
                    {m.val} <span className="text-xs font-semibold text-[#64748B]">/ {m.target}{m.unit}</span>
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
            <button onClick={() => handleAddWater(250)} className="flex-1 py-2 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-xs font-extrabold">
              +250 ml
            </button>
            <button onClick={() => handleAddWater(500)} className="flex-1 py-2 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold">
              +500 ml
            </button>
            <button onClick={() => handleAddWater(-250)} className="px-3 py-2 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#64748B]">
              -250
            </button>
          </div>
        </div>
      </div>

      {/* Personalized Meal Suggestions */}
      {suggestions && (
        <div className="calm-card p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-[#172554] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#6D28D9]" />
                <span>Suggested Day Plan ({suggestions.dietaryFilterApplied})</span>
              </h2>
              <p className="text-[11px] text-[#64748B]">{suggestions.disclaimer}</p>
            </div>
            <span className="text-xs font-bold text-[#172554]">
              Est. Plan Total: {suggestions.estimatedTotals.calories} kcal • {suggestions.estimatedTotals.proteinG}g protein
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {suggestions.meals.map(m => (
              <div key={m.mealType} className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase text-[#6D28D9]">{m.mealType} • {m.dietType}</span>
                  <h4 className="text-xs font-extrabold text-[#172554] mt-0.5">{m.name}</h4>
                  <p className="text-[11px] text-[#64748B] mt-1">
                    {m.suggestedServings} × {m.servingLabel}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#172554]">
                    ~{m.estimatedCalories} kcal • {m.estimatedProteinG}g P
                  </span>
                  <button
                    onClick={() => handleLogFoodItem({ id: m.foodId, name: m.name }, m.mealType, m.suggestedServings)}
                    className="px-2.5 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-bold"
                  >
                    + Log
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Food Database + Custom Entry + Daily Meal Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left: Food Search & Add */}
        <div className="lg:col-span-6 space-y-5">
          <div className="calm-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-[#172554] flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#B91C1C]" />
                <span>Search Food Database</span>
              </h3>
              <select
                value={selectedMealType}
                onChange={(e) => setSelectedMealType(e.target.value)}
                className="px-3 py-1.5 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-xs font-extrabold"
              >
                {MEAL_TYPES.map(mt => <option key={mt} value={mt}>Log to: {mt}</option>)}
              </select>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search oats, chicken, paneer, dal, eggs..."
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
                      ~{f.calories} kcal • {f.proteinG}g P • {f.carbsG}g C • {f.fatG}g F ({f.dietType})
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
                      className="px-3 py-1.5 rounded-full bg-[#172554] text-white font-bold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Meal Entry */}
          <form onSubmit={handleAddCustomFood} className="calm-card p-5 space-y-3">
            <h4 className="text-sm font-black text-[#172554]">Log Custom Food / Label Entry</h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <input
                type="text"
                required
                placeholder="Food name"
                value={customFood.foodName}
                onChange={(e) => setCustomFood({ ...customFood, foodName: e.target.value })}
                className="col-span-2 sm:col-span-2 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
              <input
                type="number"
                required
                min="0"
                placeholder="kcal"
                value={customFood.calories}
                onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })}
                className="px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="Protein g"
                value={customFood.proteinG}
                onChange={(e) => setCustomFood({ ...customFood, proteinG: e.target.value })}
                className="px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="Carbs g"
                value={customFood.carbsG}
                onChange={(e) => setCustomFood({ ...customFood, carbsG: e.target.value })}
                className="px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="Fat (g)"
                value={customFood.fatG}
                onChange={(e) => setCustomFood({ ...customFood, fatG: e.target.value })}
                className="w-28 px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
              />
              <button type="submit" className="px-5 py-2 rounded-full btn-shimmer text-white text-xs font-extrabold">
                Add to {selectedMealType}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Logged Meals by Category + Nutrition History */}
        <div className="lg:col-span-6 space-y-5">
          <div className="calm-card p-6 space-y-4">
            <h3 className="text-base font-black text-[#172554]">Meals Logged for {selectedDate}</h3>
            {MEAL_TYPES.map(mt => {
              const mealLogs = logs.filter(l => l.mealType === mt);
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
                            <strong className="text-[#172554] block truncate">{item.foodName}</strong>
                            <span className="text-[10px] text-[#64748B]">
                              {item.servingLabel} • ~{Math.round(item.calories)} kcal ({item.proteinG}g P / {item.carbsG}g C / {item.fatG}g F)
                            </span>
                          </div>
                          <button onClick={() => handleDeleteLog(item.id)} className="p-1 text-[#94A3B8] hover:text-[#B91C1C]">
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
  );
}
