import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth';
import { mriApi } from '@/api/mri';
import { predictionsApi } from '@/api/predictions';
import type { MRIStudy } from '@/types';
import { Card, SectionHeader, LoadingState, EmptyState, Modal, Input, Select, Badge } from '@/components/ui';
import { ScanLine, Upload, Plus, FileImage, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { toast } from '@/store/toast';

export default function PatientMRI() {
  const { user } = useAuthStore();
  const patientId = user?.profile?.id || '';
  const [studies, setStudies] = useState<MRIStudy[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Upload Form
  const [studyType, setStudyType] = useState('T1');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    if (!patientId) { setLoading(false); return; }
    loadStudies();
  }, [patientId]);

  const loadStudies = async () => {
    try {
      const data = await mriApi.listForPatient(patientId);
      setStudies(data);
    } catch {
      toast.error('Failed to load MRI studies');
    }
    setLoading(false);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Please select an MRI scan file');
      return;
    }
    setUploading(true);
    try {
      // Step 1: Create Study
      const study = await mriApi.createStudy(patientId, studyType, notes);
      // Step 2: Upload Image
      const img = await mriApi.uploadImage(study.id, selectedFile);
      // Step 3: Trigger Auto Prediction
      await predictionsApi.create(study.id, img.id);

      toast.success('MRI study uploaded & AI prediction complete!');
      setShowUploadModal(false);
      setSelectedFile(null);
      setNotes('');
      loadStudies();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      toast.error('Upload failed', msg || 'Could not process MRI file');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppShell title="MRI History & Upload">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="MRI Imaging Studies"
          subtitle="View uploaded brain MRI scans, DICOM studies, and trigger AI predictions"
          action={
            <button onClick={() => setShowUploadModal(true)} className="btn-primary">
              <Plus size={16} /> Upload New MRI
            </button>
          }
        />

        {loading ? (
          <LoadingState text="Fetching MRI studies..." />
        ) : studies.length === 0 ? (
          <EmptyState
            icon={<ScanLine size={32} />}
            title="No MRI Scans Uploaded"
            description="Upload your brain MRI DICOM or image file to run automated dementia classification and Grad-CAM explainability."
            action={
              <button onClick={() => setShowUploadModal(true)} className="btn-primary">
                <Upload size={16} /> Upload First Scan
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {studies.map((study) => (
              <Card key={study.id} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="badge badge-blue">{study.study_type} Scan</span>
                    <Badge variant={study.status === 'READY' ? 'green' : 'yellow'}>
                      {study.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center">
                      <FileImage size={20} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-text-primary">
                        Study ID: {study.id.substring(0, 8)}...
                      </div>
                      <div className="text-xs text-text-muted">
                        {new Date(study.study_date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  {study.notes && (
                    <p className="text-xs text-text-secondary line-clamp-2 bg-bg-muted p-2 rounded-lg mb-4">
                      {study.notes}
                    </p>
                  )}
                </div>

                <div className="border-t border-border pt-3 flex items-center justify-between text-xs text-text-muted">
                  <span>{study.images?.length || 1} image slice(s)</span>
                  <a href={`/patient/predictions`} className="text-primary font-medium flex items-center gap-1 hover:underline">
                    View AI Analysis <ArrowRight size={12} />
                  </a>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Upload Modal */}
        <Modal open={showUploadModal} onClose={() => setShowUploadModal(false)} title="Upload MRI Brain Scan">
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <Select
              label="MRI Sequence / Scan Type *"
              value={studyType}
              onChange={(e) => setStudyType(e.target.value)}
              options={[
                { value: 'T1', label: 'T1-Weighted (Recommended for Structural Atrophy)' },
                { value: 'T2', label: 'T2-Weighted' },
                { value: 'FLAIR', label: 'FLAIR Sequence' },
                { value: 'DWI', label: 'Diffusion Weighted (DWI)' },
              ]}
            />

            <div>
              <label className="label">MRI File (DICOM, PNG, JPG, NIfTI) *</label>
              <input
                type="file"
                accept="image/*,.dcm,.nii,.nii.gz"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="input cursor-pointer"
                required
              />
              <p className="text-xs text-text-muted mt-1">Maximum file size: 50MB</p>
            </div>

            <div>
              <label className="label">Clinical Notes (Optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any scanner metadata, clinical context or physician notes..."
                className="input min-h-[80px]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button type="button" onClick={() => setShowUploadModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={uploading} className="btn-primary">
                {uploading ? 'Processing & Running AI...' : 'Upload & Predict'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
