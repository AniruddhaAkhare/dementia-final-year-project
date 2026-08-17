import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { reportsApi } from '@/api/analytics';
import type { ClinicalReport } from '@/types';
import { Card, SectionHeader, LoadingState, EmptyState, Badge } from '@/components/ui';
import { FileText, Download, CheckCircle2, Clock } from 'lucide-react';
import { toast } from '@/store/toast';

export default function PatientReports() {
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsApi.list()
      .then(setReports)
      .catch(() => toast.error('Failed to load clinical reports'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell title="Clinical Reports">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Diagnostic & Clinical Reports"
          subtitle="AI-summarized and physician-finalized neurological report documentation"
        />

        {loading ? (
          <LoadingState text="Loading clinical reports..." />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<FileText size={32} />}
            title="No Clinical Reports Finalized"
            description="Once your physician reviews your MRI and AI prediction, your formal clinical diagnostic report will appear here."
          />
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <Card key={report.id} className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-base font-semibold text-text-primary">
                        Report #{report.id.substring(0, 8)}
                      </h4>
                      <Badge variant={report.status === 'FINALIZED' ? 'green' : 'yellow'}>
                        {report.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-text-muted">
                      Created on {new Date(report.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {report.status === 'FINALIZED' && (
                    <button className="btn-secondary text-xs self-start sm:self-auto">
                      <Download size={14} /> Download PDF
                    </button>
                  )}
                </div>

                {report.ai_generated_summary && (
                  <div className="mt-4 p-4 rounded-xl bg-primary-50/50 border border-primary-100 space-y-1">
                    <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                      AI Generated Clinical Summary
                    </span>
                    <p className="text-sm text-text-secondary leading-relaxed">
                      {report.ai_generated_summary}
                    </p>
                  </div>
                )}

                {report.report_body && (
                  <div className="mt-4 text-sm text-text-primary whitespace-pre-line leading-relaxed">
                    {report.report_body}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
