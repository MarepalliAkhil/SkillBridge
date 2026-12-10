'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';

const LINKS = {
  customer: [
    ['/services', 'Browse services'],
    ['/customer/requests', 'My requests'],
    ['/profile', 'Profile'],
  ],
  provider: [
    ['/provider/services', 'My services'],
    ['/provider/requests', 'Incoming requests'],
    ['/profile', 'Profile'],
  ],
  admin: [
    ['/admin', 'Dashboard'],
    ['/admin/users', 'Users'],
    ['/admin/categories', 'Categories'],
    ['/admin/services', 'Services'],
    ['/admin/reviews', 'Reviews'],
  ],
};

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const links = user ? LINKS[user.role] : [['/services', 'Browse services']];

  async function handleLogout() {
    await logout();
    setOpen(false);
    router.push('/');
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-xl font-bold text-indigo-600">
          SkillBridge
        </Link>

        <button
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm md:hidden"
          aria-expanded={open}
          aria-label="Toggle menu"
          onClick={() => setOpen((o) => !o)}
        >
          Menu
        </button>

        <nav className={`${open ? 'flex' : 'hidden'} absolute left-0 right-0 top-14 z-10 flex-col gap-1 border-b border-slate-200 bg-white p-4 md:static md:flex md:flex-row md:items-center md:gap-5 md:border-0 md:p-0`}>
          {links.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="text-sm text-slate-700 hover:text-indigo-600">
              {label}
            </Link>
          ))}
          {!loading && !user && (
            <>
              <Link href="/login" onClick={() => setOpen(false)} className="text-sm text-slate-700 hover:text-indigo-600">
                Log in
              </Link>
              <Link href="/register" onClick={() => setOpen(false)} className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700">
                Sign up
              </Link>
            </>
          )}
          {user && (
            <div className="flex items-center gap-3 md:ml-2 md:border-l md:border-slate-200 md:pl-4">
              <span className="text-sm text-slate-500">
                {user.name} <span className="text-xs">({user.role})</span>
              </span>
              <button onClick={handleLogout} className="text-sm text-slate-700 hover:text-red-600">
                Log out
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
