import RequestList from '@/components/RequestList';
import { PageHeader } from '@/components/ui';

export default function ProviderRequestsPage() {
  return (
    <>
      <PageHeader title="Incoming requests" subtitle="Accept, reject and complete requests for your services." />
      <RequestList endpoint="/requests/incoming" counterpart="Customer" emptyMessage="Requests appear here when customers contact you." />
    </>
  );
}
