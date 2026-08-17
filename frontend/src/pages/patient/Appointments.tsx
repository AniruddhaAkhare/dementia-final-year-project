import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { appointmentsApi } from '@/api/appointments';
import type { Appointment } from '@/types';
import { Card, SectionHeader, LoadingState, EmptyState, Modal, Input, Select, Badge } from '@/components/ui';
import { Calendar, Plus, Clock, User, XCircle, CheckCircle } from 'lucide-react';
import { toast } from '@/store/toast';

export default function PatientAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Booking Form
  const [datetime, setDatetime] = useState('');
  const [type, setType] = useState('CONSULTATION');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const data = await appointmentsApi.list();
      setAppointments(data);
    } catch {
      toast.error('Failed to load appointments');
    }
    setLoading(false);
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      await appointmentsApi.cancel(id);
      toast.success('Appointment cancelled');
      loadAppointments();
    } catch {
      toast.error('Could not cancel appointment');
    }
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await appointmentsApi.book({
        appointment_datetime: new Date(datetime).toISOString(),
        appointment_type: type,
        notes,
      });
      toast.success('Appointment booked successfully');
      setShowModal(false);
      loadAppointments();
    } catch {
      toast.error('Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Appointments & Follow-ups">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Clinical Consultations"
          subtitle="Schedule consultations, MRI review sessions, and follow-ups with your neurologist"
          action={
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <Plus size={16} /> Book Appointment
            </button>
          }
        />

        {loading ? (
          <LoadingState text="Loading schedule..." />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={<Calendar size={32} />}
            title="No Scheduled Appointments"
            description="Book a consultation with your neurologist to discuss your MRI results and treatment plan."
            action={
              <button onClick={() => setShowModal(true)} className="btn-primary">
                <Calendar size={16} /> Book First Appointment
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {appointments.map((appt) => (
              <Card key={appt.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="badge badge-blue">{appt.appointment_type}</span>
                    <Badge variant={appt.status === 'SCHEDULED' ? 'green' : 'gray'}>
                      {appt.status}
                    </Badge>
                  </div>

                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center shrink-0">
                      <User size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-text-primary">
                        {appt.doctor_name || 'Assigned Specialist'}
                      </h4>
                      <p className="text-xs text-text-muted mt-0.5">Neurology Clinical Team</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-text-secondary bg-bg-muted p-2.5 rounded-lg mb-3">
                    <Clock size={14} className="text-primary" />
                    <span>{new Date(appt.appointment_datetime).toLocaleString()}</span>
                  </div>

                  {appt.notes && (
                    <p className="text-xs text-text-muted italic">"{appt.notes}"</p>
                  )}
                </div>

                {appt.status === 'SCHEDULED' && (
                  <div className="border-t border-border pt-3 mt-3 flex justify-end">
                    <button
                      onClick={() => handleCancel(appt.id)}
                      className="btn-ghost text-xs text-danger-600 hover:bg-danger-50"
                    >
                      <XCircle size={14} /> Cancel Appointment
                    </button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        {/* Modal */}
        <Modal open={showModal} onClose={() => setShowModal(false)} title="Book Neurologist Consultation">
          <form onSubmit={handleBookSubmit} className="space-y-4">
            <Input
              label="Date & Time *"
              type="datetime-local"
              value={datetime}
              onChange={(e) => setDatetime(e.target.value)}
              required
            />

            <Select
              label="Appointment Type *"
              value={type}
              onChange={(e) => setType(e.target.value)}
              options={[
                { value: 'CONSULTATION', label: 'Initial Dementia Consultation' },
                { value: 'MRI_REVIEW', label: 'MRI Scan & AI Results Review' },
                { value: 'COGNITIVE_TEST', label: 'Cognitive Evaluation (MMSE/MoCA)' },
                { value: 'FOLLOW_UP', label: 'Routine Treatment Follow-up' },
              ]}
            />

            <div>
              <label className="label">Notes for Doctor (Optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mention any recent memory symptoms or specific questions..."
                className="input min-h-[80px]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Booking...' : 'Confirm Appointment'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
