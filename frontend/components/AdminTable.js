// Simple responsive table wrapper for admin lists.
export default function AdminTable({ columns, children }) {
  return (
    <div className="glass overflow-x-auto rounded-xl">
      <table className="min-w-full divide-y divide-neutral-200 text-sm">
        <thead className="bg-neutral-900/5 text-left text-xs uppercase tracking-wide text-neutral-500">
          <tr>{columns.map((c) => <th key={c} className="px-4 py-3 font-medium">{c}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">{children}</tbody>
      </table>
    </div>
  );
}
