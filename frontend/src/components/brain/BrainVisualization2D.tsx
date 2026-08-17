import React, { useState } from 'react';
import type { AnatomicalRegion } from '@/types';
import { Card } from '@/components/ui';

interface BrainVisualization2DProps {
  regions?: AnatomicalRegion[];
  onRegionSelect?: (region: AnatomicalRegion) => void;
}

export const BrainVisualization2D: React.FC<BrainVisualization2DProps> = ({
  regions = [
    { id: '1', region_name: 'Hippocampus (Left & Right)', importance_score: 0.88, description: 'Primary site of atrophy in early Alzheimer’s disease; critical for short-term memory.', is_estimated: false },
    { id: '2', region_name: 'Temporal Lobe Cortex', importance_score: 0.74, description: 'Shows reduced metabolic activity and cortical thinning associated with mild cognitive impairment.', is_estimated: false },
    { id: '3', region_name: 'Parietal Lobe', importance_score: 0.52, description: 'Moderate structural change affecting spatial awareness and sensory processing.', is_estimated: true },
    { id: '4', region_name: 'Frontal Lobe', importance_score: 0.35, description: 'Preserved structural volume; minimal early-stage atrophy detected.', is_estimated: true },
  ],
  onRegionSelect,
}) => {
  const [selected, setSelected] = useState<AnatomicalRegion | null>(regions[0] || null);

  const handleSelect = (r: AnatomicalRegion) => {
    setSelected(r);
    if (onRegionSelect) onRegionSelect(r);
  };

  const getHeatColor = (score: number) => {
    if (score >= 0.75) return '#DC2626'; // High activation
    if (score >= 0.5) return '#D97706';  // Moderate activation
    if (score >= 0.25) return '#0EA5E9'; // Low activation
    return '#059669';                    // Normal
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      {/* Interactive Brain Map SVG Canvas */}
      <div className="card p-5 bg-dark-900 border-dark-700 flex flex-col items-center justify-center relative min-h-[320px]">
        <div className="text-xs text-slate-400 font-mono absolute top-3 left-4">
          Interactive Anatomical Region Map
        </div>

        <svg viewBox="0 0 400 350" className="w-full max-w-xs h-auto filter drop-shadow-xl">
          {/* Outer Brain Outline */}
          <path
            d="M 200 30 C 110 30 50 100 50 190 C 50 250 90 300 150 320 C 180 330 220 330 250 320 C 310 300 350 250 350 190 C 350 100 290 30 200 30 Z"
            fill="#1E293B"
            stroke="#475569"
            strokeWidth="3"
          />

          {/* Frontal Lobe */}
          <path
            d="M 200 40 C 140 45 90 90 80 150 C 130 150 170 120 200 100 Z"
            fill={getHeatColor(regions.find(r => r.region_name.includes('Frontal'))?.importance_score || 0.35)}
            fillOpacity={selected?.region_name.includes('Frontal') ? '0.85' : '0.45'}
            className="cursor-pointer transition-all duration-200 hover:fill-opacity-80"
            onClick={() => handleSelect(regions.find(r => r.region_name.includes('Frontal')) || regions[3])}
          />

          {/* Parietal Lobe */}
          <path
            d="M 200 40 C 260 45 310 90 320 150 C 270 150 230 120 200 100 Z"
            fill={getHeatColor(regions.find(r => r.region_name.includes('Parietal'))?.importance_score || 0.52)}
            fillOpacity={selected?.region_name.includes('Parietal') ? '0.85' : '0.45'}
            className="cursor-pointer transition-all duration-200 hover:fill-opacity-80"
            onClick={() => handleSelect(regions.find(r => r.region_name.includes('Parietal')) || regions[2])}
          />

          {/* Temporal Lobe */}
          <path
            d="M 80 155 C 80 230 130 280 190 280 C 170 210 130 170 80 155 Z"
            fill={getHeatColor(regions.find(r => r.region_name.includes('Temporal'))?.importance_score || 0.74)}
            fillOpacity={selected?.region_name.includes('Temporal') ? '0.85' : '0.45'}
            className="cursor-pointer transition-all duration-200 hover:fill-opacity-80"
            onClick={() => handleSelect(regions.find(r => r.region_name.includes('Temporal')) || regions[1])}
          />

          {/* Hippocampus Center Core */}
          <ellipse
            cx="200"
            cy="200"
            rx="45"
            ry="25"
            fill={getHeatColor(regions.find(r => r.region_name.includes('Hippocampus'))?.importance_score || 0.88)}
            fillOpacity={selected?.region_name.includes('Hippocampus') ? '0.9' : '0.6'}
            className="cursor-pointer transition-all duration-200 hover:fill-opacity-95 stroke-2 stroke-white/40"
            onClick={() => handleSelect(regions.find(r => r.region_name.includes('Hippocampus')) || regions[0])}
          />

          {/* Center Midline */}
          <path d="M 200 35 L 200 315" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="3,3" />

          {/* Labels */}
          <text x="200" y="195" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="bold">
            Hippocampus
          </text>
        </svg>

        <span className="text-[11px] text-slate-400 mt-2">
          Click any region to view detailed Grad-CAM importance metrics
        </span>
      </div>

      {/* Region Details Panel */}
      <div className="space-y-4">
        {selected ? (
          <Card className="p-5 border-l-4" style={{ borderLeftColor: getHeatColor(selected.importance_score) }}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-text-primary text-base">{selected.region_name}</h3>
              <span
                className="px-2.5 py-1 rounded-full text-xs font-mono font-bold text-white"
                style={{ backgroundColor: getHeatColor(selected.importance_score) }}
              >
                Score: {Math.round(selected.importance_score * 100)}%
              </span>
            </div>

            <p className="text-sm text-text-secondary leading-relaxed mb-4">
              {selected.description}
            </p>

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-text-muted font-medium">
                <span>Model Attention Weight</span>
                <span>{(selected.importance_score * 100).toFixed(1)} / 100</span>
              </div>
              <div className="w-full bg-bg-muted h-2 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${selected.importance_score * 100}%`,
                    backgroundColor: getHeatColor(selected.importance_score),
                  }}
                />
              </div>
            </div>
          </Card>
        ) : (
          <Card className="p-6 text-center text-text-muted">Select a region to inspect details</Card>
        )}

        {/* Region List */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted px-1">All Extracted Regions</h4>
          {regions.map((r) => (
            <button
              key={r.id}
              onClick={() => handleSelect(r)}
              className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                selected?.id === r.id
                  ? 'bg-primary-50/60 border-primary shadow-xs'
                  : 'bg-bg-surface border-border hover:bg-bg-muted'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: getHeatColor(r.importance_score) }}
                />
                <span className="text-sm font-medium text-text-primary">{r.region_name}</span>
              </div>
              <span className="text-xs font-mono text-text-muted">{Math.round(r.importance_score * 100)}%</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
