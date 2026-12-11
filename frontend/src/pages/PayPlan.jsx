import React, { useState } from 'react';
import { Check, Sparkles, ShieldCheck, Zap, Crown } from 'lucide-react';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter Free',
    monthlyPrice: 0,
    annualPrice: 0,
    badge: 'Always Free',
    accent: '#38BDF8',
    description: 'Core on-device pose tracking and personal fitness calculators to build your daily habit.',
    features: [
      '7 Camera-Tracked Bodyweight Exercises',
      '100% On-Device MediaPipe Pose AI',
      'Smart Fitness Profile & BMR/TDEE Calculator',
      'Weight, Steps & Daily Nutrition Logging',
      'Basic Daily Workout Summary'
    ]
  },
  {
    id: 'pro',
    name: 'Pro Coach',
    monthlyPrice: 12,
    annualPrice: 9,
    badge: 'Most Popular',
    accent: '#6D28D9',
    highlighted: true,
    description: 'Full personalized workout splits, dual-camera angle sync, and deep progress analytics.',
    features: [
      'Everything in Starter Free',
      'Personalized Multi-Day Workout Splits & Swaps',
      'Dual-Camera QR Spine & Side-View Sync',
      'Daily AI Report & Weekly/Monthly Analytics',
      'Goal-Tailored Meal Suggestions & Budget Filters'
    ]
  },
  {
    id: 'elite',
    name: 'Studio Plus',
    monthlyPrice: 24,
    annualPrice: 19,
    badge: 'Complete OS',
    accent: '#D97706',
    description: 'Priority AI Fitness Assistant guidance, progressive overload coaching, and full data export.',
    features: [
      'Everything in Pro Coach',
      'Unlimited AI Fitness Assistant Q&A',
      'Pain & Recovery-Gated Overload Coaching',
      'Recorded Video Side-by-Side Form Comparison',
      'Full JSON Progress & Measurement Export'
    ]
  }
];

export default function PayPlan({ onNavigate }) {
  const [billing, setBilling] = useState('annual'); // 'monthly' | 'annual'
  const [selectedPlanId, setSelectedPlanId] = useState('starter');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-8">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-10 shadow-xl text-center">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-[#FCD34D]" /> Simple, Transparent Plans
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Choose Your Training Plan
          </h1>
          <p className="text-xs sm:text-sm text-[#CBD5E1]">
            Start free with on-device AI posture coaching, or upgrade anytime for personalized splits, meal suggestions, and deep analytics.
          </p>

          {/* Billing Toggle */}
          <div className="pt-2 inline-flex items-center gap-1 bg-white/10 p-1 rounded-full border border-white/15">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                billing === 'monthly' ? 'bg-white text-[#172554]' : 'text-[#CBD5E1]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                billing === 'annual' ? 'bg-[#38BDF8] text-[#050A18]' : 'text-[#CBD5E1]'
              }`}
            >
              Annual (Save 25%)
            </button>
          </div>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {PLANS.map((plan) => {
          const price = billing === 'annual' ? plan.annualPrice : plan.monthlyPrice;
          const isSelected = selectedPlanId === plan.id;

          return (
            <div
              key={plan.id}
              className={`calm-card p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden ${
                plan.highlighted ? 'ring-2 ring-[#6D28D9]' : ''
              }`}
            >
              <div className="h-1.5 w-full absolute top-0 left-0" style={{ backgroundColor: plan.accent }} />

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white inline-flex items-center gap-1"
                    style={{ backgroundColor: plan.accent }}
                  >
                    {plan.id === 'elite' ? <Crown className="w-3 h-3" /> : <Zap className="w-3 h-3" />}
                    {plan.badge}
                  </span>
                  {isSelected && (
                    <span className="text-[11px] font-extrabold text-[#16A34A]">Active Selection</span>
                  )}
                </div>

                <h2 className="text-2xl font-black text-[#172554]">{plan.name}</h2>
                <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{plan.description}</p>

                <div className="my-5 pb-5 border-b border-[#E2E8F0] flex items-baseline gap-1.5">
                  <span className="text-4xl font-black text-[#172554]">${price}</span>
                  <span className="text-xs font-semibold text-[#64748B]">
                    {price === 0 ? 'forever' : '/ month'}
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-[#172554]">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`w-full py-3 rounded-full text-xs font-extrabold transition-all ${
                    isSelected
                      ? 'bg-[#16A34A] text-white'
                      : plan.highlighted
                        ? 'btn-shimmer text-white'
                        : 'bg-[#172554] hover:bg-[#0F172A] text-white'
                  }`}
                >
                  {isSelected ? 'Selected Plan ✓' : price === 0 ? 'Start Free' : `Select ${plan.name}`}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Notice */}
      <div className="calm-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2.5 text-[#475569]">
          <ShieldCheck className="w-5 h-5 text-[#16A34A] shrink-0" />
          <span>All local training, fitness calculators, and tracking features are unlocked in this build for evaluation.</span>
        </div>
        {onNavigate && (
          <button
            onClick={() => onNavigate('profile')}
            className="px-5 py-2.5 rounded-full bg-[#6D28D9] text-white font-bold shrink-0"
          >
            Complete Registration →
          </button>
        )}
      </div>

    </div>
  );
}
