import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, SectionHeader, StatCard, Badge } from '@/components/ui';
import { ClipboardList, Upload, CheckCircle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function LabDashboard() {
  const navigate = useNavigate();

  return (
    <AppShell title="Lab Technician Portal">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Scan Orders & Upload Portal"
          subtitle="Manage MRI scan upload requests, DICOM quality verification and scan ingestion"
          action={
            <button onClick={() => navigate('/lab/upload')} className="btn-primary">
              <Upload size={16} /> Upload MRI Scan
            </button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <StatCard label="Total Orders" value="25" sub="Scan requests" icon={<ClipboardList size={20} className="text-primary" />} iconBg="bg-primary-50" />
          <StatCard label="Completed Uploads" value="22" sub="Processed" icon={<CheckCircle size={20} className="text-success" />} iconBg="bg-success-50" />
          <StatCard label="Pending Scans" value="3" sub="Awaiting DICOM upload" icon={<Upload size={20} className="text-warning-600" />} iconBg="bg-warning-50" />
        </div>

        <Card className="p-6">
          <SectionHeader title="Pending Scan Work Orders" />
          <table className="table-base">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Patient Name</th>
                <th>Requested Modality</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {[
                { id: 'ORD-101', patient: 'Eleanor Vance', modality: 'Brain MRI T1 3D Volumetric', status: 'PENDING' },
                { id: 'ORD-102', patient: 'Robert Chen', modality: 'Brain MRI T2 FLAIR', status: 'COMPLETED' },
              ].map((o) => (
                <tr key={o.id}>
                  <td className="font-mono text-xs font-semibold">{o.id}</td>
                  <td>{o.patient}</td>
                  <td className="text-xs text-text-muted">{o.modality}</td>
                  <td><Badge variant={o.status === 'COMPLETED' ? 'green' : 'yellow'}>{o.status}</Badge></td>
                  <td>
                    <button onClick={() => navigate(`/lab/orders/${o.id}`)} className="btn-ghost text-xs text-primary font-medium">
                      Process Order <ArrowRight size={12} />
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
