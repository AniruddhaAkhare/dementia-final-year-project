import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause, Layers } from 'lucide-react';
import type { BrainSlice } from '@/types';

interface BrainSliceViewerProps {
  slices?: BrainSlice[];
  plane?: 'AXIAL' | 'SAGITTAL' | 'CORONAL';
}

export const BrainSliceViewer: React.FC<BrainSliceViewerProps> = ({
  slices = [],
  plane = 'AXIAL',
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const totalSlices = slices.length || 24;

  const currentSlice = slices[currentIndex] || {
    sequence_index: currentIndex + 1,
    slice_url: '',
  };

  const handleNext = () => setCurrentIndex((prev) => (prev + 1) % totalSlices);
  const handlePrev = () => setCurrentIndex((prev) => (prev - 1 + totalSlices) % totalSlices);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
          <Layers size={14} className="text-primary" />
          <span>{plane} Plane Navigation</span>
        </div>
        <span className="text-xs font-mono font-medium text-text-secondary">
          Slice {currentIndex + 1} / {totalSlices}
        </span>
      </div>

      <div className="relative w-full h-72 sm:h-80 bg-dark-900 rounded-xl flex items-center justify-center border border-dark-700 overflow-hidden">
        {currentSlice.slice_url ? (
          <img src={currentSlice.slice_url} alt={`Slice ${currentIndex}`} className="w-full h-full object-contain" />
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400">
            <svg className="w-32 h-32 opacity-30" viewBox="0 0 100 100">
              <ellipse cx="50" cy="50" rx="35" ry="40" fill="none" stroke="#94A3B8" strokeWidth="2" />
              <line x1="15" y1="50" x2="85" y2="50" stroke="#94A3B8" strokeWidth="1" strokeDasharray="2,2" />
            </svg>
            <span className="text-xs font-mono mt-2">Axial Brain MRI Slice #{currentIndex + 1}</span>
          </div>
        )}
      </div>

      {/* Scrub Controls */}
      <div className="flex items-center gap-3 bg-bg-muted p-3 rounded-xl border border-border">
        <button onClick={handlePrev} className="btn-icon !w-8 !h-8">
          <ChevronLeft size={16} />
        </button>

        <input
          type="range"
          min={0}
          max={totalSlices - 1}
          value={currentIndex}
          onChange={(e) => setCurrentIndex(parseInt(e.target.value))}
          className="flex-1 accent-primary cursor-pointer"
        />

        <button onClick={handleNext} className="btn-icon !w-8 !h-8">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
