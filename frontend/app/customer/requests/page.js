import Link from 'next/link';
import RequestList from '@/components/RequestList';
import { PageHeader } from '@/components/ui';

export default function CustomerRequestsPage() {
  return (
    <>
      <PageHeader
        title="My requests"
        subtitle="Track the services you have requested."
        action={<Link href="/services" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700">Browse services</Link>}
      />
      <RequestList endpoint="/requests/mine" counterpart="Provider" emptyMessage="Browse services and send your first request." />
    </>
  );
}
