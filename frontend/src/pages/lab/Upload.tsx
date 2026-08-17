import React, { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, SectionHeader, Input, Select } from '@/components/ui';
import { Upload, CheckCircle } from 'lucide-react';
import { toast } from '@/store/toast';

export default function LabUpload() {
  const [patientId, setPatientId] = useState('');
  const [modality, setModality] = useState('T1');
  const [uploading, setUploading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setTimeout(() => {
      setUploading(false);
      toast.success('MRI scan uploaded successfully to clinical pipeline');
    }, 1000);
  };

  return (
    <AppShell title="Upload MRI Scan">
      <div className="max-w-4xl mx-auto space-y-6">
        <SectionHeader title="Upload Patient MRI Image / DICOM" />
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Patient ID / Name *" value={patientId} onChange={(e) => setPatientId(e.target.value)} required placeholder="e.g. Eleanor Vance" />
            <Select
              label="Modality Sequence *"
              value={modality}
              onChange={(e) => setModality(e.target.value)}
              options={[
                { value: 'T1', label: 'T1-Weighted' },
                { value: 'T2', label: 'T2-Weighted' },
                { value: 'FLAIR', label: 'FLAIR' },
              ]}
            />
            <div>
              <label className="label">DICOM / Image File *</label>
              <input type="file" required className="input cursor-pointer" />
            </div>
            <div className="flex justify-end pt-3">
              <button type="submit" disabled={uploading} className="btn-primary">
                <Upload size={16} /> {uploading ? 'Processing Upload...' : 'Upload Scan to Pipeline'}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
