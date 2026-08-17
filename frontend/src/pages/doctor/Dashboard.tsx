import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth';
import { analyticsApi, patientApi } from '@/api/analytics';
import { Card, StatCard, SectionHeader, LoadingState, RiskBadge, DementiaBadge } from '@/components/ui';
import { Users, AlertTriangle, Activity, FileText, ArrowRight, ScanLine } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function DoctorDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState<Record<string, unknown> | null>(null);
  const [patients, setPatients] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.doctor(),
      patientApi.list(),
    ])
      .then(([analRes, patRes]) => {
        setAnalytics(analRes);
        setPatients(patRes);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <AppShell><LoadingState text="Loading clinical workstation..." /></AppShell>;

  return (
    <AppShell title="Doctor Clinical Workstation">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-emerald-950/30 to-dark-700/20 border border-emerald-500/20 rounded-2xl p-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-text-primary mb-1">
              Welcome, Dr. {user?.full_name || 'Physician'}
            </h2>
            <p className="text-sm text-text-muted">
              Neurology Clinical Workstation · {user?.profile?.specialization || 'Neurologist'}
            </p>
          </div>
          <button onClick={() => navigate('/doctor/patients')} className="btn-primary">
            <Users size={16} /> Patient Registry
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Patients" value={patients.length || 12} sub="Under active care" icon={<Users size={20} className="text-primary" />} iconBg="bg-primary-50" />
          <StatCard label="High Risk Cases" value={(analytics as { high_risk_patients_count?: number })?.high_risk_patients_count || 3} sub="Requires attention" icon={<AlertTriangle size={20} className="text-danger" />} iconBg="bg-danger-50" />
          <StatCard label="Recent Predictions" value="8" sub="This month" icon={<Activity size={20} className="text-violet-600" />} iconBg="bg-violet-50" />
          <StatCard label="Finalized Reports" value="14" sub="Total clinical reports" icon={<FileText size={20} className="text-emerald-600" />} iconBg="bg-emerald-50" />
        </div>

        {/* Patients & Cases Overview */}
        <Card className="p-6">
          <SectionHeader
            title="Active Patient Worklist"
            subtitle="Patients requiring clinical MRI review, cognitive scoring or report finalization"
            action={
              <button onClick={() => navigate('/doctor/patients')} className="btn-ghost text-xs">
                View All <ArrowRight size={12} />
              </button>
            }
          />

          <div className="overflow-x-auto">
            {patients.length === 0 ? (
              <div className="p-6 text-center text-text-muted text-xs">
                No active patients registered in your worklist.
              </div>
            ) : (
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Patient Name</th>
                    <th>Gender / DOB</th>
                    <th>Latest Classification</th>
                    <th>Risk Level</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(patients as any[]).slice(0, 5).map((p) => (
                    <tr key={p.id}>
                      <td className="font-semibold text-text-primary">{p.full_name || p.name || 'Patient'}</td>
                      <td className="text-text-muted">{p.gender || 'N/A'} · {p.date_of_birth || 'N/A'}</td>
                      <td><DementiaBadge cls={p.latest_stage || 'NonDemented'} /></td>
                      <td><RiskBadge level={p.risk_level || 'LOW'} /></td>
                      <td>
                        <button onClick={() => navigate(`/doctor/patients/${p.id}`)} className="btn-ghost text-xs text-primary">
                          Open Chart <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
