import RequireRole from '@/components/RequireRole';

export default function ProviderLayout({ children }) {
  return <RequireRole roles={['provider']}>{children}</RequireRole>;
}
