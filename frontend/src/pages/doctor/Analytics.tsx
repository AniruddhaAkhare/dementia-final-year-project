import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card, StatCard, LoadingState } from '@/components/ui';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Users, AlertTriangle, Activity } from 'lucide-react';
import { analyticsApi } from '@/api/analytics';

export default function DoctorAnalytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.doctor()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <AppShell><LoadingState text="Loading practice analytics..." /></AppShell>;

  const stageDist = data?.stage_distribution || {};
  const stageData = [
    { name: 'Non-Demented', value: stageDist.NonDemented || 0, color: '#059669' },
    { name: 'Very Mild', value: stageDist.VeryMildDemented || 0, color: '#0EA5E9' },
    { name: 'Mild', value: stageDist.MildDemented || 0, color: '#D97706' },
    { name: 'Moderate', value: stageDist.ModerateDemented || 0, color: '#DC2626' },
  ];

  return (
    <AppShell title="Clinical Practice Analytics">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Patient Cohort Analytics"
          subtitle="Dementia stage distribution and risk stratification across your patient population"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <StatCard label="Total Patient Cohort" value={data?.total_patients ?? 0} sub="Active patients" icon={<Users size={20} className="text-primary" />} iconBg="bg-primary-50" />
          <StatCard label="High/Critical Risk" value={data?.high_risk_patients_count ?? 0} sub="Require close monitoring" icon={<AlertTriangle size={20} className="text-danger" />} iconBg="bg-danger-50" />
          <StatCard label="Scans Tracked" value={Object.values(stageDist).reduce((a: any, b: any) => a + b, 0)} sub="Total AI inference runs" icon={<Activity size={20} className="text-violet-600" />} iconBg="bg-violet-50" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <SectionHeader title="Dementia Stage Distribution" />
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={stageData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {stageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-6">
            <SectionHeader title="Monthly Diagnosis Breakdown" />
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stageData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#1B4FD8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
