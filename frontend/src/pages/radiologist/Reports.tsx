import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card, Badge, LoadingState, EmptyState } from '@/components/ui';
import { FileText, CheckCircle, Clock, ScanLine, ArrowRight } from 'lucide-react';
import apiClient from '@/api/client';
import { toast } from '@/store/toast';
import { useNavigate } from 'react-router-dom';

export default function RadiologistReports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/reports/')
      .then((res) => setReports(res.data || []))
      .catch(() => toast.error('Failed to load radiology reports'))
      .finally(() => setLoading(false));
  }, []);

  // Mock worklist data for demonstration when no real data
  const worklist = reports.length > 0 ? reports : [
    { id: 'RPT-001', study_id: 'ST-9012', patient_name: 'Eleanor Vance', sequence: 'T1-Weighted Axial', status: 'DRAFT', created_at: new Date().toISOString() },
    { id: 'RPT-002', study_id: 'ST-8841', patient_name: 'Robert Chen', sequence: 'T2 FLAIR', status: 'FINALIZED', created_at: new Date(Date.now() - 86400000).toISOString() },
    { id: 'RPT-003', study_id: 'ST-7730', patient_name: 'James Wilson', sequence: 'T1 3D Volumetric', status: 'PENDING_REVIEW', created_at: new Date(Date.now() - 172800000).toISOString() },
  ];

  const statusVariant: Record<string, 'green' | 'yellow' | 'blue'> = {
    FINALIZED: 'green',
    DRAFT: 'yellow',
    PENDING_REVIEW: 'blue',
  };

  return (
    <AppShell title="Radiology Reports">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Imaging Study Interpretation Reports"
          subtitle="Review, annotate and finalize MRI study reports. Completed reports are forwarded to the referring physician."
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-warning-50 flex items-center justify-center shrink-0">
              <Clock size={20} className="text-warning-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-text-primary">
                {worklist.filter(r => r.status === 'DRAFT' || r.status === 'PENDING_REVIEW').length}
              </div>
              <div className="text-xs text-text-muted">Pending Finalization</div>
            </div>
          </Card>
          <Card className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-success-50 flex items-center justify-center shrink-0">
              <CheckCircle size={20} className="text-success" />
            </div>
            <div>
              <div className="text-2xl font-bold text-text-primary">
                {worklist.filter(r => r.status === 'FINALIZED').length}
              </div>
              <div className="text-xs text-text-muted">Finalized Reports</div>
            </div>
          </Card>
          <Card className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
              <ScanLine size={20} className="text-primary" />
            </div>
            <div>
              <div className="text-2xl font-bold text-text-primary">{worklist.length}</div>
              <div className="text-xs text-text-muted">Total Studies</div>
            </div>
          </Card>
        </div>

        {loading ? (
          <LoadingState text="Loading radiology reports..." />
        ) : (
          <Card className="p-6">
            <SectionHeader title="Study Report Queue" />
            <div className="space-y-3">
              {worklist.map((r: any) => (
                <div key={r.id} className="flex items-center justify-between p-4 bg-bg-muted rounded-xl border border-border hover:border-primary/40 transition-colors">
                  <div className="flex items-start gap-4">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <FileText size={16} className="text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold text-text-primary text-sm">{r.patient_name || `Report ${r.id}`}</div>
                      <div className="text-xs text-text-muted mt-0.5">
                        Study #{r.study_id} · {r.sequence || 'Brain MRI'} · {new Date(r.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={statusVariant[r.status] || 'yellow'}>{r.status?.replace('_', ' ')}</Badge>
                    {r.status !== 'FINALIZED' && (
                      <button
                        onClick={() => navigate(`/radiologist/studies/${r.study_id}`)}
                        className="btn-ghost text-xs text-primary font-medium flex items-center gap-1"
                      >
                        Open Study <ArrowRight size={12} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
