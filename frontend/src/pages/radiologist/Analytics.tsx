import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card } from '@/components/ui';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { ScanLine, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { analyticsApi } from '@/api/analytics';

const COLORS = ['#1B4FD8', '#059669', '#D97706', '#DC2626'];

export default function RadiologistAnalytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.radiologist()
      .then((res) => setData(res))
      .catch(() => {/* use mock data */})
      .finally(() => setLoading(false));
  }, []);

  // Rich mock data for radiology analytics
  const studyVolume = [
    { month: 'May', assigned: 18, completed: 15, pending: 3 },
    { month: 'Jun', assigned: 22, completed: 20, pending: 2 },
    { month: 'Jul', assigned: 27, completed: 25, pending: 2 },
    { month: 'Aug', assigned: 19, completed: 19, pending: 0 },
    { month: 'Sep', assigned: 31, completed: 28, pending: 3 },
    { month: 'Oct', assigned: 24, completed: 21, pending: 3 },
  ];

  const avgTurnaround = [
    { month: 'May', hours: 3.2 },
    { month: 'Jun', hours: 2.8 },
    { month: 'Jul', hours: 2.5 },
    { month: 'Aug', hours: 2.1 },
    { month: 'Sep', hours: 2.9 },
    { month: 'Oct', hours: 2.4 },
  ];

  const sequenceDist = [
    { name: 'T1 Axial', value: 38 },
    { name: 'T2 FLAIR', value: 29 },
    { name: 'T1 3D Vol', value: 21 },
    { name: 'DWI', value: 12 },
  ];

  const stats = data || {
    studies_assigned: 141,
    studies_completed: 128,
    studies_pending: 3,
    avg_completion_time_hours: 2.4,
  };

  return (
    <AppShell title="Radiology Analytics">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Imaging Performance & Throughput Analytics"
          subtitle="Study volume, turnaround time, and modality distribution for your radiologist workstation"
        />

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
                <ScanLine size={18} className="text-primary" />
              </div>
              <span className="text-xs text-text-muted font-medium">Total Assigned</span>
            </div>
            <div className="text-3xl font-bold text-text-primary">{stats.studies_assigned}</div>
            <div className="text-xs text-text-muted mt-1">All-time studies</div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-success-50 flex items-center justify-center">
                <CheckCircle size={18} className="text-success" />
              </div>
              <span className="text-xs text-text-muted font-medium">Completed</span>
            </div>
            <div className="text-3xl font-bold text-text-primary">{stats.studies_completed}</div>
            <div className="text-xs text-success mt-1">
              {stats.studies_assigned > 0 ? Math.round((stats.studies_completed / stats.studies_assigned) * 100) : 0}% completion rate
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-warning-50 flex items-center justify-center">
                <Clock size={18} className="text-warning-600" />
              </div>
              <span className="text-xs text-text-muted font-medium">Pending</span>
            </div>
            <div className="text-3xl font-bold text-text-primary">{stats.studies_pending}</div>
            <div className="text-xs text-text-muted mt-1">Awaiting review</div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center">
                <TrendingUp size={18} className="text-violet-600" />
              </div>
              <span className="text-xs text-text-muted font-medium">Avg Turnaround</span>
            </div>
            <div className="text-3xl font-bold text-text-primary">{stats.avg_completion_time_hours ?? 2.4}h</div>
            <div className="text-xs text-text-muted mt-1">Report finalization</div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Study Volume Chart */}
          <Card className="p-6">
            <SectionHeader title="Monthly Study Volume" />
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={studyVolume}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip contentStyle={{ background: '#1E2E52', border: 'none', borderRadius: 8 }} />
                <Bar dataKey="completed" name="Completed" fill="#059669" radius={[3, 3, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#D97706" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Turnaround Time Trend */}
          <Card className="p-6">
            <SectionHeader title="Avg Turnaround Time (hours)" />
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={avgTurnaround}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} domain={[0, 5]} />
                <Tooltip contentStyle={{ background: '#1E2E52', border: 'none', borderRadius: 8 }} />
                <Line type="monotone" dataKey="hours" stroke="#1B4FD8" strokeWidth={2} dot={{ fill: '#1B4FD8' }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Sequence Distribution */}
          <Card className="p-6">
            <SectionHeader title="MRI Sequence Distribution" />
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={sequenceDist} dataKey="value" cx="50%" cy="50%" outerRadius={65} innerRadius={35}>
                    {sequenceDist.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1E2E52', border: 'none', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 flex-1">
                {sequenceDist.map((item, i) => (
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

          {/* Performance Summary */}
          <Card className="p-6">
            <SectionHeader title="Radiologist Performance Summary" />
            <div className="space-y-4">
              {[
                { label: 'Studies Interpreted', value: stats.studies_completed, max: stats.studies_assigned, color: 'bg-primary' },
                { label: 'Report Quality Score', value: 92, max: 100, color: 'bg-success' },
                { label: 'Critical Finding Flag Rate', value: 14, max: 100, color: 'bg-warning-600' },
                { label: 'Peer Review Accuracy', value: 97, max: 100, color: 'bg-violet-600' },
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
