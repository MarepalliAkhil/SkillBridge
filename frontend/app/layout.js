import './globals.css';
import Link from 'next/link';
import { AuthProvider } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';

export const metadata = {
  title: 'SkillBridge - Skill & Service Marketplace',
  description: 'Connect with professionals for web development, design, video, photography, marketing and writing.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <AuthProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">{children}</main>
          <footer className="glass-bar !border-b-0 border-t border-white/70">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-neutral-500 sm:flex-row">
              <p>
                <span className="font-semibold text-neutral-700">SkillBridge</span> &copy; {new Date().getFullYear()} - connecting skills with people who need them.
              </p>
              <nav className="flex gap-4" aria-label="Footer">
                <Link href="/services" className="hover:text-neutral-900">Browse services</Link>
                <Link href="/register" className="hover:text-neutral-900">Become a provider</Link>
                <Link href="/status" className="hover:text-neutral-900">System status</Link>
              </nav>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
