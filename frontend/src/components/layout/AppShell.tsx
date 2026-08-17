import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ToastContainer } from '@/components/ui/Toast';

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
}

export const AppShell: React.FC<AppShellProps> = ({ children, title }) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-bg-base">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <TopBar sidebarCollapsed={collapsed} title={title} />
      <main
        className={`pt-16 min-h-screen transition-all duration-300 ${collapsed ? 'pl-[68px]' : 'pl-64'}`}
      >
        <div className="p-6">{children}</div>
      </main>
      <ToastContainer />
    </div>
  );
};
