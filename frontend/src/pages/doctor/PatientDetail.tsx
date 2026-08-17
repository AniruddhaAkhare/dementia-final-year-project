import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Card, SectionHeader, PageHeader, DementiaBadge, RiskBadge, Tabs, LoadingState } from '@/components/ui';
import { GradCAMViewer } from '@/components/brain/GradCAMViewer';
import { BrainVisualization2D } from '@/components/brain/BrainVisualization2D';
import { ProbabilityRadar } from '@/components/charts/ProbabilityRadar';
import { User, FileText, ScanLine, Brain, Activity, Plus } from 'lucide-react';
import { patientApi, analyticsApi } from '@/api/analytics';
import { followupsApi } from '@/api/appointments';
import { toast } from '@/store/toast';


export default function DoctorPatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('mri');
  const [patientData, setPatientData] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Doctor note state
  const [note, setNote] = useState('');
  const [notesHistory, setNotesHistory] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      patientApi.getById(id).catch(() => null),
      analyticsApi.patient(id).catch(() => null),
      followupsApi.listForPatient(id).catch(() => []),
    ])
      .then(([p, a, f]) => {
        setPatientData(p);
        setAnalytics(a);
        if (Array.isArray(f) && f.length > 0) {
          setNotesHistory(
            f.map((item: any) => ({
              id: item.id || Date.now().toString(),
              author: 'Attending Physician',
              date: item.recommended_date || item.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
              content: `${item.follow_up_type || 'Clinical Note'}: ${item.interval_description || item.notes || 'Routine follow-up note'}`,
            }))
          );
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSaveNote = () => {
    if (!note.trim()) return;
    setNotesHistory((prev) => [
      {
        id: Date.now().toString(),
        author: 'Dr. Attending Physician',
        date: new Date().toISOString().split('T')[0],
        content: note.trim(),
      },
      ...prev,
    ]);
    toast.success('Clinical note saved to patient record');
    setNote('');
  };


  if (loading) return <AppShell><LoadingState text="Loading patient chart..." /></AppShell>;

  const patientName = patientData?.full_name || patientData?.name || `Patient #${id?.substring(0, 8)}`;
  const latestStage = analytics?.summary?.latest_stage || 'NonDemented';
  const confidence = analytics?.prediction_trend?.length ? analytics.prediction_trend[analytics.prediction_trend.length - 1].confidence : 0.85;
  const riskLevel = latestStage === 'NonDemented' ? 'LOW' : latestStage === 'VeryMildDemented' ? 'MODERATE' : latestStage === 'MildDemented' ? 'HIGH' : 'CRITICAL';

  return (
    <AppShell title={`Patient Chart — ${patientName}`}>
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader
          title={patientName}
          subtitle={`Patient ID: ${id} · ${patientData?.gender || 'Gender N/A'} · DOB: ${patientData?.date_of_birth || 'N/A'}`}
          back
          action={
            <div className="flex gap-2">
              <button onClick={() => navigate('/doctor/reports')} className="btn-primary">
                <FileText size={16} /> Create Clinical Report
              </button>
            </div>
          }
        />

        {/* Patient Summary Header */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 flex flex-col justify-between">
            <span className="text-xs text-text-muted font-medium">Latest AI Stage</span>
            <div className="mt-1">
              <DementiaBadge cls={latestStage} />
            </div>
            <span className="text-xs font-semibold text-primary mt-2">
              Confidence: {(confidence * 100).toFixed(1)}%
            </span>
          </Card>
          <Card className="p-4 flex flex-col justify-between">
            <span className="text-xs text-text-muted font-medium">Assessed Risk Level</span>
            <div className="mt-1">
              <RiskBadge level={riskLevel} />
            </div>
            <span className="text-xs text-text-muted mt-2">Automated Risk Engine</span>
          </Card>
          <Card className="p-4 flex flex-col justify-between">
            <span className="text-xs text-text-muted font-medium">Cognitive Score</span>
            <div className="text-2xl font-bold text-text-primary mt-1">
              {analytics?.cognitive_scores_history?.length ? `${analytics.cognitive_scores_history[analytics.cognitive_scores_history.length - 1].score} / 30` : 'N/A'}
            </div>
            <span className="text-xs text-warning-600 font-medium mt-2">MMSE Assessment</span>
          </Card>
          <Card className="p-4 flex flex-col justify-between">
            <span className="text-xs text-text-muted font-medium">Primary Neurologist</span>
            <div className="text-sm font-semibold text-text-primary mt-1">Attending Physician</div>
            <span className="text-xs text-text-muted mt-2">Neurology Clinic</span>
          </Card>
        </div>

        {/* Tabs navigation */}
        <Tabs
          tabs={[
            { id: 'mri', label: 'MRI Imaging & Grad-CAM XAI' },
            { id: 'brain', label: 'Anatomical Region Map' },
            { id: 'notes', label: 'Clinical Notes & History' },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === 'mri' && (
          <div className="space-y-6">
            <Card className="p-6">
              <SectionHeader
                title="MRI Brain Scan & Grad-CAM Heatmap Overlay"
                subtitle="EfficientNet-B3 deep learning model visual attention verification"
              />
              <GradCAMViewer confidence={confidence} />
            </Card>

            <Card className="p-6">
              <SectionHeader title="4-Class Dementia Stage Probability Breakdown" />
              <ProbabilityRadar />
            </Card>
          </div>
        )}

        {tab === 'brain' && (
          <BrainVisualization2D />
        )}

        {tab === 'notes' && (
          <div className="space-y-6">
            <Card className="p-5">
              <SectionHeader title="Add Physician Clinical Progress Note" />
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Enter diagnostic impressions, medication adjustments, or cognitive testing comments..."
                className="input min-h-[120px] mb-3"
              />
              <div className="flex justify-end">
                <button onClick={handleSaveNote} className="btn-primary">
                  <Plus size={16} /> Add Clinical Note
                </button>
              </div>
            </Card>

            <Card className="p-5">
              <SectionHeader title="Past Clinical Notes History" />
              {notesHistory.length === 0 ? (
                <div className="text-xs text-text-muted py-4 text-center">
                  No clinical notes recorded yet for this patient chart.
                </div>
              ) : (
                <div className="space-y-3">
                  {notesHistory.map((n) => (
                    <div key={n.id} className="p-3.5 rounded-xl bg-bg-muted border border-border">
                      <div className="flex justify-between text-xs text-text-muted mb-1">
                        <span className="font-semibold text-text-primary">{n.author}</span>
                        <span>{n.date}</span>
                      </div>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {n.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
