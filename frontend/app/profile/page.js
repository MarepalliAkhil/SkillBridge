'use client';

import { useState } from 'react';
import RequireRole from '@/components/RequireRole';
import { useAuth } from '@/components/AuthProvider';
import { Alert, Button, Card, Field, FormError, PageHeader, inputClass } from '@/components/ui';
import { api } from '@/lib/api';

function ProfileForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    bio: user.providerProfile?.bio || '',
    location: user.providerProfile?.location || '',
    phone: user.providerProfile?.phone || '',
  });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setSaved(false); };

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const body = { name: form.name };
      if (user.role === 'provider') body.providerProfile = { bio: form.bio, location: form.location, phone: form.phone };
      const res = await api('/auth/me', { method: 'PATCH', body });
      setUser(res.data.user);
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-lg">
      <PageHeader title="Your profile" subtitle={`${user.email} - ${user.role}`} />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <FormError error={error} />
          {saved && <Alert type="success">Profile saved.</Alert>}
          <Field label="Name" id="name">
            <input id="name" required minLength={2} maxLength={60} className={inputClass} value={form.name} onChange={set('name')} />
          </Field>
          {user.role === 'provider' && (
            <>
              <Field label="Bio" id="bio" hint="Shown on your service pages.">
                <textarea id="bio" rows={3} maxLength={500} className={inputClass} value={form.bio} onChange={set('bio')} />
              </Field>
              <Field label="Location" id="location">
                <input id="location" maxLength={100} className={inputClass} value={form.location} onChange={set('location')} />
              </Field>
              <Field label="Phone" id="phone" hint="Visible to customers you work with.">
                <input id="phone" maxLength={20} className={inputClass} value={form.phone} onChange={set('phone')} />
              </Field>
            </>
          )}
          <Button type="submit" loading={submitting}>Save profile</Button>
        </form>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireRole>
      <ProfileForm />
    </RequireRole>
  );
}
