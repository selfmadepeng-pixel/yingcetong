'use client';

import type { ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { Navigate } from '@/lib/client/navigation';
import { useApp } from '@/lib/client/store';

export default function TeacherLayout({ children }: { children: ReactNode }) {
  const app = useApp();
  if (!app.hydrated) return null;
  if (!app.user) return <Navigate to="/" replace />;
  if (app.user.role !== 'teacher') return <Navigate to="/student" replace />;
  return <AppShell role="teacher">{children}</AppShell>;
}
