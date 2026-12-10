import Link from 'next/link';
import { Badge, Stars } from '@/components/ui';
import { formatPrice } from '@/lib/format';

export default function ServiceCard({ service }) {
  const providerName = service.provider?.name;
  return (
    <Link
      href={`/services/${service._id}`}
      className="group flex flex-col glass rounded-xl p-5 transition duration-200 hover:-tranneutral-y-0.5 hover:bg-white/75 hover:shadow-xl"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        {service.category ? <Badge tone="dark">{service.category.name}</Badge> : <span />}
        {!service.isActive && <Badge tone="slate">Inactive</Badge>}
      </div>
      <h3 className="font-semibold text-neutral-900 transition group-hover:text-neutral-900">{service.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{service.description}</p>
      <div className="mt-auto pt-4">
        <Stars value={service.avgRating} count={service.reviewCount} />
        <div className="mt-2 flex items-center justify-between border-t border-neutral-100 pt-3 text-sm">
          <span className="text-base font-semibold text-neutral-800">{formatPrice(service.price, service.priceUnit)}</span>
          <span className="text-neutral-500">{service.location}</span>
        </div>
        {providerName && (
          <p className="mt-2 flex items-center gap-2 text-xs text-neutral-500">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-neutral-100 text-[10px] font-semibold text-neutral-600" aria-hidden="true">
              {providerName.charAt(0).toUpperCase()}
            </span>
            by {providerName}
          </p>
        )}
      </div>
    </Link>
  );
}
