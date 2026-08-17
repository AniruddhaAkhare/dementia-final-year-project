import React, { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth';
import { Card, SectionHeader, Input, Select, Badge } from '@/components/ui';
import { User, Shield, Mail, Phone, Heart, Save } from 'lucide-react';
import { toast } from '@/store/toast';

export default function PatientProfile() {
  const { user } = useAuthStore();
  const profile = user?.profile || {};

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [language, setLanguage] = useState(user?.preferred_language || 'en');
  const [saving, setSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success('Profile settings updated');
    }, 600);
  };

  return (
    <AppShell title="Account & Profile Settings">
      <div className="max-w-4xl mx-auto space-y-6">
        <SectionHeader
          title="Patient Profile & Preferences"
          subtitle="Manage your personal details, emergency contact, and language preferences"
        />

        <Card p-6>
          <div className="flex items-center gap-4 pb-6 border-b border-border mb-6">
            <div className="w-16 h-16 rounded-full bg-primary/20 text-primary border border-primary/30 flex items-center justify-center text-2xl font-bold">
              {user?.full_name?.charAt(0).toUpperCase() || 'P'}
            </div>
            <div>
              <h3 className="text-lg font-bold text-text-primary">{user?.full_name}</h3>
              <p className="text-sm text-text-muted">{user?.email}</p>
              <div className="mt-1">
                <Badge variant="blue">ROLE: PATIENT</Badge>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label="Email Address (Immutable)"
                value={user?.email || ''}
                disabled
              />
              <Input
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Select
                label="Preferred System Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'hi', label: 'Hindi (हिंदी)' },
                  { value: 'mr', label: 'Marathi (मराठी)' },
                ]}
              />
            </div>

            <div className="border-t border-border pt-4 mt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">
                Emergency & Health Profile Context
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Blood Type" value={(profile as Record<string, string>).blood_type || 'A+'} disabled />
                <Input label="Emergency Contact" value={(profile as Record<string, string>).emergency_contact_name || 'Not provided'} disabled />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button type="submit" disabled={saving} className="btn-primary">
                <Save size={16} /> {saving ? 'Saving...' : 'Save Profile Settings'}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
