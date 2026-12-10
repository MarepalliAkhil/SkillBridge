'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import Logo from '@/components/Logo';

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
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = user ? LINKS[user.role] : [['/services', 'Browse services']];

  async function handleLogout() {
    await logout();
    setOpen(false);
    router.push('/');
  }

  const isActive = (href) => (href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  const linkClass = (href) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive(href) ? 'bg-neutral-900/10 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-900/10 hover:text-neutral-900'}`;

  return (
    <header className="glass-bar sticky top-0 z-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" aria-label="SkillBridge home">
          <Logo />
        </Link>

        <button
          className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-900/10 md:hidden"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label="Toggle menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'}
        </button>

        <nav
          id="main-nav"
          className={`${open ? 'flex' : 'hidden'} absolute left-0 right-0 top-full z-10 flex-col gap-1 glass-strong p-4 shadow-md md:static md:flex md:flex-row md:items-center md:gap-1 md:border-0 md:!border-0 md:!bg-transparent md:!shadow-none md:!backdrop-blur-none md:p-0`}
        >
          {links.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={isActive(href) ? 'page' : undefined} className={linkClass(href)}>
              {label}
            </Link>
          ))}
          {!loading && !user && (
            <div className="mt-2 flex items-center gap-2 md:mt-0 md:ml-2">
              <Link href="/login" onClick={() => setOpen(false)} className={linkClass('/login')}>
                Log in
              </Link>
              <Link href="/register" onClick={() => setOpen(false)} className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-neutral-700">
                Sign up
              </Link>
            </div>
          )}
          {user && (
            <div className="mt-2 flex items-center gap-3 border-t border-neutral-200 pt-3 md:mt-0 md:ml-2 md:border-l md:border-t-0 md:pl-4 md:pt-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900/10 text-sm font-semibold text-neutral-800" aria-hidden="true">
                {user.name?.charAt(0).toUpperCase()}
              </span>
              <span className="text-sm leading-tight">
                <span className="block font-medium text-neutral-800">{user.name}</span>
                <span className="block text-xs capitalize text-neutral-500">{user.role}</span>
              </span>
              <button onClick={handleLogout} className="ml-auto rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-900/10 hover:text-neutral-900 md:ml-0">
                Log out
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
