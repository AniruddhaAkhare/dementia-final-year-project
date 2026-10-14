import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card } from '@/components/ui';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { ClipboardList, CheckCircle, Upload, AlertTriangle } from 'lucide-react';
import { analyticsApi } from '@/api/analytics';

const COLORS = ['#059669', '#1B4FD8', '#D97706', '#DC2626'];

export default function LabAnalytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.lab()
      .then((res) => setData(res))
      .catch(() => {/* use mock data */})
      .finally(() => setLoading(false));
  }, []);

  const orderVolume = [
    { month: 'May', completed: 18, pending: 2, failed: 1 },
    { month: 'Jun', completed: 22, pending: 3, failed: 0 },
    { month: 'Jul', completed: 27, pending: 1, failed: 1 },
    { month: 'Aug', completed: 19, pending: 2, failed: 0 },
    { month: 'Sep', completed: 31, pending: 4, failed: 1 },
    { month: 'Oct', completed: 22, pending: 3, failed: 0 },
  ];

  const uploadSuccessRate = [
    { month: 'May', rate: 94 },
    { month: 'Jun', rate: 97 },
    { month: 'Jul', rate: 96 },
    { month: 'Aug', rate: 100 },
    { month: 'Sep', rate: 97 },
    { month: 'Oct', rate: 98 },
  ];

  const modalityDist = [
    { name: 'T1 Axial', value: 42 },
    { name: 'T2 FLAIR', value: 31 },
    { name: 'T1 3D Vol', value: 18 },
    { name: 'DWI', value: 9 },
  ];

  const stats = data || {
    orders_total: 139,
    orders_completed: 122,
    orders_pending: 3,
    orders_failed: 2,
  };

  return (
    <AppShell title="Lab Analytics">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Lab Upload & Scan Order Analytics"
          subtitle="DICOM upload performance, order throughput, and quality metrics for your lab workstation"
        />

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
                <ClipboardList size={18} className="text-primary" />
              </div>
              <span className="text-xs text-text-muted font-medium">Total Orders</span>
            </div>
            <div className="text-3xl font-bold text-text-primary">{stats.orders_total}</div>
            <div className="text-xs text-text-muted mt-1">All-time scan requests</div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-success-50 flex items-center justify-center">
                <CheckCircle size={18} className="text-success" />
              </div>
              <span className="text-xs text-text-muted font-medium">Completed</span>
            </div>
            <div className="text-3xl font-bold text-text-primary">{stats.orders_completed}</div>
            <div className="text-xs text-success mt-1">
              {stats.orders_total > 0 ? Math.round((stats.orders_completed / stats.orders_total) * 100) : 0}% success rate
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-warning-50 flex items-center justify-center">
                <Upload size={18} className="text-warning-600" />
              </div>
              <span className="text-xs text-text-muted font-medium">Pending</span>
            </div>
            <div className="text-3xl font-bold text-text-primary">{stats.orders_pending}</div>
            <div className="text-xs text-text-muted mt-1">Awaiting DICOM upload</div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-danger-50 flex items-center justify-center">
                <AlertTriangle size={18} className="text-danger" />
              </div>
              <span className="text-xs text-text-muted font-medium">Failed</span>
            </div>
            <div className="text-3xl font-bold text-text-primary">{stats.orders_failed}</div>
            <div className="text-xs text-danger mt-1">Upload/QC failures</div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Order Volume */}
          <Card className="p-6">
            <SectionHeader title="Monthly Order Volume" />
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={orderVolume}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip contentStyle={{ background: '#1E2E52', border: 'none', borderRadius: 8 }} />
                <Bar dataKey="completed" name="Completed" fill="#059669" radius={[3, 3, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#D97706" radius={[3, 3, 0, 0]} />
                <Bar dataKey="failed" name="Failed" fill="#DC2626" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Upload Success Rate */}
          <Card className="p-6">
            <SectionHeader title="Upload Success Rate (%)" />
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={uploadSuccessRate}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis domain={[85, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip contentStyle={{ background: '#1E2E52', border: 'none', borderRadius: 8 }} />
                <Line type="monotone" dataKey="rate" stroke="#059669" strokeWidth={2} dot={{ fill: '#059669' }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Modality Distribution */}
          <Card className="p-6">
            <SectionHeader title="MRI Modality Distribution" />
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={modalityDist} dataKey="value" cx="50%" cy="50%" outerRadius={65} innerRadius={35}>
                    {modalityDist.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1E2E52', border: 'none', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 flex-1">
                {modalityDist.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i] }} />
                      <span className="text-xs text-text-secondary">{item.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-text-primary">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* QC Performance */}
          <Card className="p-6">
            <SectionHeader title="Quality Control Performance" />
            <div className="space-y-4">
              {[
                { label: 'DICOM Upload Success', value: stats.orders_completed, max: stats.orders_total, color: 'bg-success' },
                { label: 'Image Quality Pass Rate', value: 96, max: 100, color: 'bg-primary' },
                { label: 'Metadata Completeness', value: 89, max: 100, color: 'bg-violet-600' },
                { label: 'Auto-Prediction Trigger Rate', value: 78, max: 100, color: 'bg-warning-600' },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs text-text-muted mb-1">
                    <span>{item.label}</span>
                    <span className="font-semibold text-text-primary">{item.value} / {item.max}</span>
                  </div>
                  <div className="h-2 bg-bg-subtle rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${Math.round((item.value / item.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
