import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, ArrowRight, Shield, Activity, FlaskConical, Bot, ChevronDown,
  ScanLine, BrainCircuit, FileText, Users, Cpu, BarChart3, Stethoscope } from 'lucide-react';
import { NeuronCanvas } from '@/components/landing/NeuronCanvas';

const roles = [
  { icon: <Stethoscope size={22} />, title: 'Patient', desc: 'Access your MRI analyses, AI predictions, medical vault, and connect with your care team.', color: 'from-sky-500/20 to-blue-600/20', border: 'border-sky-500/30' },
  { icon: <Users size={22} />, title: 'Doctor', desc: 'Manage patients, review AI-assisted diagnoses, write reports, and track clinical outcomes.', color: 'from-emerald-500/20 to-teal-600/20', border: 'border-emerald-500/30' },
  { icon: <ScanLine size={22} />, title: 'Radiologist', desc: 'Review imaging studies with Grad-CAM explainability, AI overlays, and structured reporting tools.', color: 'from-violet-500/20 to-purple-600/20', border: 'border-violet-500/30' },
  { icon: <FlaskConical size={22} />, title: 'Lab Technician', desc: 'Manage MRI scan orders, upload imaging data, and ensure study quality and completeness.', color: 'from-amber-500/20 to-orange-600/20', border: 'border-amber-500/30' },
];

const features = [
  { icon: <Cpu size={20} />, title: 'EfficientNet-B3 AI', desc: 'State-of-the-art deep learning model trained on MRI datasets to classify dementia stages with clinical-grade accuracy.' },
  { icon: <BrainCircuit size={20} />, title: 'Grad-CAM Explainability', desc: 'Visual heatmaps highlighting the specific brain regions that drove the AI prediction — fully interpretable.' },
  { icon: <Bot size={20} />, title: 'Gemini AI Assistant', desc: 'Conversational medical intelligence powered by Google Gemini for clinical Q&A, interpretation, and guidance.' },
  { icon: <Shield size={20} />, title: 'Medical Vault', desc: 'Secure encrypted document storage for all clinical records, reports, prescriptions, and imaging studies.' },
  { icon: <BarChart3 size={20} />, title: 'Longitudinal Analytics', desc: 'Track disease progression over time with trend charts, risk timelines, and cognitive assessment history.' },
  { icon: <FileText size={20} />, title: 'Clinical Reporting', desc: 'AI-assisted report generation with structured findings, recommendations, and specialist-ready output.' },
];

export default function Landing() {
  const navigate = useNavigate();
  const featuresRef = useRef<HTMLDivElement>(null);

  return (
    <div className="min-h-screen bg-dark-900 text-white overflow-x-hidden">

      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-8 py-4 glass-dark">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <Brain size={20} className="text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight">NeuroAI</span>
          <span className="hidden sm:inline text-xs text-white/30 font-medium border border-white/10 px-2 py-0.5 rounded-full">
            Clinical Intelligence
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/login')} className="text-sm text-white/60 hover:text-white transition-colors font-medium">
            Sign In
          </button>
          <button
            onClick={() => navigate('/register')}
            className="btn bg-primary text-white text-sm px-4 py-2 rounded-lg hover:bg-primary-700 transition-all shadow-primary"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex flex-col items-center justify-center hero-bg pt-16 overflow-hidden">
        {/* Neuron animation canvas */}
        <NeuronCanvas />

        {/* Content over canvas */}
        <div className="relative z-10 text-center px-6 max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2 mb-8 text-sm text-white/60 backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-success pulse-dot" />
            AI Model Loaded · EfficientNet-B3 · 4-Class Dementia Classifier
          </div>

          <h1 className="text-5xl sm:text-7xl font-black tracking-tight leading-[1.05] mb-6">
            <span className="text-white">Clinical AI</span>
            <br />
            <span className="text-gradient">Dementia Intelligence</span>
          </h1>

          <p className="text-lg sm:text-xl text-white/50 max-w-2xl mx-auto leading-relaxed mb-10 font-light">
            Advanced MRI analysis powered by deep learning. Grad-CAM explainability.
            Multi-role clinical workflows for patients, doctors, radiologists, and lab technicians.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
            <button
              onClick={() => navigate('/register')}
              className="flex items-center gap-2 bg-primary hover:bg-primary-700 text-white font-semibold px-8 py-4 rounded-xl transition-all shadow-primary hover:shadow-lg text-base"
            >
              Start Your Clinical Journey
              <ArrowRight size={18} />
            </button>
            <button
              onClick={() => navigate('/login')}
              className="flex items-center gap-2 bg-white/5 border border-white/15 hover:bg-white/10 text-white font-medium px-8 py-4 rounded-xl transition-all text-base"
            >
              Sign In to Platform
            </button>
          </div>

          <div className="flex items-center justify-center gap-8 mt-12 text-sm text-white/30">
            <span>4 Clinical Roles</span>
            <span className="w-px h-4 bg-white/10" />
            <span>AI-Powered Analysis</span>
            <span className="w-px h-4 bg-white/10" />
            <span>Grad-CAM Explainability</span>
            <span className="w-px h-4 bg-white/10" />
            <span>Secure Medical Vault</span>
          </div>
        </div>

        {/* Scroll indicator */}
        <button
          onClick={() => featuresRef.current?.scrollIntoView({ behavior: 'smooth' })}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-white/30 hover:text-white/60 transition-colors"
        >
          <span className="text-xs font-medium tracking-wider uppercase">Explore</span>
          <ChevronDown size={16} className="animate-bounce" />
        </button>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────── */}
      <section ref={featuresRef} className="py-24 px-6 bg-dark-800">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Every tool clinicians need
            </h2>
            <p className="text-white/40 text-lg max-w-xl mx-auto">
              Built for the complete dementia clinical workflow — from imaging to reporting to longitudinal care.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="p-6 rounded-2xl border border-white/8 bg-white/3 hover:bg-white/6 hover:border-white/15 transition-all duration-300 group feature-card-glow"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center mb-4 text-primary-300 group-hover:bg-primary/30 transition-colors">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Roles ────────────────────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-dark-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Designed for every role</h2>
            <p className="text-white/40 text-lg max-w-xl mx-auto">
              Role-specific dashboards and workflows, each tailored to the clinical responsibilities and data access of each team member.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {roles.map((r, i) => (
              <div
                key={i}
                onClick={() => navigate('/register')}
                className={`p-6 rounded-2xl border ${r.border} bg-gradient-to-br ${r.color} cursor-pointer hover:scale-[1.02] transition-all duration-200 group`}
              >
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mb-4 text-white">
                  {r.icon}
                </div>
                <h3 className="font-semibold text-white mb-2">{r.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{r.desc}</p>
                <div className="flex items-center gap-1 text-xs text-white/40 mt-4 group-hover:text-white/60 transition-colors">
                  Register as {r.title} <ArrowRight size={12} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-gradient-to-br from-primary-900/40 to-dark-800">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Ready to transform your clinical workflow?
          </h2>
          <p className="text-white/40 mb-8 text-lg">
            Join the platform built for AI-powered dementia clinical intelligence.
          </p>
          <button
            onClick={() => navigate('/register')}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-700 text-white font-semibold px-10 py-4 rounded-xl transition-all shadow-primary text-base"
          >
            Create Your Account <ArrowRight size={18} />
          </button>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="py-8 px-6 border-t border-white/8 text-center text-white/25 text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Brain size={16} />
          <span className="font-medium">NeuroAI Clinical Intelligence Platform</span>
        </div>
        <p>AI predictions are for clinical support only and do not constitute a medical diagnosis. Always consult a qualified clinician.</p>
      </footer>
    </div>
  );
}
