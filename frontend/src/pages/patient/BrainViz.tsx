import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { BrainVisualization2D } from '@/components/brain/BrainVisualization2D';
import { BrainSliceViewer } from '@/components/brain/BrainSliceViewer';
import { SectionHeader, Tabs } from '@/components/ui';
import { useState } from 'react';

export default function PatientBrain() {
  const [tab, setTab] = useState('2d');

  return (
    <AppShell title="Brain Visualization">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <SectionHeader
            title="Anatomical Brain & Slice Workspace"
            subtitle="Interactive 2D anatomical map and slice stack navigation"
          />
          <Tabs
            tabs={[
              { id: '2d', label: '2D Anatomical Map' },
              { id: 'slices', label: 'MRI Slices' },
            ]}
            active={tab}
            onChange={setTab}
          />
        </div>

        {tab === '2d' ? (
          <BrainVisualization2D />
        ) : (
          <BrainSliceViewer plane="AXIAL" />
        )}
      </div>
    </AppShell>
  );
}
