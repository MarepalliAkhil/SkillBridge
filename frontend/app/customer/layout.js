import RequireRole from '@/components/RequireRole';

export default function CustomerLayout({ children }) {
  return <RequireRole roles={['customer']}>{children}</RequireRole>;
}
