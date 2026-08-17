import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth';
import { AppShell } from '@/components/layout/AppShell';
import { Card, StatCard, SectionHeader, DementiaBadge, RiskBadge, LoadingState, EmptyState } from '@/components/ui';
import { analyticsApi } from '@/api/analytics';
import { mriApi } from '@/api/mri';
import { predictionsApi } from '@/api/predictions';
import { appointmentsApi } from '@/api/appointments';
import { Brain, ScanLine, Calendar, Shield, ArrowRight, Activity, Cpu, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Area, AreaChart
} from 'recharts';

interface LatestPred {
  predicted_class: string;
  confidence: number;
  risk_level: string;
  study_id?: string;
  id?: string;
}

export default function PatientDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const patientId = user?.profile?.id || '';

  const [analytics, setAnalytics] = useState<any>(null);
  const [latestPred, setLatestPred] = useState<LatestPred | null>(null);
  const [mriCount, setMriCount] = useState(0);
  const [appointments, setAppointments] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) { setLoading(false); return; }
    const load = async () => {
      try {
        const [anal, studies, appts] = await Promise.all([
          analyticsApi.patient(patientId),
          mriApi.listForPatient(patientId),
          appointmentsApi.list(),
        ]);
        setAnalytics(anal);
        setMriCount(studies.length);
        setAppointments(appts);

        // Get latest prediction from trend
        const trend = (anal as any)?.prediction_trend;
        if (trend && trend.length > 0) {
          const last = trend[trend.length - 1];
          setLatestPred({
            predicted_class: last.predicted_class || last.class || 'NonDemented',
            confidence: last.confidence || 0.85,
            risk_level: last.predicted_class === 'NonDemented' ? 'LOW'
              : last.predicted_class === 'VeryMildDemented' ? 'MODERATE'
              : last.predicted_class === 'MildDemented' ? 'HIGH' : 'CRITICAL',
          });
        }
      } catch { /* silent */ }
      setLoading(false);
    };
    load();
  }, [patientId]);

  const trendData = (analytics as any)?.prediction_trend || [];

  if (loading) return <AppShell><LoadingState text="Loading your dashboard…" /></AppShell>;

  return (
    <AppShell title="Dashboard">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Welcome banner */}
        <div className="bg-gradient-to-r from-primary-900/30 to-dark-700/20 border border-primary/20 rounded-2xl p-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-text-primary mb-1">
              Good {getTimeGreeting()}, {user?.full_name?.split(' ')[0] || 'Patient'}
            </h2>
            <p className="text-sm text-text-muted">
              Your neurological health dashboard · Last updated {new Date().toLocaleDateString()}
            </p>
          </div>
          {latestPred && (
            <div className="hidden sm:flex flex-col items-end gap-1">
              <div className="text-xs text-text-muted">Latest AI Assessment</div>
              <DementiaBadge cls={latestPred.predicted_class} />
              <RiskBadge level={latestPred.risk_level} />
            </div>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="MRI Studies"
            value={mriCount}
            sub="Total uploaded"
            icon={<ScanLine size={20} className="text-primary" />}
            iconBg="bg-primary-50"
          />
          <StatCard
            label="AI Predictions"
            value={(analytics as any)?.summary?.total_scans ?? 0}
            sub="Analyses run"
            icon={<Cpu size={20} className="text-violet-600" />}
            iconBg="bg-violet-50"
          />
          <StatCard
            label="Appointments"
            value={appointments.length}
            sub="Scheduled"
            icon={<Calendar size={20} className="text-emerald-600" />}
            iconBg="bg-emerald-50"
          />
          <StatCard
            label="Risk Level"
            value={latestPred?.risk_level || 'N/A'}
            sub="Latest assessment"
            icon={<Activity size={20} className="text-warning-600" />}
            iconBg="bg-warning-50"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Prediction trend chart */}
          <div className="lg:col-span-2">
            <Card>
              <SectionHeader
                title="AI Confidence Trend"
                subtitle="Prediction confidence over time from MRI analyses"
                action={
                  <button onClick={() => navigate('/patient/analytics')} className="btn-ghost text-xs">
                    Full Analytics <ArrowRight size={12} />
                  </button>
                }
              />
              {trendData.length === 0 ? (
                <EmptyState
                  icon={<Activity size={32} />}
                  title="No prediction data yet"
                  description="Upload an MRI scan to get your first AI analysis"
                  action={<button onClick={() => navigate('/patient/mri')} className="btn-primary">Upload MRI</button>}
                />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={trendData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1B4FD8" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#1B4FD8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} tickFormatter={(v: any) => `${Math.round(v * 100)}%`} />
                    <Tooltip formatter={(v: any) => [`${(Number(v) * 100).toFixed(1)}%`, 'Confidence']} />
                    <Area type="monotone" dataKey="confidence" stroke="#1B4FD8" strokeWidth={2} fill="url(#confGrad)" dot={{ r: 3, fill: '#1B4FD8' }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Card>
          </div>

          {/* Quick actions */}
          <div className="space-y-4">
            {latestPred && (
              <Card className="border-l-4 border-l-warning">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-text-primary mb-1">Latest AI Prediction</div>
                    <DementiaBadge cls={latestPred.predicted_class} />
                    <div className="text-xs text-text-muted mt-1">
                      Confidence: {(latestPred.confidence * 100).toFixed(1)}%
                    </div>
                    <button onClick={() => navigate('/patient/predictions')} className="btn-ghost text-xs mt-2 -mx-2">
                      View Details <ArrowRight size={11} />
                    </button>
                  </div>
                </div>
              </Card>
            )}

            <Card>
              <SectionHeader title="Quick Actions" />
              <div className="space-y-2">
                {[
                  { label: 'Upload New MRI', path: '/patient/mri', icon: <ScanLine size={15} />, color: 'text-primary' },
                  { label: 'View AI Predictions', path: '/patient/predictions', icon: <Brain size={15} />, color: 'text-violet-600' },
                  { label: 'Medical Vault', path: '/patient/vault', icon: <Shield size={15} />, color: 'text-emerald-600' },
                  { label: 'Book Appointment', path: '/patient/appointments', icon: <Calendar size={15} />, color: 'text-amber-600' },
                ].map((a) => (
                  <button
                    key={a.path}
                    onClick={() => navigate(a.path)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-bg-muted transition-colors text-left"
                  >
                    <span className={a.color}>{a.icon}</span>
                    <span className="text-sm font-medium text-text-secondary">{a.label}</span>
                    <ArrowRight size={13} className="ml-auto text-text-muted" />
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-3 p-4 bg-bg-muted border border-border rounded-xl text-xs text-text-muted">
          <AlertTriangle size={14} className="text-warning shrink-0 mt-0.5" />
          <p>AI predictions are generated by EfficientNet-B3 deep learning model for clinical decision support only. They do not constitute a medical diagnosis. Always consult your neurologist or healthcare provider for medical decisions.</p>
        </div>
      </div>
    </AppShell>
  );
}

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
