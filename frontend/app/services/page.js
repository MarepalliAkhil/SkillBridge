import { Suspense } from 'react';
import ServicesBrowser from '@/components/ServicesBrowser';
import { Spinner } from '@/components/ui';

export const metadata = { title: 'Browse services - SkillBridge' };

export default function ServicesPage() {
  // useSearchParams (inside ServicesBrowser) requires a Suspense boundary.
  return (
    <Suspense fallback={<Spinner />}>
      <ServicesBrowser />
    </Suspense>
  );
}
