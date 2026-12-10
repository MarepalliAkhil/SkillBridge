'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { homeFor, useAuth } from '@/components/AuthProvider';
import PasswordInput from '@/components/PasswordInput';
import { Button, Card, Field, FormError, inputClass } from '@/components/ui';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(form);
      // ?next= is only honoured for same-site paths (prevents open redirects).
      const next = new URLSearchParams(window.location.search).get('next');
      router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : homeFor(user.role));
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-4 text-xl font-bold">Log in</h1>
        <form onSubmit={submit} className="space-y-4">
          <FormError error={error} />
          <Field label="Email" id="email">
            <input id="email" type="email" required autoComplete="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Password" id="password">
            <PasswordInput id="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <Button type="submit" loading={submitting} className="w-full">Log in</Button>
        </form>
        <p className="mt-4 text-center text-sm text-neutral-600">
          New here? <Link href="/register" className="text-neutral-900 hover:underline">Create an account</Link>
        </p>
      </Card>
    </div>
  );
}
