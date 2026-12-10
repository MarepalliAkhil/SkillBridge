'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import ServiceCard from '@/components/ServiceCard';
import { DataState, EmptyState, inputClass, Button } from '@/components/ui';
import { useFetch } from '@/lib/useFetch';

export default function HomePage() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const categories = useFetch('/categories');
  const latest = useFetch('/services?limit=6&sort=newest');

  function search(e) {
    e.preventDefault();
    router.push(q.trim() ? `/services?q=${encodeURIComponent(q.trim())}` : '/services');
  }

  return (
    <div className="space-y-12">
      <section className="rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 px-6 py-12 text-white sm:px-10">
        <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Find the right professional for your next project</h1>
        <p className="mt-3 max-w-2xl text-indigo-100">
          Web development, design, video, photography, marketing and writing - request a service, track it, and review the result.
        </p>
        <form onSubmit={search} className="mt-6 flex max-w-xl gap-2">
          <input
            aria-label="Search services"
            className={`${inputClass} text-slate-900`}
            placeholder="What do you need? e.g. logo design"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Browse by category</h2>
        <DataState loading={categories.loading} error={categories.error} onRetry={categories.reload}>
          {categories.data?.data.categories.length ? (
            <div className="flex flex-wrap gap-2">
              {categories.data.data.categories.map((c) => (
                <Link key={c._id} href={`/services?category=${c._id}`} className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm hover:border-indigo-400 hover:text-indigo-700">
                  {c.name}
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No categories yet" message="An administrator needs to run the seed script or add categories." />
          )}
        </DataState>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Latest services</h2>
          <Link href="/services" className="text-sm text-indigo-600 hover:underline">View all</Link>
        </div>
        <DataState loading={latest.loading} error={latest.error} onRetry={latest.reload}>
          {latest.data?.data.services.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {latest.data.data.services.map((s) => <ServiceCard key={s._id} service={s} />)}
            </div>
          ) : (
            <EmptyState title="No services listed yet" message="Providers can sign up and publish the first listing." action={<Link href="/register" className="text-indigo-600 hover:underline">Become a provider</Link>} />
          )}
        </DataState>
      </section>
    </div>
  );
}
