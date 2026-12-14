// Centralized Frontend REST API Client
// Handles JWT authentication, JSON serialization, and clean error reporting.

const TOKEN_KEY = 'formfit_auth_token';
const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers
    });
  } catch (err) {
    throw new Error('Cannot reach FormFit server. Start the backend server (`npm run server`) and try again.');
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiRequest('/api/auth/me'),

  // Profile & Calculator
  getProfile: () => apiRequest('/api/profile'),
  updateProfile: (payload) => apiRequest('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getCalculator: () => apiRequest('/api/calculator'),
  updateNutritionTargets: (payload) => apiRequest('/api/calculator/targets', { method: 'PUT', body: JSON.stringify(payload) }),

  // Exercises & Filters
  getFilterMeta: () => apiRequest('/api/meta/filters'),
  getExercises: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        qs.set(k, String(v));
      }
    });
    return apiRequest(`/api/exercises?${qs.toString()}`);
  },
  getExerciseById: (id) => apiRequest(`/api/exercises/${encodeURIComponent(id)}`),

  // Workout Plans
  getActivePlan: () => apiRequest('/api/plans/active'),
  generatePlan: (payload = {}) => apiRequest('/api/plans/generate', { method: 'POST', body: JSON.stringify(payload) }),
  replacePlanExercise: (payload) => apiRequest('/api/plans/replace-exercise', { method: 'POST', body: JSON.stringify(payload) }),

  // Workout Sessions & Records
  getSessions: () => apiRequest('/api/workouts/sessions'),
  createSession: (payload) => apiRequest('/api/workouts/sessions', { method: 'POST', body: JSON.stringify(payload) }),
  completeSession: (id, payload) => apiRequest(`/api/workouts/sessions/${encodeURIComponent(id)}/complete`, { method: 'POST', body: JSON.stringify(payload) }),
  getRecords: () => apiRequest('/api/workouts/records'),

  // Weight & Measurements
  getWeights: () => apiRequest('/api/weight'),
  addWeight: (payload) => apiRequest('/api/weight', { method: 'POST', body: JSON.stringify(payload) }),
  deleteWeight: (id) => apiRequest(`/api/weight/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getMeasurements: () => apiRequest('/api/measurements'),
  addMeasurement: (payload) => apiRequest('/api/measurements', { method: 'POST', body: JSON.stringify(payload) }),

  // Walking & Activity
  getActivities: () => apiRequest('/api/activity'),
  saveActivity: (payload) => apiRequest('/api/activity', { method: 'POST', body: JSON.stringify(payload) }),
  getWalkingToday: (date) => apiRequest(`/api/walking/today${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  getWalkingHistory: () => apiRequest('/api/walking/history'),
  updateWalkingGoal: (dailyStepGoal, activityDate) => apiRequest('/api/walking/goal', { method: 'PUT', body: JSON.stringify({ dailyStepGoal, activityDate }) }),
  startWalkingSession: (payload = {}) => apiRequest('/api/walking/sessions/start', { method: 'POST', body: JSON.stringify(payload) }),
  updateWalkingSession: (id, payload) => apiRequest(`/api/walking/sessions/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  pauseWalkingSession: (id, payload = {}) => apiRequest(`/api/walking/sessions/${encodeURIComponent(id)}/pause`, { method: 'POST', body: JSON.stringify(payload) }),
  resumeWalkingSession: (id) => apiRequest(`/api/walking/sessions/${encodeURIComponent(id)}/resume`, { method: 'POST', body: JSON.stringify({}) }),
  stopWalkingSession: (id, payload = {}) => apiRequest(`/api/walking/sessions/${encodeURIComponent(id)}/stop`, { method: 'POST', body: JSON.stringify(payload) }),

  // Nutrition & Hydration
  getFoods: (params = {}) => {
    const qs = new URLSearchParams(params);
    return apiRequest(`/api/nutrition/foods?${qs.toString()}`);
  },
  getNutritionLogs: (date) => apiRequest(`/api/nutrition/logs?date=${encodeURIComponent(date)}`),
  addNutritionLog: (payload) => apiRequest('/api/nutrition/logs', { method: 'POST', body: JSON.stringify(payload) }),
  deleteNutritionLog: (id) => apiRequest(`/api/nutrition/logs/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  saveWater: (payload) => apiRequest('/api/nutrition/water', { method: 'POST', body: JSON.stringify(payload) }),
  getMealSuggestions: () => apiRequest('/api/nutrition/suggestions'),

  // AI Regional Diet, PG Menu & Weekly Email Intelligence
  getDietProfile: () => apiRequest('/api/diet/profile'),
  updateDietProfile: (payload) => apiRequest('/api/diet/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getRegionalDietPlan: (date) => apiRequest(`/api/diet/plan${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  getPgMenus: () => apiRequest('/api/diet/pg-menus'),
  savePgMenu: (payload) => apiRequest('/api/diet/pg-menus', { method: 'POST', body: JSON.stringify(payload) }),
  deletePgMenu: (id) => apiRequest(`/api/diet/pg-menus/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  analyzeFoodMedia: (payload) => apiRequest('/api/diet/food-analyze', { method: 'POST', body: JSON.stringify(payload) }),
  getWeeklyNutritionReport: (endDate) => apiRequest(`/api/diet/weekly-report${endDate ? `?endDate=${encodeURIComponent(endDate)}` : ''}`),
  sendWeeklyNutritionEmail: (payload = {}) => apiRequest('/api/diet/weekly-report/send-email', { method: 'POST', body: JSON.stringify(payload) }),

  // Reports & Analytics
  getDailyReport: (date) => apiRequest(`/api/reports/daily?date=${encodeURIComponent(date)}`),
  getAnalytics: () => apiRequest('/api/reports/analytics'),
  applyPlanAdjustment: (payload) => apiRequest('/api/reports/apply-adjustment', { method: 'POST', body: JSON.stringify(payload) }),

  // Assistant & Export
  askAssistant: (message) => apiRequest('/api/assistant/chat', { method: 'POST', body: JSON.stringify({ message }) }),
  exportData: () => apiRequest('/api/export')
};
