'use client';

import type { ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { Navigate } from '@/lib/client/navigation';
import { useApp } from '@/lib/client/store';

export default function StudentLayout({ children }: { children: ReactNode }) {
  const app = useApp();
  if (!app.hydrated) return null;
  if (!app.user) return <Navigate to="/" replace />;
  if (app.user.role !== 'student') return <Navigate to="/teacher" replace />;
  return <AppShell role="student">{children}</AppShell>;
}
