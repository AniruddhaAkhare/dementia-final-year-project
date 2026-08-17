import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Brain, Mail, Lock, ArrowRight, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types';

const roleOptions: { value: UserRole; label: string; desc: string }[] = [
  { value: 'PATIENT', label: 'Patient', desc: 'Access your clinical records and AI analyses' },
  { value: 'DOCTOR', label: 'Doctor', desc: 'Manage patients and clinical workflows' },
  { value: 'RADIOLOGIST', label: 'Radiologist', desc: 'Review imaging studies and generate reports' },
  { value: 'LAB_TECHNICIAN', label: 'Lab Technician', desc: 'Manage scan orders and uploads' },
];

const rolePaths: Record<UserRole, string> = {
  PATIENT: '/patient/dashboard',
  DOCTOR: '/doctor/dashboard',
  RADIOLOGIST: '/radiologist/dashboard',
  LAB_TECHNICIAN: '/lab/dashboard',
};

export default function Login() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const role = await login(email, password);
      navigate(rolePaths[role as UserRole] || '/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg || 'Invalid email or password. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-between w-[480px] bg-gradient-to-br from-dark-800 to-dark-900 border-r border-white/8 p-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Brain size={22} className="text-white" />
          </div>
          <span className="text-white font-bold text-lg">NeuroAI</span>
        </div>

        <div>
          <h2 className="text-3xl font-bold text-white mb-4 leading-tight">
            Clinical-grade AI<br />dementia intelligence
          </h2>
          <p className="text-white/40 text-base leading-relaxed mb-8">
            Powered by EfficientNet-B3 deep learning, Grad-CAM explainability, and Gemini AI — purpose-built for neurological clinical workflows.
          </p>

          <div className="space-y-3">
            {roleOptions.map((r) => (
              <div key={r.value} className="flex items-center gap-3 p-3 rounded-xl bg-white/4 border border-white/8">
                <div className="w-2 h-2 rounded-full bg-primary-400 shrink-0" />
                <div>
                  <div className="text-white text-sm font-medium">{r.label}</div>
                  <div className="text-white/40 text-xs">{r.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-white/20 text-xs">
          AI predictions are for clinical decision support only and do not replace qualified medical diagnosis.
        </p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <Brain size={18} className="text-white" />
            </div>
            <span className="text-white font-bold">NeuroAI</span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white mb-1">Welcome back</h1>
            <p className="text-white/40 text-sm">Sign in to your clinical account</p>
          </div>

          {error && (
            <div className="flex items-start gap-3 p-4 bg-danger/10 border border-danger/20 rounded-xl mb-6">
              <AlertCircle size={16} className="text-danger shrink-0 mt-0.5" />
              <p className="text-danger text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-2">Email address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@hospital.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 pl-11 text-white
                    placeholder-white/25 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary
                    transition-all text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-white/60 mb-2">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 pl-11 pr-12 text-white
                    placeholder-white/25 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary
                    transition-all text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-700
                text-white font-semibold py-3.5 rounded-xl transition-all shadow-primary
                disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {isLoading ? (
                <span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
              ) : (
                <>Sign In <ArrowRight size={16} /></>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-white/40 mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-300 hover:text-primary-200 font-medium transition-colors">
              Create account
            </Link>
          </p>

          <p className="text-center text-xs text-white/20 mt-8 leading-relaxed">
            By signing in you agree that AI outputs are for clinical decision support only
            and do not constitute a medical diagnosis.
          </p>
        </div>
      </div>
    </div>
  );
}
