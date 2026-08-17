import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card } from '@/components/ui';
import { GradCAMViewer } from '@/components/brain/GradCAMViewer';
import { BrainSliceViewer } from '@/components/brain/BrainSliceViewer';

export default function DoctorMRI() {
  return (
    <AppShell title="MRI Review Workspace">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Diagnostic MRI Review & XAI Inspection"
          subtitle="Review imaging studies with model explainability overlays and slice navigation"
        />

        <Card className="p-6">
          <GradCAMViewer confidence={0.87} />
        </Card>

        <Card className="p-6">
          <BrainSliceViewer plane="AXIAL" />
        </Card>
      </div>
    </AppShell>
  );
}
