import './globals.css';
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
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
          <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
            SkillBridge &copy; {new Date().getFullYear()}
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
