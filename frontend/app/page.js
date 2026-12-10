'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import ServiceCard from '@/components/ServiceCard';
import { Button, DataState, EmptyState, inputClass, SkeletonGrid } from '@/components/ui';
import { useAuth } from '@/components/AuthProvider';
import { useFetch } from '@/lib/useFetch';

const CATEGORY_ICONS = [
  [/web|develop|code|software|app/i, '💻'],
  [/design|graphic|logo|ui|brand/i, '🎨'],
  [/video|film|edit|animation/i, '🎬'],
  [/photo/i, '📷'],
  [/market|seo|social|ads/i, '📣'],
  [/writ|content|copy|blog/i, '✍️'],
  [/music|audio|sound/i, '🎵'],
  [/tutor|teach|train|lesson/i, '🎓'],
];
const iconFor = (name) => CATEGORY_ICONS.find(([re]) => re.test(name))?.[1] || '🛠️';

const STEPS = [
  { n: '1', title: 'Find a professional', text: 'Search by skill, category, location and budget, then compare ratings and reviews.' },
  { n: '2', title: 'Send a request', text: 'Describe what you need. The provider can accept or decline, and you can follow progress.' },
  { n: '3', title: 'Review the result', text: 'When the work is complete, leave a rating so the next customer can choose with confidence.' },
];

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const categories = useFetch('/categories');
  const latest = useFetch('/services?limit=6&sort=newest');

  function search(e) {
    e.preventDefault();
    router.push(q.trim() ? `/services?q=${encodeURIComponent(q.trim())}` : '/services');
  }

  return (
    <div className="space-y-16">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-neutral-900/80 px-6 py-14 text-white shadow-2xl backdrop-blur-xl sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-orange-300/10 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-medium tracking-wide text-neutral-100">
            Skill &amp; service marketplace
          </p>
          <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">Find the right professional for your next project</h1>
          <p className="mt-4 max-w-2xl text-base text-neutral-200 sm:text-lg">
            Web development, design, video, photography, marketing and writing - request a service, track it, and review the result.
          </p>
          <form onSubmit={search} className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row">
            <input
              aria-label="Search services"
              className={`${inputClass} !py-3 text-neutral-900`}
              placeholder="What do you need? e.g. logo design"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <Button type="submit" variant="secondary" className="!py-3 sm:px-6">Search</Button>
          </form>
          {!user && (
            <p className="mt-5 text-sm text-neutral-200">
              Offer a skill?{' '}
              <Link href="/register" className="font-semibold text-white underline underline-offset-2 hover:text-white">
                Sign up as a provider
              </Link>
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-5 text-xl font-semibold tracking-tight">Browse by category</h2>
        <DataState
          loading={categories.loading}
          error={categories.error}
          onRetry={categories.reload}
          skeleton={<SkeletonGrid count={6} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" />}
        >
          {categories.data?.data.categories.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {categories.data.data.categories.map((c) => (
                <Link
                  key={c._id}
                  href={`/services?category=${c._id}`}
                  className="group flex flex-col items-center gap-2 glass rounded-xl px-3 py-5 text-center transition duration-200 hover:-tranneutral-y-0.5 hover:bg-white/75 hover:shadow-xl"
                >
                  <span className="text-3xl" aria-hidden="true">{iconFor(c.name)}</span>
                  <span className="text-sm font-medium text-neutral-700 group-hover:text-neutral-900">{c.name}</span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No categories yet" message="An administrator needs to run the seed script or add categories." />
          )}
        </DataState>
      </section>

      <section>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Latest services</h2>
          <Link href="/services" className="text-sm font-medium text-neutral-900 hover:underline">View all &rarr;</Link>
        </div>
        <DataState loading={latest.loading} error={latest.error} onRetry={latest.reload} skeleton={<SkeletonGrid count={6} />}>
          {latest.data?.data.services.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {latest.data.data.services.map((s) => <ServiceCard key={s._id} service={s} />)}
            </div>
          ) : (
            <EmptyState title="No services listed yet" message="Providers can sign up and publish the first listing." action={<Link href="/register" className="text-neutral-900 hover:underline">Become a provider</Link>} />
          )}
        </DataState>
      </section>

      <section>
        <h2 className="mb-5 text-xl font-semibold tracking-tight">How it works</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="glass rounded-xl p-6">
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900/10 text-sm font-bold text-neutral-800" aria-hidden="true">{s.n}</span>
              <h3 className="font-semibold text-neutral-900">{s.title}</h3>
              <p className="mt-1 text-sm text-neutral-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {!user && (
        <section className="glass rounded-2xl px-6 py-10 text-center">
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900">Ready to get started?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-600">
            Create a free account to hire professionals, or list your own services and start receiving requests.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-neutral-700">Create an account</Link>
            <Link href="/services" className="rounded-lg border border-neutral-300/80 bg-white/60 px-5 py-2.5 text-sm font-medium text-neutral-800 backdrop-blur transition hover:bg-neutral-900/10">Browse services</Link>
          </div>
        </section>
      )}
    </div>
  );
}
