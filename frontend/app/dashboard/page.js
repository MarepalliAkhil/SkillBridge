'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RequireRole from '@/components/RequireRole';
import { homeFor, useAuth } from '@/components/AuthProvider';
import { Spinner } from '@/components/ui';

function Redirect() {
  const { user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (user) router.replace(homeFor(user.role));
  }, [user, router]);
  return <Spinner />;
}

export default function DashboardPage() {
  return (
    <RequireRole>
      <Redirect />
    </RequireRole>
  );
}
