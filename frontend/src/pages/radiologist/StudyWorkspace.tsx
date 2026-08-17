import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Card, SectionHeader, PageHeader, Tabs } from '@/components/ui';
import { GradCAMViewer } from '@/components/brain/GradCAMViewer';
import { BrainSliceViewer } from '@/components/brain/BrainSliceViewer';
import { BrainVisualization2D } from '@/components/brain/BrainVisualization2D';
import { ProbabilityRadar } from '@/components/charts/ProbabilityRadar';

export default function RadiologistStudyWorkspace() {
  const { id } = useParams();
  const [tab, setTab] = useState('dicom');

  return (
    <AppShell title={`Study Workspace — ${id}`}>
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader
          title={`Radiology Workspace — Study ${id}`}
          subtitle="DICOM viewer, Grad-CAM attention heatmap, and slice stack analysis"
          back
        />

        <Tabs
          tabs={[
            { id: 'dicom', label: 'Grad-CAM & Heatmap XAI' },
            { id: 'slices', label: 'Slice Stack Navigation' },
            { id: 'brain', label: '2D Region Activation Map' },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === 'dicom' && (
          <div className="space-y-6">
            <Card className="p-6">
              <SectionHeader title="Deep Learning Grad-CAM Attention Heatmap" />
              <GradCAMViewer confidence={0.87} />
            </Card>

            <Card className="p-6">
              <SectionHeader title="Model Stage Probability Radar" />
              <ProbabilityRadar />
            </Card>
          </div>
        )}

        {tab === 'slices' && (
          <Card className="p-6">
            <BrainSliceViewer plane="AXIAL" />
          </Card>
        )}

        {tab === 'brain' && (
          <BrainVisualization2D />
        )}
      </div>
    </AppShell>
  );
}
