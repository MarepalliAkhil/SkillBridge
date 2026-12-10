'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { Button, Field, FormError, inputClass } from '@/components/ui';

export default function RequestForm({ serviceId }) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api('/requests', { method: 'POST', body: { service: serviceId, message, preferredDate } });
      router.push(`/requests/${res.data.request._id}`);
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <FormError error={error} />
      <Field label="Describe what you need" id="message" hint="At least 10 characters.">
        <textarea id="message" required minLength={10} maxLength={1000} rows={4} className={inputClass} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <Field label="Preferred date (optional)" id="preferredDate">
        <input id="preferredDate" type="date" min={today} className={inputClass} value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
      </Field>
      <Button type="submit" loading={submitting}>Send request</Button>
    </form>
  );
}
