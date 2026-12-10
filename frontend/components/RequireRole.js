'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { Alert, Spinner } from '@/components/ui';

// Client-side route guard (UX only). The API enforces the same rules on the server.
// roles omitted = any logged-in user.
export default function RequireRole({ roles, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) return <Spinner label="Checking your session..." />;
  if (roles && !roles.includes(user.role)) {
    return <Alert>You do not have access to this page.</Alert>;
  }
  return children;
}
