'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

// Shows live backend + database status. Demonstrates the loading / error / success
// pattern every data-driven page in the app will follow.
export default function ApiStatus() {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  useEffect(() => {
    let cancelled = false;
    api('/health')
      .then((data) => !cancelled && setState({ loading: false, error: null, data }))
      .catch((err) => !cancelled && setState({ loading: false, error: err.message, data: null }));
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.loading) {
    return <p className="text-sm text-neutral-500">Checking backend status...</p>;
  }
  if (state.error) {
    return (
      <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        Backend unreachable: {state.error}
      </p>
    );
  }

  const { status, database, environment } = state.data;
  const ok = status === 'ok';
  return (
    <p
      className={`rounded-md px-3 py-2 text-sm ${
        ok ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-800'
      }`}
    >
      API: <strong>{status}</strong> &middot; Database: <strong>{database}</strong> &middot; Env: {environment}
    </p>
  );
}
