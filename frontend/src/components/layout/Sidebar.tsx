import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types';
import {
  Brain, LayoutDashboard, Users, FileText, Calendar,
  Activity, Vault, Bot, MapPin, FlaskConical, BarChart3,
  Upload, ClipboardList, Microscope, ChevronLeft, ChevronRight,
  Stethoscope, ScanLine, Cpu, Shield, Settings, LogOut,
  Image, BrainCircuit
} from 'lucide-react';

interface NavSection {
  label?: string;
  items: NavItem[];
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  badge?: number;
}

const getNavConfig = (role: UserRole): NavSection[] => {
  switch (role) {
    case 'PATIENT':
      return [
        {
          items: [
            { label: 'Dashboard', path: '/patient/dashboard', icon: <LayoutDashboard size={18} /> },
            { label: 'MRI History', path: '/patient/mri', icon: <ScanLine size={18} /> },
            { label: 'AI Predictions', path: '/patient/predictions', icon: <Cpu size={18} /> },
            { label: 'Grad-CAM / XAI', path: '/patient/xai', icon: <BrainCircuit size={18} /> },
            { label: 'Brain Visualization', path: '/patient/brain', icon: <Brain size={18} /> },
          ],
        },
        {
          label: 'Records',
          items: [
            { label: 'Medical Vault', path: '/patient/vault', icon: <Shield size={18} /> },
            { label: 'Reports', path: '/patient/reports', icon: <FileText size={18} /> },
            { label: 'Analytics', path: '/patient/analytics', icon: <BarChart3 size={18} /> },
          ],
        },
        {
          label: 'Care',
          items: [
            { label: 'Appointments', path: '/patient/appointments', icon: <Calendar size={18} /> },
            { label: 'Find Providers', path: '/patient/providers', icon: <MapPin size={18} /> },
            { label: 'AI Assistant', path: '/patient/assistant', icon: <Bot size={18} /> },
          ],
        },
      ];

    case 'DOCTOR':
      return [
        {
          items: [
            { label: 'Dashboard', path: '/doctor/dashboard', icon: <LayoutDashboard size={18} /> },
            { label: 'Patients', path: '/doctor/patients', icon: <Users size={18} /> },
          ],
        },
        {
          label: 'Clinical Tools',
          items: [
            { label: 'MRI Review', path: '/doctor/mri', icon: <ScanLine size={18} /> },
            { label: 'Reports', path: '/doctor/reports', icon: <FileText size={18} /> },
            { label: 'Appointments', path: '/doctor/appointments', icon: <Calendar size={18} /> },
          ],
        },
        {
          label: 'Intelligence',
          items: [
            { label: 'Analytics', path: '/doctor/analytics', icon: <BarChart3 size={18} /> },
            { label: 'AI Assistant', path: '/doctor/assistant', icon: <Bot size={18} /> },
          ],
        },
      ];

    case 'RADIOLOGIST':
      return [
        {
          items: [
            { label: 'Dashboard', path: '/radiologist/dashboard', icon: <LayoutDashboard size={18} /> },
            { label: 'Study Worklist', path: '/radiologist/studies', icon: <ClipboardList size={18} /> },
          ],
        },
        {
          label: 'Analysis',
          items: [
            { label: 'Reports', path: '/radiologist/reports', icon: <FileText size={18} /> },
            { label: 'Analytics', path: '/radiologist/analytics', icon: <BarChart3 size={18} /> },
            { label: 'AI Assistant', path: '/radiologist/assistant', icon: <Bot size={18} /> },
          ],
        },
      ];

    case 'LAB_TECHNICIAN':
      return [
        {
          items: [
            { label: 'Dashboard', path: '/lab/dashboard', icon: <LayoutDashboard size={18} /> },
            { label: 'Scan Orders', path: '/lab/orders', icon: <ClipboardList size={18} /> },
            { label: 'Upload MRI', path: '/lab/upload', icon: <Upload size={18} /> },
            { label: 'Analytics', path: '/lab/analytics', icon: <BarChart3 size={18} /> },
          ],
        },
      ];

    default:
      return [];
  }
};

const roleLabel: Record<UserRole, { label: string; color: string }> = {
  PATIENT: { label: 'Patient', color: 'bg-sky-500/20 text-sky-400' },
  DOCTOR: { label: 'Doctor', color: 'bg-emerald-500/20 text-emerald-400' },
  RADIOLOGIST: { label: 'Radiologist', color: 'bg-violet-500/20 text-violet-400' },
  LAB_TECHNICIAN: { label: 'Lab Tech', color: 'bg-amber-500/20 text-amber-400' },
};

const profilePath: Record<UserRole, string> = {
  PATIENT: '/patient/profile',
  DOCTOR: '/doctor/profile',
  RADIOLOGIST: '/radiologist/profile',
  LAB_TECHNICIAN: '/lab/profile',
};

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { user, logout } = useAuthStore();
  const location = useLocation();

  if (!user) return null;

  const navSections = getNavConfig(user.role);
  const role = roleLabel[user.role];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-sidebar transition-all duration-300 ease-in-out
        ${collapsed ? 'w-[68px]' : 'w-64'}`}
      style={{ borderRight: '1px solid #1E2E52' }}
    >
      {/* ── Logo ────────────────────────────────────── */}
      <div className={`flex items-center h-16 px-4 border-b border-sidebar-border shrink-0 ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
          <Brain size={18} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-white font-bold text-[15px] leading-tight tracking-tight">NeuroAI</div>
            <div className="text-sidebar-text text-[10px] font-medium tracking-wider uppercase">Clinical Platform</div>
          </div>
        )}
      </div>

      {/* ── Nav ─────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-4 sidebar-scroll no-scrollbar">
        {navSections.map((section, si) => (
          <div key={si} className={`${si > 0 ? 'mt-1' : ''}`}>
            {section.label && !collapsed && (
              <div className="px-4 pb-1 pt-3">
                <span className="text-[10px] font-semibold text-sidebar-text uppercase tracking-widest">
                  {section.label}
                </span>
              </div>
            )}
            {si > 0 && collapsed && <div className="mx-3 my-2 border-t border-sidebar-border/40" />}
            <ul className="space-y-0.5 px-2">
              {section.items.map((item) => {
                const isActive = location.pathname === item.path ||
                  (item.path !== '/patient/dashboard' && item.path !== '/doctor/dashboard' &&
                   item.path !== '/radiologist/dashboard' && item.path !== '/lab/dashboard' &&
                   location.pathname.startsWith(item.path));

                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      title={collapsed ? item.label : undefined}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group relative
                        ${isActive
                          ? 'bg-primary/20 text-white'
                          : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white'
                        }
                        ${collapsed ? 'justify-center' : ''}
                      `}
                    >
                      <span className={`shrink-0 transition-colors ${isActive ? 'text-primary-300' : 'text-sidebar-text group-hover:text-white/80'}`}>
                        {item.icon}
                      </span>
                      {!collapsed && (
                        <span className="text-sm font-medium truncate">{item.label}</span>
                      )}
                      {isActive && !collapsed && (
                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-400" />
                      )}
                      {collapsed && (
                        <div className="absolute left-full ml-2 pl-2 pr-3 py-1.5 bg-dark-700 text-white text-sm font-medium rounded-lg
                          opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-xl">
                          {item.label}
                        </div>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* ── Bottom: Profile + Logout ─────────────────── */}
      <div className="shrink-0 border-t border-sidebar-border p-3 space-y-1">
        <NavLink
          to={profilePath[user.role]}
          title={collapsed ? 'Profile & Settings' : undefined}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-sidebar-hover transition-all duration-150 group
            ${collapsed ? 'justify-center' : ''}`}
        >
          <div className="w-8 h-8 rounded-full bg-primary/30 border border-primary/40 flex items-center justify-center shrink-0">
            <span className="text-white text-sm font-semibold">
              {user.full_name.charAt(0).toUpperCase()}
            </span>
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-medium truncate">{user.full_name}</div>
              <div className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold mt-0.5 ${role.color}`}>
                {role.label}
              </div>
            </div>
          )}
        </NavLink>

        <button
          onClick={logout}
          title={collapsed ? 'Sign out' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sidebar-text
            hover:bg-danger/10 hover:text-red-400 transition-all duration-150 group
            ${collapsed ? 'justify-center' : ''}`}
        >
          <LogOut size={16} className="shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Sign Out</span>}
        </button>
      </div>

      {/* ── Collapse Toggle ──────────────────────────── */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-[72px] w-6 h-6 bg-sidebar border border-sidebar-border rounded-full
          flex items-center justify-center text-sidebar-text hover:text-white hover:bg-sidebar-hover
          transition-all duration-150 shadow-md z-10"
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed
          ? <ChevronRight size={12} />
          : <ChevronLeft size={12} />
        }
      </button>
    </aside>
  );
};
