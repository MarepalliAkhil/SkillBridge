import Link from 'next/link';
import { Badge, Stars } from '@/components/ui';
import { formatPrice } from '@/lib/format';

export default function ServiceCard({ service }) {
  return (
    <Link
      href={`/services/${service._id}`}
      className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        {service.category && <Badge tone="indigo">{service.category.name}</Badge>}
        {!service.isActive && <Badge tone="slate">Inactive</Badge>}
      </div>
      <h3 className="font-semibold text-slate-900">{service.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{service.description}</p>
      <div className="mt-auto pt-4">
        <Stars value={service.avgRating} count={service.reviewCount} />
        <div className="mt-1 flex items-center justify-between text-sm">
          <span className="font-semibold text-indigo-700">{formatPrice(service.price, service.priceUnit)}</span>
          <span className="text-slate-500">{service.location}</span>
        </div>
        {service.provider?.name && <p className="mt-1 text-xs text-slate-500">by {service.provider.name}</p>}
      </div>
    </Link>
  );
}
