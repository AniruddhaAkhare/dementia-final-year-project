import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, SectionHeader, Input, DementiaBadge, RiskBadge, LoadingState, EmptyState } from '@/components/ui';
import { Users, Search, ArrowRight, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { patientApi } from '@/api/analytics';

interface PatientItem {
  id: string;
  full_name?: string;
  name?: string;
  email?: string;
  gender?: string;
  phone_number?: string;
  phone?: string;
  date_of_birth?: string;
  latest_stage?: string;
  risk_level?: string;
  last_scan_date?: string;
}

export default function DoctorPatients() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    patientApi.list()
      .then((data: any) => setPatients(data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = patients.filter((p) => {
    const pName = p.full_name || p.name || '';
    const pEmail = p.email || '';
    return pName.toLowerCase().includes(search.toLowerCase()) ||
           pEmail.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <AppShell title="Patient Registry">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Physician Patient Directory"
          subtitle="Search and manage assigned clinical patients"
        />

        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patients by name or email..."
              className="input pl-10"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState text="Loading patient directory..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={32} />}
            title="No Patients Found"
            description={search ? "No patient matches your search query." : "No patients currently assigned to your clinical account."}
          />
        ) : (
          <Card className="p-0 overflow-hidden">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Patient Name</th>
                  <th>Gender / DOB</th>
                  <th>Contact</th>
                  <th>Latest Classification</th>
                  <th>Risk Level</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="font-semibold text-text-primary">{p.full_name || p.name || 'Anonymous Patient'}</td>
                    <td className="text-text-muted">{p.gender || 'N/A'} · {p.date_of_birth || 'N/A'}</td>
                    <td className="text-text-muted text-xs">{p.phone_number || p.phone || p.email || 'N/A'}</td>
                    <td><DementiaBadge cls={p.latest_stage || 'NonDemented'} /></td>
                    <td><RiskBadge level={p.risk_level || 'LOW'} /></td>
                    <td>
                      <button
                        onClick={() => navigate(`/doctor/patients/${p.id}`)}
                        className="btn-ghost text-xs text-primary font-medium"
                      >
                        View Chart <ArrowRight size={12} strokeWidth={2.5} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
