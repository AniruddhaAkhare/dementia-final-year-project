import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Brain, ArrowRight, AlertCircle, Check } from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types';
import { toast } from '@/store/toast';

type RoleTab = UserRole;

const roleTabs: { value: RoleTab; label: string; icon: string }[] = [
  { value: 'PATIENT', label: 'Patient', icon: '🏥' },
  { value: 'DOCTOR', label: 'Doctor', icon: '👨‍⚕️' },
  { value: 'RADIOLOGIST', label: 'Radiologist', icon: '🔬' },
  { value: 'LAB_TECHNICIAN', label: 'Lab Tech', icon: '🧪' },
];

interface FieldDef {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
}

const roleFields: Record<RoleTab, FieldDef[]> = {
  PATIENT: [
    { name: 'date_of_birth', label: 'Date of Birth', type: 'date' },
    { name: 'gender', label: 'Gender', type: 'select', options: [{ value: 'Male', label: 'Male' }, { value: 'Female', label: 'Female' }, { value: 'Other', label: 'Other / Prefer not to say' }] },
    { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 98765 43210' },
    { name: 'blood_type', label: 'Blood Type', type: 'select', options: ['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => ({ value: b, label: b })) },
    { name: 'emergency_contact_name', label: 'Emergency Contact Name', placeholder: 'Full name' },
    { name: 'emergency_contact_phone', label: 'Emergency Contact Phone', type: 'tel', placeholder: '+91 98765 43210' },
  ],
  DOCTOR: [
    { name: 'specialization', label: 'Specialization', required: true, placeholder: 'Neurology, Psychiatry…' },
    { name: 'registration_number', label: 'Medical License / Reg. Number', required: true, placeholder: 'MCI/XXX/2020' },
    { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 98765 43210' },
  ],
  RADIOLOGIST: [
    { name: 'registration_number', label: 'Radiology License / Reg. Number', required: true, placeholder: 'RAD/XXX/2020' },
    { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 98765 43210' },
  ],
  LAB_TECHNICIAN: [
    { name: 'certification', label: 'Certification / Employee ID', placeholder: 'LAB-2024-XXXX' },
    { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 98765 43210' },
  ],
};

export default function Register() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const [role, setRole] = useState<RoleTab>('PATIENT');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState<Record<string, string>>({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });

  const handleChange = (name: string, value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    const payload = {
      ...form,
      role,
      preferred_language: 'en',
    };

    try {
      await register(payload);
      setSuccess(true);
      toast.success('Account created!', 'You can now sign in with your credentials.');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg || 'Registration failed. Please try again.');
    }
  };

  const currentRoleFields = roleFields[role];

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Brain size={20} className="text-white" />
          </div>
          <span className="text-white font-bold text-lg">NeuroAI</span>
        </div>

        <div className="bg-white/3 border border-white/10 rounded-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-white mb-1">Create your account</h1>
            <p className="text-white/40 text-sm">Select your role to register on the platform</p>
          </div>

          {/* Role tabs */}
          <div className="grid grid-cols-4 gap-2 mb-8 p-1 bg-white/5 rounded-xl">
            {roleTabs.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => { setRole(r.value); setError(''); }}
                className={`flex flex-col items-center gap-1 py-3 px-2 rounded-lg text-xs font-medium transition-all
                  ${role === r.value
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                  }`}
              >
                <span className="text-lg leading-none">{r.icon}</span>
                {r.label}
              </button>
            ))}
          </div>

          {success ? (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="w-16 h-16 rounded-full bg-success/20 border border-success/30 flex items-center justify-center mb-4">
                <Check size={28} className="text-success" />
              </div>
              <h3 className="text-white font-semibold text-lg mb-2">Account Created!</h3>
              <p className="text-white/40 text-sm">Redirecting you to the sign-in page…</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="flex items-start gap-3 p-4 bg-danger/10 border border-danger/20 rounded-xl">
                  <AlertCircle size={16} className="text-danger shrink-0 mt-0.5" />
                  <p className="text-danger text-sm">{error}</p>
                </div>
              )}

              {/* Common fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-white/60 mb-2">Full Name *</label>
                  <input
                    type="text"
                    value={form.full_name}
                    onChange={(e) => handleChange('full_name', e.target.value)}
                    required
                    placeholder="Dr. Jane Smith"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                      placeholder-white/25 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-white/60 mb-2">Email Address *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    required
                    placeholder="you@hospital.com"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                      placeholder-white/25 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/60 mb-2">Password *</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    required
                    minLength={8}
                    placeholder="Min. 8 characters"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                      placeholder-white/25 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/60 mb-2">Confirm Password *</label>
                  <input
                    type="password"
                    value={form.confirm_password}
                    onChange={(e) => handleChange('confirm_password', e.target.value)}
                    required
                    placeholder="Repeat password"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                      placeholder-white/25 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                  />
                </div>
              </div>

              {/* Role-specific fields */}
              {currentRoleFields.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-4">
                    {role.replace('_', ' ')} Details
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {currentRoleFields.map((field) => (
                      <div key={field.name}>
                        <label className="block text-sm font-medium text-white/60 mb-2">
                          {field.label} {field.required && '*'}
                        </label>
                        {field.type === 'select' ? (
                          <select
                            value={form[field.name] || ''}
                            onChange={(e) => handleChange(field.name, e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                              focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                          >
                            <option value="" className="bg-dark-800">Select…</option>
                            {field.options?.map((o) => (
                              <option key={o.value} value={o.value} className="bg-dark-800">{o.label}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.type || 'text'}
                            value={form[field.name] || ''}
                            onChange={(e) => handleChange(field.name, e.target.value)}
                            required={field.required}
                            placeholder={field.placeholder}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                              placeholder-white/25 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-700
                  text-white font-semibold py-3.5 rounded-xl transition-all shadow-primary
                  disabled:opacity-50 disabled:cursor-not-allowed text-sm mt-2"
              >
                {isLoading ? (
                  <span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
                ) : (
                  <>Create {role.replace('_', ' ')} Account <ArrowRight size={16} /></>
                )}
              </button>
            </form>
          )}

          <p className="text-center text-sm text-white/40 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-300 hover:text-primary-200 font-medium transition-colors">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
