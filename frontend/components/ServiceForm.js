'use client';

import { useState } from 'react';
import { Button, Field, FormError, inputClass } from '@/components/ui';
import { PRICE_UNITS } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';

const EMPTY = { category: '', title: '', description: '', price: '', priceUnit: 'fixed', location: '', imageUrl: '' };

// Used for both "new service" and "edit service". onSubmit receives the API-ready body.
export default function ServiceForm({ initial, submitLabel, onSubmit }) {
  const categories = useFetch('/categories');
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ ...form, price: Number(form.price) });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-4">
      <FormError error={error} />
      <Field label="Category" id="category">
        <select id="category" required className={inputClass} value={form.category} onChange={set('category')}>
          <option value="" disabled>Select a category</option>
          {categories.data?.data.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Title" id="title">
        <input id="title" required minLength={3} maxLength={100} className={inputClass} value={form.title} onChange={set('title')} />
      </Field>
      <Field label="Description" id="description" hint="At least 10 characters. Explain what the customer gets.">
        <textarea id="description" required minLength={10} maxLength={2000} rows={5} className={inputClass} value={form.description} onChange={set('description')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price" id="price">
          <input id="price" type="number" required min="0" step="any" className={inputClass} value={form.price} onChange={set('price')} />
        </Field>
        <Field label="Pricing type" id="priceUnit">
          <select id="priceUnit" className={inputClass} value={form.priceUnit} onChange={set('priceUnit')}>
            {PRICE_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Location" id="location" hint='e.g. "Remote" or a city'>
        <input id="location" required minLength={2} maxLength={100} className={inputClass} value={form.location} onChange={set('location')} />
      </Field>
      <Field label="Image URL (optional)" id="imageUrl" hint="A link starting with http:// or https://">
        <input id="imageUrl" type="url" maxLength={500} className={inputClass} value={form.imageUrl} onChange={set('imageUrl')} />
      </Field>
      <Button type="submit" loading={submitting}>{submitLabel}</Button>
    </form>
  );
}
