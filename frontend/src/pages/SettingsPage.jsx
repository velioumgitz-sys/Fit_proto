import React, { useState } from 'react';
import {
  Settings, Volume2, ShieldCheck, Download, CheckCircle2, AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { getCoachPreferences, saveCoachPreferences } from '../utils/storage';

export default function SettingsPage({ onNavigate }) {
  const { user, profile, saveProfile } = useAuth();
  const [coachPrefs, setCoachPrefs] = useState(getCoachPreferences());
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const handleSaveCoach = (patch) => {
    const updated = saveCoachPreferences(patch);
    setCoachPrefs(updated);
    setStatusMsg('Live AI Coach audio & voice preferences saved.');
  };

  const handleTogglePhotoConsent = async () => {
    if (!profile) return;
    setError('');
    try {
      await saveProfile({ progressPhotoConsent: !profile.progressPhotoConsent });
      setStatusMsg('Progress photo privacy consent setting updated.');
    } catch (err) {
      setError(err.message || 'Could not update setting.');
    }
  };

  const handleExport = async () => {
    setError('');
    try {
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `formfit-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('Your personal fitness data JSON has been exported.');
    } catch (err) {
      setError(err.message || 'Could not export data.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-6">

      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#6D28D9] flex items-center justify-center">
            <Settings className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">Platform Settings & Privacy</h1>
            <p className="text-xs text-[#CBD5E1]">
              Configure Live AI Voice Coach cues, privacy consent, and account data export.
            </p>
          </div>
        </div>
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

      {/* Voice & Live Pose Coach Settings */}
      <div className="calm-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-black text-[#172554]">
          <Volume2 className="w-5 h-5 text-[#6D28D9]" />
          <span>Live AI Pose Coach Preferences</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] cursor-pointer">
            <span className="font-bold text-[#172554]">Voice Coaching Cues</span>
            <input
              type="checkbox"
              checked={Boolean(coachPrefs.voiceEnabled)}
              onChange={(e) => handleSaveCoach({ voiceEnabled: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] cursor-pointer">
            <span className="font-bold text-[#172554]">Rep Completion Sound Effects</span>
            <input
              type="checkbox"
              checked={Boolean(coachPrefs.soundEffects)}
              onChange={(e) => handleSaveCoach({ soundEffects: e.target.checked })}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-[#475569] mb-1">Cue Frequency</label>
            <select
              value={coachPrefs.frequency || 'balanced'}
              onChange={(e) => handleSaveCoach({ frequency: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
            >
              <option value="gentle">Gentle (Key milestones only)</option>
              <option value="balanced">Balanced (Recommended)</option>
              <option value="detailed">Detailed (Frequent alignment feedback)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#475569] mb-1">Speech Rate ({coachPrefs.speechRate || 0.95}x)</label>
            <input
              type="range"
              min="0.7"
              max="1.3"
              step="0.05"
              value={coachPrefs.speechRate || 0.95}
              onChange={(e) => handleSaveCoach({ speechRate: Number(e.target.value) })}
              className="w-full mt-2"
            />
          </div>
        </div>
      </div>

      {/* Account & Privacy */}
      <div className="calm-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-black text-[#172554]">
          <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
          <span>Account, Privacy & Data Controls</span>
        </div>

        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-[#172554] block">{user?.name || 'FormFit Athlete'}</strong>
              <span className="text-[#64748B]">Local personal fitness profile</span>
            </div>
            <button
              onClick={() => onNavigate('profile')}
              className="px-4 py-2 rounded-full bg-[#EDE9FE] text-[#6D28D9] font-bold"
            >
              Edit Profile & Nutrition Targets
            </button>
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] cursor-pointer">
            <div>
              <strong className="text-[#172554] block">Allow Progress Photo Storage (Opt-In)</strong>
              <span className="text-[#64748B]">Photos are never uploaded without explicit per-entry consent.</span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(profile?.progressPhotoConsent)}
              onChange={handleTogglePhotoConsent}
            />
          </label>

          <div className="pt-2">
            <button
              onClick={handleExport}
              className="px-5 py-2.5 rounded-full bg-[#172554] text-white font-bold inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Export All My Data (JSON)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
