import React, { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth';
import { Card, SectionHeader, Input } from '@/components/ui';
import { Save } from 'lucide-react';
import { toast } from '@/store/toast';

export default function LabProfile() {
  const { user } = useAuthStore();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [empId, setEmpId] = useState('LAB-2024-9912');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Lab Technician profile updated');
  };

  return (
    <AppShell title="Lab Technician Settings">
      <div className="max-w-4xl mx-auto space-y-6">
        <SectionHeader title="Lab Technician Credentials & Profile" />
        <Card className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              <Input label="Email Address" value={user?.email || ''} disabled />
              <Input label="Employee / Certification ID" value={empId} onChange={(e) => setEmpId(e.target.value)} required />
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
