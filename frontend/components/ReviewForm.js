'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Button, Card, Field, FormError, inputClass } from '@/components/ui';

export default function ReviewForm({ requestId, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api(`/requests/${requestId}/review`, { method: 'POST', body: { rating, comment } });
      onDone();
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <h2 className="mb-3 font-semibold">Leave a review</h2>
      <form onSubmit={submit} className="space-y-4">
        <FormError error={error} />
        <Field label="Rating" id="rating">
          <select id="rating" className={inputClass} value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} - {'★'.repeat(n)}</option>)}
          </select>
        </Field>
        <Field label="Comment (optional)" id="comment">
          <textarea id="comment" rows={3} maxLength={1000} className={inputClass} value={comment} onChange={(e) => setComment(e.target.value)} />
        </Field>
        <Button type="submit" loading={submitting}>Submit review</Button>
      </form>
    </Card>
  );
}
