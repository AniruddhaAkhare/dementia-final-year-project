import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card, Modal, Input, Select, LoadingState, EmptyState } from '@/components/ui';
import { FileText, Plus, CheckCircle, Download } from 'lucide-react';
import { reportsApi, patientApi } from '@/api/analytics';
import { toast } from '@/store/toast';

export default function DoctorReports() {
  const [reports, setReports] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [findings, setFindings] = useState('');
  const [recommendation, setRecommendation] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [repData, patData] = await Promise.all([
        reportsApi.list(),
        patientApi.list()
      ]);
      setReports(repData || []);
      setPatients(patData || []);
      if (patData && patData.length > 0) {
        setSelectedPatientId(patData[0].id);
      }
    } catch {
      toast.error('Failed to load clinical reports');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) {
      toast.error('Please select a patient');
      return;
    }
    setSubmitting(true);
    try {
      await reportsApi.create(selectedPatientId);
      toast.success('Clinical report finalized & dispatched');
      setShowModal(false);
      setFindings('');
      setRecommendation('');
      loadData();
    } catch {
      toast.error('Failed to issue clinical report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Clinical Reports Workspace">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Physician Clinical Reports"
          subtitle="Generate, review, and finalize formal neurological diagnostic reports"
          action={
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <Plus size={16} /> Draft New Report
            </button>
          }
        />

        {loading ? (
          <LoadingState text="Loading clinical reports..." />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<FileText size={32} />}
            title="No Formal Clinical Reports"
            description="Draft your first clinical report for an assigned patient after reviewing their MRI scan."
            action={
              <button onClick={() => setShowModal(true)} className="btn-primary">
                <Plus size={16} /> Draft First Report
              </button>
            }
          />
        ) : (
          <div className="space-y-4">
            {reports.map((r: any) => (
              <Card key={r.id} className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold text-text-primary text-base">
                      {r.report_body_json?.patient_info?.name || 'Patient Clinical Report'}
                    </h4>
                    <span className="text-xs text-text-muted">
                      Report #{r.id.substring(0, 8)} · {new Date(r.created_at || Date.now()).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="badge badge-green flex items-center gap-1">
                    <CheckCircle size={12} /> {r.status || 'FINALIZED'}
                  </span>
                </div>
                <p className="text-sm text-text-secondary mt-2 bg-bg-muted p-3 rounded-lg leading-relaxed">
                  {r.report_body_json?.disease_stage_explanation || r.report_body_json?.suggested_next_steps || 'Clinical findings processed and saved.'}
                </p>
              </Card>
            ))}
          </div>
        )}

        {/* Modal */}
        <Modal open={showModal} onClose={() => setShowModal(false)} title="Generate Formal Clinical Report">
          <form onSubmit={handleCreateReport} className="space-y-4">
            <Select
              label="Select Patient *"
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              options={patients.map((p) => ({
                value: p.id,
                label: `${p.full_name || p.name || 'Patient'} (${p.gender || 'Patient'})`
              }))}
            />
            <div>
              <label className="label">Diagnostic Findings & MRI Observations *</label>
              <textarea
                value={findings}
                onChange={(e) => setFindings(e.target.value)}
                placeholder="Detail structural atrophy, ventricular enlargement or cortical changes..."
                className="input min-h-[100px]"
                required
              />
            </div>
            <div>
              <label className="label">Clinical Recommendations & Medication *</label>
              <textarea
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value)}
                placeholder="Prescribe Cholinesterase inhibitors, lifestyle measures, follow-up timeline..."
                className="input min-h-[80px]"
                required
              />
            </div>
            <div className="flex justify-end gap-3 pt-3">
              <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Finalizing...' : 'Finalize & Issue Report'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
