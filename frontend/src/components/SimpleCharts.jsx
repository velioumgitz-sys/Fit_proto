import React from 'react';

export function SimpleLineChart({ points = [], valueKey = 'weightKg', labelKey = 'recordedDate', unit = 'kg', color = '#38BDF8', targetValue = null, emptyMessage = 'Log at least 2 entries to see your trend chart.' }) {
  if (!points || points.length === 0) {
    return (
      <div className="h-44 rounded-2xl bg-[#0B111C]/70 border border-dashed border-[#38BDF8]/30 flex items-center justify-center text-xs text-[#94A3B8] px-4 text-center">
        {emptyMessage}
      </div>
    );
  }

  const values = points.map(p => Number(p[valueKey] || 0));
  if (targetValue !== null && targetValue !== undefined) values.push(Number(targetValue));
  const minVal = Math.min(...values) - 1;
  const maxVal = Math.max(...values) + 1;
  const range = Math.max(1, maxVal - minVal);

  const w = 500;
  const h = 160;
  const padX = 28;
  const padY = 18;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? w / 2 : padX + (idx / (points.length - 1)) * innerW;
    const y = padY + innerH - ((Number(p[valueKey]) - minVal) / range) * innerH;
    return { x, y, val: p[valueKey], label: p[labelKey] };
  });

  const polyline = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const targetY = targetValue !== null && targetValue !== undefined
    ? padY + innerH - ((Number(targetValue) - minVal) / range) * innerH
    : null;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44 overflow-visible">
        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((frac) => {
          const gy = padY + innerH * frac;
          const labelVal = (maxVal - range * frac).toFixed(1);
          return (
            <g key={frac}>
              <line x1={padX} y1={gy} x2={w - padX} y2={gy} stroke="rgba(148, 163, 184, 0.2)" strokeDasharray="3 3" />
              <text x={0} y={gy + 3} fontSize="9" fill="#94A3B8">{labelVal}</text>
            </g>
          );
        })}

        {/* Optional Target Line */}
        {targetY !== null && (
          <g>
            <line x1={padX} y1={targetY} x2={w - padX} y2={targetY} stroke="#2DD4BF" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={w - padX} y={targetY - 4} fontSize="9" fill="#2DD4BF" textAnchor="end" fontWeight="bold">
              Target {targetValue} {unit}
            </text>
          </g>
        )}

        {/* Trend Path */}
        {coords.length > 1 && (
          <polyline fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={polyline} />
        )}

        {/* Data Points */}
        {coords.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r="4.5" fill="#0B111C" stroke={color} strokeWidth="2.5" />
            <title>{`${c.label}: ${c.val} ${unit}`}</title>
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between text-[10px] text-[#64748B] px-6 mt-1">
        <span>{points[0]?.[labelKey]}</span>
        {points.length > 1 && <span>{points[points.length - 1]?.[labelKey]}</span>}
      </div>
    </div>
  );
}

export function SimpleBarChart({ bars = [], valueKey = 'steps', labelKey = 'label', color = '#FB923C', goalValue = null, emptyMessage = 'No activity logged yet.' }) {
  if (!bars || bars.length === 0) {
    return (
      <div className="h-44 rounded-2xl bg-[#0B111C]/70 border border-dashed border-[#FB923C]/30 flex items-center justify-center text-xs text-[#94A3B8] px-4 text-center">
        {emptyMessage}
      </div>
    );
  }

  const maxVal = Math.max(...bars.map(b => Number(b[valueKey] || 0)), Number(goalValue || 0), 10);

  return (
    <div className="w-full">
      <div className="h-40 flex items-end justify-between gap-2 pt-4 pb-1 px-2 border-b border-[#E2E8F0] relative">
        {bars.map((b, i) => {
          const val = Number(b[valueKey] || 0);
          const pct = Math.max(4, Math.round((val / maxVal) * 100));
          return (
            <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group" title={`${b[labelKey]}: ${val}`}>
              <span className="text-[9px] font-bold text-[#475569] mb-1 opacity-80 group-hover:opacity-100">
                {val > 0 ? val.toLocaleString() : ''}
              </span>
              <div
                className="w-full max-w-[34px] rounded-t-lg transition-all duration-500"
                style={{
                  height: `${val === 0 ? 4 : pct}%`,
                  backgroundColor: val === 0 ? 'rgba(148, 163, 184, 0.2)' : color
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2 px-2 mt-1.5">
        {bars.map((b, i) => (
          <span key={i} className="flex-1 text-center text-[10px] font-semibold text-[#64748B] truncate">
            {b[labelKey]}
          </span>
        ))}
      </div>
    </div>
  );
}
