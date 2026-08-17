import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg-base flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center mb-6 text-primary">
        <Brain size={32} />
      </div>
      <h1 className="text-4xl font-extrabold text-text-primary mb-2">404</h1>
      <h2 className="text-xl font-semibold text-text-secondary mb-3">Page Not Found</h2>
      <p className="text-sm text-text-muted max-w-md mb-8">
        The clinical page or record you requested does not exist or has been moved.
      </p>
      <button onClick={() => navigate(-1)} className="btn-primary">
        <ArrowLeft size={16} /> Go Back
      </button>
    </div>
  );
}
