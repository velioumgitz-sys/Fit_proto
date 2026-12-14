import React, { useState } from 'react';
import {
  MapPin, Home, Building2, BedDouble, Camera, Video, Upload, CheckCircle2,
  AlertCircle, Mail, Download, Eye, Utensils, FileText, Sparkles, Check, Flame, ShieldCheck
} from 'lucide-react';
import { compressImageFileToDataUrl, extractVideoKeyframes, readFileAsDataUrl } from '../utils/mediaExtractor';

const STATE_CHIPS = [
  'Tamil Nadu', 'Andhra Pradesh', 'Telangana', 'Karnataka',
  'Kerala', 'Maharashtra', 'Delhi / North India', 'Gujarat', 'West Bengal'
];

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Phase 1 Panel: Regional Location, Living Situation, Diet Mode & Synced Fitness Summary
 */
export function DietOnboardingPanel({
  dietForm,
  setDietForm,
  fitnessSnapshot,
  profile,
  onSave,
  saving
}) {
  return (
    <form onSubmit={onSave} className="space-y-5">
      {/* Existing Fitness Profile Reuse Banner (No duplicate re-entry!) */}
      <div className="calm-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[#172554] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span>Already Synced From Your Fitness Profile</span>
          </h3>
          <span className="text-[11px] font-semibold text-[#64748B]">
            Update body metrics anytime in Profile — never asked twice here.
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          {[
            { k: 'Age', v: `${fitnessSnapshot?.age ?? profile?.age ?? '--'} yrs` },
            { k: 'Height', v: `${fitnessSnapshot?.heightCm ?? profile?.heightCm ?? '--'} cm` },
            { k: 'Current Weight', v: `${fitnessSnapshot?.currentWeightKg ?? profile?.currentWeightKg ?? '--'} kg` },
            { k: 'Target Weight', v: (fitnessSnapshot?.targetWeightKg ?? profile?.targetWeightKg) ? `${fitnessSnapshot?.targetWeightKg ?? profile?.targetWeightKg} kg` : 'Not set' },
            { k: 'Goal', v: fitnessSnapshot?.primaryGoal || profile?.primaryGoal || 'General fitness' },
            { k: 'Activity', v: fitnessSnapshot?.activityLevel || profile?.activityLevel || 'light' }
          ].map(item => (
            <div key={item.k} className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
              <span className="text-[10px] font-bold uppercase text-[#64748B] block">{item.k}</span>
              <span className="text-xs font-extrabold text-[#172554] block truncate mt-0.5 capitalize">{item.v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Location & Regional Food Culture */}
      <div className="calm-card p-6 space-y-4">
        <div>
          <h3 className="text-base font-black text-[#172554] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0284C7]" />
            <span>Your Region & Food Culture</span>
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            We prioritize familiar, locally available staples from your state and neighbourhood first.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATE_CHIPS.map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setDietForm(prev => ({ ...prev, state: st }))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                dietForm.state === st
                  ? 'bg-[#0284C7] text-white shadow-sm'
                  : 'bg-[#F8FAFC] text-[#475569] border border-[#DCE3F0] hover:text-[#172554]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-[#172554] mb-1">Country</label>
            <input
              type="text"
              value={dietForm.country}
              onChange={(e) => setDietForm(p => ({ ...p, country: e.target.value }))}
              placeholder="India"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
            />
          </div>
          <div>
            <label className="block font-bold text-[#172554] mb-1">State / Region</label>
            <input
              type="text"
              required
              value={dietForm.state}
              onChange={(e) => setDietForm(p => ({ ...p, state: e.target.value }))}
              placeholder="e.g., Tamil Nadu, Telangana..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
            />
          </div>
          <div>
            <label className="block font-bold text-[#172554] mb-1">City / Town</label>
            <input
              type="text"
              value={dietForm.city}
              onChange={(e) => setDietForm(p => ({ ...p, city: e.target.value }))}
              placeholder="e.g., Chennai, Hyderabad..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
            />
          </div>
          <div>
            <label className="block font-bold text-[#172554] mb-1">Area / Locality</label>
            <input
              type="text"
              value={dietForm.area}
              onChange={(e) => setDietForm(p => ({ ...p, area: e.target.value }))}
              placeholder="e.g., Velachery, Madhapur..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
            />
          </div>
        </div>
      </div>

      {/* Living Situation & Diet Choice */}
      <div className="calm-card p-6 space-y-5">
        <div>
          <h3 className="text-base font-black text-[#172554]">Living Situation & Kitchen Setup</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            PG residents get weekly mess menu analysis + room add-ons; Rented/Home users get Cultural & Fitness recipe options.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { id: 'pg', title: 'PG / Hostel', desc: 'Eat mess food, upload weekly menu & add affordable room protein', icon: Building2 },
            { id: 'rented', title: 'Rented / Shared Room', desc: 'Induction / minimal-prep regional & fitness recipes', icon: BedDouble },
            { id: 'home', title: 'Own / Family Home', desc: 'Healthy home-cooked regional & macro-focused family meals', icon: Home }
          ].map(opt => {
            const Icon = opt.icon;
            const active = dietForm.livingSituation === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDietForm(p => ({ ...p, livingSituation: opt.id }))}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-[#EDE9FE] border-[#6D28D9] shadow-sm'
                    : 'bg-[#F8FAFC] border-[#DCE3F0] hover:border-[#94A3B8]'
                }`}
              >
                <Icon className={`w-5 h-5 mb-2 ${active ? 'text-[#6D28D9]' : 'text-[#475569]'}`} />
                <div className="text-sm font-black text-[#172554]">{opt.title}</div>
                <p className="text-[11px] text-[#64748B] mt-1 leading-snug">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-[#172554] mb-1">Diet Style Choice</label>
            <select
              value={dietForm.dietMode}
              onChange={(e) => setDietForm(p => ({ ...p, dietMode: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] font-bold"
            >
              <option value="regional">A. Regional Cultural Diet (Healthy Prep)</option>
              <option value="fitness">B. Fitness-Oriented Diet (High Protein)</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-[#172554] mb-1">Cooking Equipment</label>
            <select
              value={dietForm.cookingSetup}
              onChange={(e) => setDietForm(p => ({ ...p, cookingSetup: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] font-bold"
            >
              <option value="No cooking / PG Mess">No cooking / PG Mess</option>
              <option value="Electric Kettle / Induction">Electric Kettle / Induction</option>
              <option value="Basic 2-Burner Stove">Basic 2-Burner Stove</option>
              <option value="Full kitchen">Full Kitchen</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-[#172554] mb-1">Dietary Preference</label>
            <select
              value={dietForm.dietaryPreference}
              onChange={(e) => setDietForm(p => ({ ...p, dietaryPreference: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] font-bold"
            >
              <option value="Balanced">Balanced (All Foods)</option>
              <option value="Vegetarian">Vegetarian</option>
              <option value="Eggetarian">Eggetarian</option>
              <option value="Vegan">Vegan</option>
              <option value="Non-Vegetarian">Non-Vegetarian</option>
              <option value="High-Protein">High-Protein</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-[#172554] mb-1">Budget Tier</label>
            <select
              value={dietForm.budgetTier}
              onChange={(e) => setDietForm(p => ({ ...p, budgetTier: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] font-bold"
            >
              <option value="Budget">Budget / Student Friendly</option>
              <option value="Moderate">Moderate</option>
              <option value="Flexible">Flexible</option>
            </select>
          </div>
        </div>

        <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] cursor-pointer text-xs">
          <input
            type="checkbox"
            checked={Boolean(dietForm.weeklyEmailConsent)}
            onChange={(e) => setDietForm(p => ({ ...p, weeklyEmailConsent: e.target.checked }))}
            className="mt-0.5"
          />
          <span className="text-[#172554]">
            <strong>Weekly Nutrition Email Consent:</strong> Send my personalized 7-day nutrition intelligence & adapted regional diet plan to my registered email when I generate or schedule reports.
          </span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving Preferences...' : 'Save Location & Diet Setup'}
          </button>
        </div>
      </div>
    </form>
  );
}

/**
 * Phase 2 Panel: PG / Hostel Weekly Menu Upload (Image / PDF / Text / 7-Day Grid) & Smart Analysis
 */
export function PgMenuAnalyzerPanel({
  savedMenus,
  onMenuSaved,
  onDeleteMenu
}) {
  const [inputMode, setInputMode] = useState('grid'); // 'grid' | 'text' | 'file'
  const [title, setTitle] = useState('My PG Weekly Menu');
  const [rawText, setRawText] = useState('');
  const [fileSourceType, setFileSourceType] = useState('image');
  const [fileDataUrl, setFileDataUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [daysGrid, setDaysGrid] = useState(() =>
    WEEK_DAYS.map(day => ({ day, breakfast: '', lunch: '', snacks: '', dinner: '' }))
  );

  const activeMenu = savedMenus?.[0] || null;

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setNotice('');
    setFileName(file.name);
    try {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        setFileSourceType('pdf');
        const dataUrl = await readFileAsDataUrl(file);
        setFileDataUrl(dataUrl);
      } else {
        setFileSourceType('image');
        const compressed = await compressImageFileToDataUrl(file, 1200, 0.84);
        setFileDataUrl(compressed);
      }
    } catch (err) {
      setError(err.message || 'Failed to load PG menu file.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const payload = { title };
      if (inputMode === 'grid') {
        payload.sourceType = 'manual';
        payload.structuredDays = daysGrid;
      } else if (inputMode === 'text') {
        payload.sourceType = 'manual';
        payload.menuText = rawText;
      } else {
        payload.sourceType = fileSourceType;
        payload.fileDataUrl = fileDataUrl;
        payload.menuText = rawText;
      }

      const res = await onMenuSaved(payload);
      if (res?.extractionNotice) setNotice(res.extractionNotice);
      if (res?.pgMenu?.parsedMenu?.length) {
        setDaysGrid(res.pgMenu.parsedMenu);
      }
    } catch (err) {
      setError(err.message || 'Could not analyze PG menu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="calm-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[#172554]">PG / Hostel Weekly Menu Upload & Analysis</h3>
            <p className="text-xs text-[#64748B]">
              Upload your mess chart image/PDF, paste the menu text, or fill the 7-day grid below.
            </p>
          </div>
          <div className="flex gap-1.5">
            {[
              { id: 'grid', label: '7-Day Grid' },
              { id: 'text', label: 'Paste Text' },
              { id: 'file', label: 'Image / PDF' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInputMode(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  inputMode === tab.id ? 'bg-[#6D28D9] text-white' : 'bg-[#F8FAFC] text-[#475569] border border-[#DCE3F0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] font-medium">
            {notice}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Hostel / PG Menu Name"
            className="w-full sm:w-80 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold"
          />

          {inputMode === 'file' && (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#6D28D9] cursor-pointer text-center">
                <Upload className="w-6 h-6 text-[#6D28D9] mb-1.5" />
                <span className="text-xs font-extrabold text-[#172554]">
                  {fileName ? `Selected: ${fileName}` : 'Choose PG Menu Image (JPG/PNG) or PDF'}
                </span>
                <span className="text-[11px] text-[#64748B] mt-0.5">Optional: add notes below to assist extraction</span>
                <input type="file" accept="image/*,.pdf,application/pdf" onChange={handleFilePick} className="hidden" />
              </label>
              <textarea
                rows={3}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Optional extra menu text (e.g., Mon Breakfast: Idli Vada, Lunch: Rice Dal...)"
                className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
              />
            </div>
          )}

          {inputMode === 'text' && (
            <textarea
              rows={6}
              required
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={"Monday\nBreakfast: Idli & Sambar\nLunch: Rice, Toor Dal, Cabbage Poriyal, Curd\nEvening Snacks: Tea & Samosa\nDinner: 3 Chapatis, Egg Curry"}
              className="w-full p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-mono"
            />
          )}

          {inputMode === 'grid' && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] text-[#475569] text-[10px] uppercase">
                    <th className="p-2 text-left border border-[#E2E8F0]">Day</th>
                    <th className="p-2 text-left border border-[#E2E8F0]">Breakfast</th>
                    <th className="p-2 text-left border border-[#E2E8F0]">Lunch</th>
                    <th className="p-2 text-left border border-[#E2E8F0]">Evening Snacks</th>
                    <th className="p-2 text-left border border-[#E2E8F0]">Dinner</th>
                  </tr>
                </thead>
                <tbody>
                  {daysGrid.map((d, idx) => (
                    <tr key={d.day}>
                      <td className="p-2 font-extrabold text-[#172554] border border-[#E2E8F0]">{d.day}</td>
                      {['breakfast', 'lunch', 'snacks', 'dinner'].map(field => (
                        <td key={field} className="p-1.5 border border-[#E2E8F0]">
                          <input
                            type="text"
                            value={d[field]}
                            onChange={(e) => {
                              const next = [...daysGrid];
                              next[idx] = { ...next[idx], [field]: e.target.value };
                              setDaysGrid(next);
                            }}
                            placeholder={`Enter ${field}...`}
                            className="w-full px-2 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Analysing PG Menu...' : 'Analyse & Save PG Weekly Menu'}
          </button>
        </form>
      </div>

      {/* Latest Analyzed PG Recommendations */}
      {activeMenu?.analysis && (
        <div className="calm-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-base font-black text-[#172554]">{activeMenu.title} — Coaching Breakdown</h4>
              <span className="text-[11px] text-[#64748B]">
                Analysed {activeMenu.analysis.itemsAnalyzed || 0} meal entries against your calorie & protein goals
              </span>
            </div>
            <button
              type="button"
              onClick={() => onDeleteMenu(activeMenu.id)}
              className="text-xs font-bold text-[#B91C1C] hover:underline cursor-pointer"
            >
              Remove Menu
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-2">
              <strong className="text-[#16A34A] uppercase text-[10px] tracking-wider block">What to Eat & Prioritize</strong>
              <ul className="space-y-1.5 text-[#172554]">
                {(activeMenu.analysis.eatMore || []).map((t, i) => <li key={i}>• {t}</li>)}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] space-y-2">
              <strong className="text-[#B91C1C] uppercase text-[10px] tracking-wider block">What to Limit / Portion Control</strong>
              <ul className="space-y-1.5 text-[#172554]">
                {(activeMenu.analysis.limitFoods || []).map((t, i) => <li key={i}>• {t}</li>)}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2">
              <strong className="text-[#D97706] uppercase text-[10px] tracking-wider block">Affordable Room Add-Ons to Buy</strong>
              <ul className="space-y-1.5 text-[#172554]">
                {(activeMenu.analysis.extraToPurchase || []).map((t, i) => <li key={i}>• {t}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Phase 3 Panel: Food Photo & Short Video Upload with Editable Confirmation Before Saving
 */
export function FoodMediaUploadPanel({
  selectedDate,
  selectedMealType,
  setSelectedMealType,
  mealSlots,
  onAnalyzeMedia,
  onConfirmAndLog
}) {
  const [mediaType, setMediaType] = useState('photo');
  const [previewImg, setPreviewImg] = useState('');
  const [keyframes, setKeyframes] = useState([]);
  const [userNote, setUserNote] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [editableDishes, setEditableDishes] = useState([]);
  const [error, setError] = useState('');

  const handleMediaPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setAnalysisResult(null);
    setEditableDishes([]);

    try {
      if (file.type.startsWith('video/')) {
        setMediaType('video');
        const { frames } = await extractVideoKeyframes(file, 3, 720);
        setKeyframes(frames);
        setPreviewImg(frames[0] || '');
      } else {
        setMediaType('photo');
        const imgUrl = await compressImageFileToDataUrl(file, 1024, 0.82);
        setPreviewImg(imgUrl);
        setKeyframes([]);
      }
    } catch (err) {
      setError(err.message || 'Could not process uploaded food media.');
    }
  };

  const handleRunAnalyze = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const res = await onAnalyzeMedia({
        date: selectedDate,
        mealType: selectedMealType,
        mediaType,
        imageDataUrl: mediaType === 'photo' ? previewImg : '',
        keyframeDataUrls: mediaType === 'video' ? keyframes : [],
        userNote
      });
      setAnalysisResult(res);
      setEditableDishes((res?.detectedDishes || []).map(d => ({ ...d, selected: true })));
    } catch (err) {
      setError(err.message || 'Food recognition failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmAll = async () => {
    const chosen = editableDishes.filter(d => d.selected && d.name);
    if (chosen.length === 0) return;
    await onConfirmAndLog(chosen, analysisResult);
    setAnalysisResult(null);
    setEditableDishes([]);
    setPreviewImg('');
    setKeyframes([]);
    setUserNote('');
  };

  return (
    <div className="calm-card p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-black text-[#172554] flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#0284C7]" />
            <span>AI Food Photo & Short Video Logger</span>
          </h3>
          <p className="text-xs text-[#64748B]">
            Upload a meal photo or short video clip — review and confirm detected portions before saving.
          </p>
        </div>
        <select
          value={selectedMealType}
          onChange={(e) => setSelectedMealType(e.target.value)}
          className="px-3 py-1.5 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-xs font-extrabold"
        >
          {mealSlots.map(s => <option key={s} value={s}>Slot: {s}</option>)}
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] font-bold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-5 space-y-2.5">
          <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0284C7] cursor-pointer text-center">
            {previewImg ? (
              <img src={previewImg} alt="Uploaded food preview" className="w-full max-h-44 object-cover rounded-xl mb-2" />
            ) : (
              <div className="flex items-center gap-2 text-[#0284C7] mb-1">
                <Camera className="w-5 h-5" />
                <Video className="w-5 h-5" />
              </div>
            )}
            <span className="text-xs font-extrabold text-[#172554]">
              {previewImg ? `Loaded (${mediaType === 'video' ? `${keyframes.length} video keyframes` : 'Photo'}) — Tap to Replace` : 'Upload Food Photo or Short Video'}
            </span>
            <input type="file" accept="image/*,video/*" onChange={handleMediaPick} className="hidden" />
          </label>
        </div>

        <div className="md:col-span-7 space-y-3">
          <input
            type="text"
            value={userNote}
            onChange={(e) => setUserNote(e.target.value)}
            placeholder="Describe dish/portion if helpful (e.g., 3 idlis sambar, paneer bhurji roti)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
          />

          <button
            type="button"
            disabled={analyzing || (!previewImg && !userNote.trim())}
            onClick={handleRunAnalyze}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0284C7] to-[#6D28D9] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {analyzing ? 'Inspecting Meal...' : 'Analyse Meal Portions & Macros'}
          </button>

          {analysisResult && (
            <div className="p-4 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] space-y-3 text-xs">
              {analysisResult.comparisonWithRecommended && (
                <p className="font-semibold text-[#0369A1]">{analysisResult.comparisonWithRecommended}</p>
              )}
              <p className="text-[11px] text-[#475569]">{analysisResult.portionGuidance}</p>

              <div className="space-y-2.5">
                {editableDishes.map((dish, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-white border border-[#DCE3F0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 font-extrabold text-[#172554] flex-1">
                        <input
                          type="checkbox"
                          checked={dish.selected}
                          onChange={(e) => {
                            const next = [...editableDishes];
                            next[idx] = { ...next[idx], selected: e.target.checked };
                            setEditableDishes(next);
                          }}
                        />
                        <input
                          type="text"
                          value={dish.name}
                          onChange={(e) => {
                            const next = [...editableDishes];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setEditableDishes(next);
                          }}
                          className="w-full px-2 py-1 rounded border border-[#E2E8F0] text-xs font-bold"
                        />
                      </label>
                      {dish.confidence > 0 && (
                        <span className="text-[10px] font-bold text-[#0284C7]">
                          {Math.round(dish.confidence * 100)}% conf
                        </span>
                      )}
                    </div>

                    {dish.visibleIngredients?.length > 0 && (
                      <div className="text-[10px] text-[#64748B]">
                        Visible ingredients: {dish.visibleIngredients.join(', ')}
                      </div>
                    )}

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[11px]">
                      <input
                        type="text"
                        value={dish.estimatedPortion}
                        onChange={(e) => {
                          const next = [...editableDishes];
                          next[idx] = { ...next[idx], estimatedPortion: e.target.value };
                          setEditableDishes(next);
                        }}
                        className="col-span-3 sm:col-span-2 px-2 py-1 rounded bg-[#F8FAFC] border border-[#E2E8F0]"
                        placeholder="Portion"
                      />
                      {[
                        { k: 'calories', label: 'kcal' },
                        { k: 'proteinG', label: 'P(g)' },
                        { k: 'carbsG', label: 'C(g)' },
                        { k: 'fatG', label: 'F(g)' }
                      ].map(f => (
                        <div key={f.k} className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded px-1.5">
                          <span className="text-[9px] text-[#64748B] font-bold">{f.label}</span>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={dish[f.k]}
                            onChange={(e) => {
                              const next = [...editableDishes];
                              next[idx] = { ...next[idx], [f.k]: Number(e.target.value || 0) };
                              setEditableDishes(next);
                            }}
                            className="w-full py-1 bg-transparent font-bold text-right outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleConfirmAll}
                className="px-5 py-2 rounded-full bg-[#16A34A] hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm & Save to {selectedMealType}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Phase 5 Panel: 7-Day Weekly AI Nutrition Intelligence & Consented Email Report
 */
export function WeeklyNutritionReportPanel({
  weeklyData,
  registeredEmail,
  weeklyEmailConsent,
  emailHistory,
  onSendEmail,
  sendingEmail
}) {
  const [confirmOptIn, setConfirmOptIn] = useState(Boolean(weeklyEmailConsent));
  const [previewReport, setPreviewReport] = useState(null);

  if (!weeklyData) return null;

  const handleTriggerEmail = async () => {
    const res = await onSendEmail({ confirmConsent: confirmOptIn });
    if (res?.emailReport) setPreviewReport(res.emailReport);
  };

  return (
    <div className="space-y-6">
      <div className="calm-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-[#172554]">
              7-Day AI Nutrition Intelligence ({weeklyData.periodStart} → {weeklyData.periodEnd})
            </h3>
            <p className="text-xs text-[#64748B]">
              Logged on {weeklyData.loggedDayCount} of 7 days ({weeklyData.consistencyPct}%) • {weeklyData.unloggedDayCount} unlogged day(s) are never assumed skipped.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-xs font-extrabold">
            Workouts: {weeklyData.workoutSummary?.sessionsCompleted || 0} ({weeklyData.workoutSummary?.caloriesBurned || 0} kcal burn)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          {[
            { l: 'Avg Calories (Logged Days)', v: `${weeklyData.averages.calories} / ${weeklyData.targets.calories} kcal` },
            { l: 'Avg Protein', v: `${weeklyData.averages.proteinG} / ${weeklyData.targets.proteinG} g` },
            { l: 'Avg Carbs', v: `${weeklyData.averages.carbsG} / ${weeklyData.targets.carbsG} g` },
            { l: 'Avg Fat', v: `${weeklyData.averages.fatG} / ${weeklyData.targets.fatG} g` },
            { l: 'Avg Fibre', v: `${weeklyData.averages.fibreG} / ${weeklyData.targets.fibreG} g` }
          ].map(item => (
            <div key={item.l} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
              <span className="text-[10px] font-bold text-[#64748B] block">{item.l}</span>
              <span className="text-sm font-black text-[#172554] mt-0.5 block">{item.v}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] space-y-1.5">
            <strong className="text-[#D97706] uppercase text-[10px] tracking-wider block">Nutritional Gaps & Actual vs Recommended</strong>
            <p className="font-semibold text-[#172554]">{weeklyData.recommendedVsActual}</p>
            {weeklyData.nutritionalGaps.map((g, i) => <p key={i} className="text-[#475569]">• {g}</p>)}
          </div>

          <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-1.5">
            <strong className="text-[#16A34A] uppercase text-[10px] tracking-wider block">Next Week AI Adjustments</strong>
            <p className="font-semibold text-[#172554]">{weeklyData.nextWeekAdjustmentSummary}</p>
            {weeklyData.improvements.map((imp, i) => <p key={i} className="text-[#475569]">• {imp}</p>)}
          </div>
        </div>
      </div>

      {/* Email Delivery Card */}
      <div className="calm-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[#172554] flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#6D28D9]" />
              <span>Weekly Email Report ({registeredEmail})</span>
            </h3>
            <p className="text-xs text-[#64748B]">
              Includes nutrition summary, food habits, workout relationship, foods to include/limit & next week&apos;s regional plan.
            </p>
          </div>
          <button
            type="button"
            disabled={sendingEmail || !confirmOptIn}
            onClick={handleTriggerEmail}
            className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{sendingEmail ? 'Generating...' : 'Generate & Send Weekly Email'}</span>
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#172554] cursor-pointer">
          <input
            type="checkbox"
            checked={confirmOptIn}
            onChange={(e) => setConfirmOptIn(e.target.checked)}
          />
          <span>I consent to receive personalized weekly nutrition reports at <strong>{registeredEmail}</strong>.</span>
        </label>

        {previewReport && (
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-[#172554]">{previewReport.subject}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                previewReport.deliveryStatus === 'sent_smtp' ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#E0F2FE] text-[#0369A1]'
              }`}>
                {previewReport.deliveryStatus === 'sent_smtp' ? 'Delivered via Email' : 'Saved in Outbox (Ready)'}
              </span>
            </div>
            <p className="text-[11px] text-[#475569]">{previewReport.deliveryNote}</p>
            <iframe
              title="Weekly Nutrition Email Preview"
              srcDoc={previewReport.htmlBody}
              className="w-full h-72 rounded-xl border border-[#CBD5E1] bg-white"
            />
          </div>
        )}

        {emailHistory?.length > 0 && (
          <div className="space-y-1.5 text-xs">
            <strong className="text-[10px] uppercase tracking-wider text-[#64748B] block">Email Report Log</strong>
            {emailHistory.slice(0, 4).map(er => (
              <div key={er.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="truncate font-semibold text-[#172554]">{er.subject}</span>
                <span className="text-[10px] font-bold text-[#6D28D9] shrink-0 ml-2">{er.delivery_status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
