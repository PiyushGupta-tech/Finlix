'use client';

import { useAuthInitialization } from '@/lib/useAuthInitialization';

interface AuthInitializerProps {
  children: React.ReactNode;
}

export function AuthInitializer({ children }: AuthInitializerProps) {
  useAuthInitialization();
  
  return <>{children}</>;
}

