'use client';

import type { ReactNode } from 'react';
import { Navigate } from '@/lib/client/navigation';
import { useApp } from '@/lib/client/store';

export function RequireAuth({ children }: { children: ReactNode }) {
  const app = useApp();
  if (!app.hydrated) return null;
  return app.user ? <>{children}</> : <Navigate to="/" replace />;
}
