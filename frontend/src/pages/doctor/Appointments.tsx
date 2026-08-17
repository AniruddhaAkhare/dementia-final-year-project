import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card, Badge } from '@/components/ui';
import { Calendar, Clock, User } from 'lucide-react';

export default function DoctorAppointments() {
  return (
    <AppShell title="Physician Schedule">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Scheduled Clinical Appointments"
          subtitle="View upcoming patient consultations and MRI review sessions"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { id: '1', patient: 'Eleanor Vance', type: 'MRI Scan & AI Review', time: 'Today, 2:30 PM' },
            { id: '2', patient: 'Robert Chen', type: 'Cognitive Evaluation', time: 'Tomorrow, 10:00 AM' },
          ].map((a) => (
            <Card key={a.id} className="p-5 space-y-3">
              <div className="flex justify-between items-center">
                <span className="badge badge-blue">{a.type}</span>
                <Badge variant="green">CONFIRMED</Badge>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center font-bold">
                  {a.patient.charAt(0)}
                </div>
                <div>
                  <h4 className="font-semibold text-text-primary text-sm">{a.patient}</h4>
                  <div className="flex items-center gap-1.5 text-xs text-text-muted mt-0.5">
                    <Clock size={12} /> {a.time}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
