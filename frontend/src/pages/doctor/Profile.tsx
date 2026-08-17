import React, { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth';
import { Card, SectionHeader, Input, Badge } from '@/components/ui';
import { Save } from 'lucide-react';
import { toast } from '@/store/toast';

export default function DoctorProfile() {
  const { user } = useAuthStore();
  const profile = user?.profile || {};

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [specialization, setSpecialization] = useState((profile as Record<string, string>).specialization || 'Neurologist');
  const [license, setLicense] = useState((profile as Record<string, string>).registration_number || 'MCI/2022/1092');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Physician profile updated');
  };

  return (
    <AppShell title="Physician Settings">
      <div className="max-w-4xl mx-auto space-y-6">
        <SectionHeader title="Doctor Credentials & Settings" />
        <Card className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              <Input label="Email Address" value={user?.email || ''} disabled />
              <Input label="Specialization" value={specialization} onChange={(e) => setSpecialization(e.target.value)} required />
              <Input label="Medical License Number" value={license} onChange={(e) => setLicense(e.target.value)} required />
            </div>
            <div className="flex justify-end pt-3">
              <button type="submit" className="btn-primary">
                <Save size={16} /> Save Changes
              </button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
