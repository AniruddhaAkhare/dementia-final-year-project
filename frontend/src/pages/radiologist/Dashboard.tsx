import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, SectionHeader, StatCard, Badge } from '@/components/ui';
import { ScanLine, ClipboardList, CheckCircle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function RadiologistDashboard() {
  const navigate = useNavigate();

  return (
    <AppShell title="Radiologist Workstation">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Imaging Worklist & DICOM Analysis"
          subtitle="Assigned MRI scans, Grad-CAM attention maps, and study interpretations"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <StatCard label="Assigned Scans" value="18" sub="Total studies" icon={<ClipboardList size={20} className="text-primary" />} iconBg="bg-primary-50" />
          <StatCard label="Completed Reviews" value="15" sub="Finalized interpretations" icon={<CheckCircle size={20} className="text-success" />} iconBg="bg-success-50" />
          <StatCard label="Pending Worklist" value="3" sub="Awaiting review" icon={<ScanLine size={20} className="text-warning-600" />} iconBg="bg-warning-50" />
        </div>

        <Card className="p-6">
          <SectionHeader title="Assigned Imaging Studies Worklist" />
          <table className="table-base">
            <thead>
              <tr>
                <th>Study ID</th>
                <th>Patient</th>
                <th>Sequence</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {[
                { id: 'ST-9012', patient: 'Eleanor Vance', sequence: 'T1-Weighted Axial', status: 'PENDING' },
                { id: 'ST-8841', patient: 'Robert Chen', sequence: 'T2 FLAIR', status: 'READY' },
                { id: 'ST-7730', patient: 'James Wilson', sequence: 'T1 3D Volumetric', status: 'READY' },
              ].map((s) => (
                <tr key={s.id}>
                  <td className="font-mono text-xs font-semibold text-text-primary">{s.id}</td>
                  <td>{s.patient}</td>
                  <td className="text-xs text-text-muted">{s.sequence}</td>
                  <td><Badge variant={s.status === 'READY' ? 'green' : 'yellow'}>{s.status}</Badge></td>
                  <td>
                    <button
                      onClick={() => navigate(`/radiologist/studies/${s.id}`)}
                      className="btn-ghost text-xs text-primary font-medium"
                    >
                      Open Study Workspace <ArrowRight size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </AppShell>
  );
}
