'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import RequireRole from '@/components/RequireRole';
import ReviewForm from '@/components/ReviewForm';
import { useAuth } from '@/components/AuthProvider';
import { Alert, Button, Card, DataState, Field, FormError, StatusBadge, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { ACTION_LABELS, formatDate, formatPrice } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';

function RequestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(`/requests/${id}`);
  const [note, setNote] = useState('');
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(null);

  const request = data?.data.request;
  const actions = data?.data.allowedActions || [];

  async function changeStatus(status) {
    setActionError(null);
    setBusy(status);
    try {
      await api(`/requests/${id}/status`, { method: 'PATCH', body: { status, note: note || undefined } });
      setNote('');
      reload();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(null);
    }
  }

  const isCustomer = request && user && String(request.customer?._id) === String(user._id);

  return (
    <DataState loading={loading} error={error} onRetry={reload}>
      {request && (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">{request.serviceSnapshot.title}</h1>
                <StatusBadge status={request.status} />
              </div>
              <p className="mt-1 text-sm text-neutral-500">
                {formatPrice(request.serviceSnapshot.price, request.serviceSnapshot.priceUnit)} &middot; requested {formatDate(request.createdAt, true)}
                {request.preferredDate && <> &middot; preferred date {formatDate(request.preferredDate)}</>}
              </p>
              {request.service?._id && request.service.isActive && (
                <Link href={`/services/${request.service._id}`} className="text-sm text-neutral-900 hover:underline">View service</Link>
              )}
            </div>

            <Card>
              <h2 className="mb-1 font-semibold">Message</h2>
              <p className="whitespace-pre-line text-sm text-neutral-700">{request.message}</p>
            </Card>

            {actions.length > 0 && (
              <Card>
                <h2 className="mb-3 font-semibold">Actions</h2>
                <FormError error={actionError} />
                <div className="mt-3 space-y-3">
                  <Field label="Note (optional)" id="note">
                    <input id="note" maxLength={300} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    {actions.map((a) => (
                      <Button key={a} variant={a === 'rejected' || a === 'cancelled' ? 'danger' : 'primary'} loading={busy === a} disabled={busy !== null} onClick={() => changeStatus(a)}>
                        {ACTION_LABELS[a]}
                      </Button>
                    ))}
                  </div>
                </div>
              </Card>
            )}

            {isCustomer && request.status === 'completed' && !request.reviewed && <ReviewForm requestId={id} onDone={reload} />}
            {isCustomer && request.reviewed && <Alert type="success">Thanks - you have reviewed this request.</Alert>}
          </div>

          <aside className="space-y-5 self-start">
            <Card>
              <h2 className="mb-2 font-semibold">People</h2>
              <p className="text-sm"><span className="text-neutral-500">Customer:</span> {request.customer?.name} {request.customer?.email && <span className="text-neutral-500">({request.customer.email})</span>}</p>
              <p className="mt-1 text-sm"><span className="text-neutral-500">Provider:</span> {request.provider?.name}</p>
              {request.provider?.providerProfile?.phone && <p className="mt-1 text-sm"><span className="text-neutral-500">Phone:</span> {request.provider.providerProfile.phone}</p>}
            </Card>
            <Card>
              <h2 className="mb-3 font-semibold">Status history</h2>
              <ol className="space-y-3 border-l-2 border-neutral-200 pl-4">
                {request.statusHistory.map((h, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-neutral-700" />
                    <StatusBadge status={h.status} />
                    <p className="mt-0.5 text-xs text-neutral-500">{formatDate(h.changedAt, true)}</p>
                    {h.note && <p className="text-sm text-neutral-700">&ldquo;{h.note}&rdquo;</p>}
                  </li>
                ))}
              </ol>
            </Card>
          </aside>
        </div>
      )}
    </DataState>
  );
}

export default function RequestPage() {
  return (
    <RequireRole>
      <RequestDetail />
    </RequireRole>
  );
}
