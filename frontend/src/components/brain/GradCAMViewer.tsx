import React, { useState } from 'react';
import { Eye, EyeOff, Layers, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface GradCAMViewerProps {
  originalUrl?: string;
  heatmapUrl?: string;
  overlayUrl?: string;
  regions?: Array<{ region_name: string; importance_score: number; description?: string }>;
  confidence?: number;
}

export const GradCAMViewer: React.FC<GradCAMViewerProps> = ({
  originalUrl,
  heatmapUrl,
  overlayUrl,
  regions = [],
  confidence = 0.85,
}) => {
  const [opacity, setOpacity] = useState<number>(0.65);
  const [viewMode, setViewMode] = useState<'overlay' | 'side-by-side' | 'heatmap-only'>('overlay');
  const [zoom, setZoom] = useState<number>(1);

  // Fallback demo MRI canvas if image URL is placeholder
  const renderFallbackMRI = (isHeatmap = false) => (
    <div
      className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden rounded-xl border border-border"
      style={{
        background: isHeatmap
          ? 'radial-gradient(circle at 45% 45%, rgba(220,38,38,0.7) 0%, rgba(217,119,6,0.5) 30%, rgba(59,130,246,0.3) 60%, rgba(15,23,42,0.95) 100%)'
          : 'radial-gradient(circle at 50% 50%, #334155 0%, #1e293b 50%, #0f172a 100%)',
      }}
    >
      <svg className="w-48 h-48 opacity-40" viewBox="0 0 100 100">
        <path
          d="M 50 15 C 30 15 20 30 20 50 C 20 70 30 85 50 85 C 70 85 80 70 80 50 C 80 30 70 15 50 15 Z"
          fill="none"
          stroke="#94A3B8"
          strokeWidth="2"
        />
        <path d="M 50 15 L 50 85" stroke="#94A3B8" strokeWidth="1" strokeDasharray="2,2" />
        <circle cx="35" cy="45" r="10" fill="none" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="65" cy="45" r="10" fill="none" stroke="#94A3B8" strokeWidth="1.5" />
      </svg>
      <span className="text-xs text-slate-400 font-mono absolute bottom-3">
        {isHeatmap ? 'Grad-CAM Attention Map' : 'Original Axial Slice'}
      </span>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-bg-muted rounded-xl border border-border">
        <div className="flex items-center gap-1.5">
          {(['overlay', 'side-by-side', 'heatmap-only'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                viewMode === mode
                  ? 'bg-bg-surface text-primary shadow-xs font-semibold'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {mode.replace('-', ' ')}
            </button>
          ))}
        </div>

        {viewMode === 'overlay' && (
          <div className="flex items-center gap-3 px-3 py-1 bg-bg-surface rounded-lg border border-border">
            <span className="text-xs font-medium text-text-secondary">Heatmap Opacity</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={opacity}
              onChange={(e) => setOpacity(parseFloat(e.target.value))}
              className="w-24 accent-primary cursor-pointer"
            />
            <span className="text-xs font-mono text-text-muted w-8">{Math.round(opacity * 100)}%</span>
          </div>
        )}

        <div className="flex items-center gap-1">
          <button onClick={() => setZoom((z) => Math.min(z + 0.25, 2.5))} className="btn-icon !w-7 !h-7" title="Zoom In">
            <ZoomIn size={14} />
          </button>
          <button onClick={() => setZoom((z) => Math.max(z - 0.25, 0.75))} className="btn-icon !w-7 !h-7" title="Zoom Out">
            <ZoomOut size={14} />
          </button>
          <button onClick={() => { setZoom(1); setOpacity(0.65); }} className="btn-icon !w-7 !h-7" title="Reset View">
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative min-h-[360px] bg-dark-900 rounded-xl p-4 flex items-center justify-center overflow-hidden">
        <div
          className="transition-transform duration-200 w-full h-full flex items-center justify-center"
          style={{ transform: `scale(${zoom})` }}
        >
          {viewMode === 'overlay' && (
            <div className="relative w-72 h-72 sm:w-80 sm:h-80">
              {/* Base image */}
              {originalUrl ? (
                <img src={originalUrl} alt="Original MRI" className="w-full h-full object-contain rounded-xl" />
              ) : (
                renderFallbackMRI(false)
              )}

              {/* Overlay heatmap */}
              <div className="absolute inset-0 transition-opacity duration-200" style={{ opacity }}>
                {overlayUrl || heatmapUrl ? (
                  <img src={overlayUrl || heatmapUrl} alt="Grad-CAM Heatmap" className="w-full h-full object-contain rounded-xl mix-blend-screen" />
                ) : (
                  renderFallbackMRI(true)
                )}
              </div>
            </div>
          )}

          {viewMode === 'side-by-side' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-400 font-medium mb-2">Original MRI Scan</span>
                <div className="w-64 h-64">
                  {originalUrl ? <img src={originalUrl} className="w-full h-full object-contain rounded-xl" /> : renderFallbackMRI(false)}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-400 font-medium mb-2">Grad-CAM Heatmap</span>
                <div className="w-64 h-64">
                  {heatmapUrl ? <img src={heatmapUrl} className="w-full h-full object-contain rounded-xl" /> : renderFallbackMRI(true)}
                </div>
              </div>
            </div>
          )}

          {viewMode === 'heatmap-only' && (
            <div className="w-72 h-72 sm:w-80 sm:h-80">
              {heatmapUrl ? (
                <img src={heatmapUrl} alt="Grad-CAM Heatmap" className="w-full h-full object-contain rounded-xl" />
              ) : (
                renderFallbackMRI(true)
              )}
            </div>
          )}
        </div>
      </div>

      {/* Anatomical Regions Explanation Legend */}
      {regions.length > 0 && (
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Extracted Anatomical Attention Regions</h4>
            <span className="text-xs font-medium text-primary">Explanation Confidence: {Math.round(confidence * 100)}%</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {regions.map((reg, idx) => (
              <div key={idx} className="p-2.5 rounded-lg bg-bg-muted border border-border flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-text-primary">{reg.region_name}</div>
                  {reg.description && <div className="text-[11px] text-text-muted mt-0.5">{reg.description}</div>}
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-danger-600">
                    {Math.round(reg.importance_score * 100)}%
                  </div>
                  <span className="text-[10px] text-text-muted">Weight</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
