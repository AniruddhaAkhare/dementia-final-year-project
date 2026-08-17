import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth';
import { analyticsApi } from '@/api/analytics';
import { Card, SectionHeader, LoadingState, StatCard, EmptyState } from '@/components/ui';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Activity, Brain, TrendingUp } from 'lucide-react';

export default function PatientAnalytics() {
  const { user } = useAuthStore();
  const patientId = user?.profile?.id || '';
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) { setLoading(false); return; }
    analyticsApi.patient(patientId)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [patientId]);

  if (loading) return <AppShell><LoadingState text="Calculating analytics..." /></AppShell>;

  const trendData = (data?.prediction_trend as Array<{ date: string; confidence: number }>) || [];
  const cognitiveData = (data?.cognitive_scores_history as Array<{ date: string; score: number }>) || [];
  const latestCog = cognitiveData.length ? cognitiveData[cognitiveData.length - 1].score : null;
  const adherence = data?.follow_up_adherence_rate ? `${Math.round(data.follow_up_adherence_rate * 100)}%` : 'N/A';

  return (
    <AppShell title="Longitudinal Analytics">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Disease Progression & Trend Metrics"
          subtitle="Tracking confidence trajectories and cognitive assessment history over time"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <StatCard label="Follow-up Adherence" value={adherence} sub="Adherence rate" icon={<Activity size={20} className="text-success" />} iconBg="bg-success-50" />
          <StatCard label="MMSE Score (Latest)" value={latestCog ? `${latestCog} / 30` : 'N/A'} sub="Cognitive assessment" icon={<Brain size={20} className="text-primary" />} iconBg="bg-primary-50" />
          <StatCard label="Total Scans Tracked" value={trendData.length} sub="Longitudinal studies" icon={<TrendingUp size={20} className="text-violet-600" />} iconBg="bg-violet-50" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <SectionHeader title="AI Prediction Confidence Trajectory" />
            {trendData.length === 0 ? (
              <EmptyState icon={<TrendingUp size={28} />} title="No scan trend data" description="Upload MRI scans over time to view AI confidence progression." />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} tickFormatter={(v: any) => `${Math.round(v * 100)}%`} />
                  <Tooltip formatter={(v: any) => [`${(Number(v) * 100).toFixed(1)}%`, 'Confidence']} />
                  <Line type="monotone" dataKey="confidence" stroke="#1B4FD8" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>

          <Card>
            <SectionHeader title="Cognitive Test Scores (MMSE)" />
            {cognitiveData.length === 0 ? (
              <EmptyState icon={<Brain size={28} />} title="No cognitive scores" description="Record MMSE cognitive evaluation scores to track cognitive history." />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={cognitiveData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 30]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [`${v} / 30`, 'MMSE Score']} />
                  <Bar dataKey="score" fill="#6366F1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
