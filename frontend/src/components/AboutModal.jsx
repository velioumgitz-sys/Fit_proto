import React from 'react';
import { X, ShieldCheck, Heart, Sparkles, Cpu, Compass } from 'lucide-react';

export default function AboutModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#172554]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-2xl bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-[#DCE3F0] shadow-xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full bg-[#F4F6FB] hover:bg-[#EDE9FE] text-[#172554] transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#EDE9FE] text-[#172554] flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#6D28D9] font-semibold">
              Our Movement Philosophy
            </span>
            <h3 className="text-2xl font-bold text-[#172554]">
              About FormFit
            </h3>
          </div>
        </div>

        <p className="text-sm text-[#475569] leading-relaxed mb-6">
          FormFit was born from a simple belief: exercise technology shouldn't feel loud, aggressive, or intimidating. Instead, movement should be peaceful, intelligent, and deeply supportive of your natural biomechanics.
        </p>

        {/* Core Pillars Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          
          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
            <div className="flex items-center gap-2 text-[#172554] font-semibold text-sm mb-1.5">
              <ShieldCheck className="w-4 h-4 text-[#6D28D9]" />
              <span>100% On-Device Privacy</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              Your camera feed never leaves your device. All MediaPipe AI pose detection runs locally in your browser.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
            <div className="flex items-center gap-2 text-[#172554] font-semibold text-sm mb-1.5">
              <Compass className="w-4 h-4 text-[#6D28D9]" />
              <span>Anatomical Biomechanics</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              Real-time vector angle math tracking 33 skeletal joints to protect your lower back, knees, and shoulders.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
            <div className="flex items-center gap-2 text-[#172554] font-semibold text-sm mb-1.5">
              <Heart className="w-4 h-4 text-[#6D28D9]" />
              <span>Calm, Encouraging Coaching</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              Constructive, friendly feedback that helps you build intuitive body awareness without stress or guilt.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0]">
            <div className="flex items-center gap-2 text-[#172554] font-semibold text-sm mb-1.5">
              <Cpu className="w-4 h-4 text-[#6D28D9]" />
              <span>Zero Backend Latency</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              Pure client-side React & WebAssembly. Instant response times, smooth frame rates, and zero external logins.
            </p>
          </div>

        </div>

        <div className="pt-4 border-t border-[#DCE3F0] flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-full text-xs font-semibold bg-[#172554] text-white hover:bg-[#172554] transition-colors"
          >
            Close & Start Moving
          </button>
        </div>

      </div>
    </div>
  );
}

