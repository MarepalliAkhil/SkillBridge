'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { homeFor, useAuth } from '@/components/AuthProvider';
import PasswordInput from '@/components/PasswordInput';
import { Button, Card, Field, FormError, inputClass } from '@/components/ui';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await register(form);
      router.push(homeFor(user.role));
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-4 text-xl font-bold">Create your account</h1>
        <form onSubmit={submit} className="space-y-4">
          <FormError error={error} />
          <Field label="I want to" id="role">
            <select id="role" className={inputClass} value={form.role} onChange={set('role')}>
              <option value="customer">Hire professionals (customer)</option>
              <option value="provider">Offer my services (provider)</option>
            </select>
          </Field>
          <Field label="Full name" id="name">
            <input id="name" required minLength={2} autoComplete="name" className={inputClass} value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Email" id="email">
            <input id="email" type="email" required autoComplete="email" className={inputClass} value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Password" id="password" hint="At least 8 characters, with a letter and a number.">
            <PasswordInput id="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
          </Field>
          <Button type="submit" loading={submitting} className="w-full">Sign up</Button>
        </form>
        <p className="mt-4 text-center text-sm text-neutral-600">
          Already have an account? <Link href="/login" className="text-neutral-900 hover:underline">Log in</Link>
        </p>
      </Card>
    </div>
  );
}
