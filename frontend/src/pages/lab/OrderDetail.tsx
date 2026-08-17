import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Card, SectionHeader, PageHeader, Badge } from '@/components/ui';
import { Upload, CheckCircle, FileImage } from 'lucide-react';

export default function LabOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  return (
    <AppShell title={`Order Details — ${id}`}>
      <div className="max-w-4xl mx-auto space-y-6">
        <PageHeader title={`Scan Order #${id}`} subtitle="Patient: Eleanor Vance · Requested by Dr. Physician" back />
        <Card className="p-6 space-y-4">
          <SectionHeader title="Order Instructions" />
          <div className="p-4 rounded-xl bg-bg-muted text-sm text-text-secondary">
            Perform 3D Volumetric T1-Weighted MRI scan of the brain. Ensure slice thickness &lt;= 1mm for accurate automated dementia risk assessment and Grad-CAM hippocampal analysis.
          </div>
          <div className="flex justify-end pt-3">
            <button onClick={() => navigate('/lab/upload')} className="btn-primary">
              <Upload size={16} /> Proceed to Scan Upload
            </button>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
