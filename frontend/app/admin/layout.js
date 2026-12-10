import RequireRole from '@/components/RequireRole';

export default function AdminLayout({ children }) {
  return <RequireRole roles={['admin']}>{children}</RequireRole>;
}
