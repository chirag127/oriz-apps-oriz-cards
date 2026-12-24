import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';
import type { Crumb } from '@/lib/site';

export function Breadcrumbs({ items }: { readonly items: readonly Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        {items.map((item, index) => (
          <li key={item.href} className="inline-flex min-w-0 items-center gap-1.5 break-words">
            {index > 0 && <ChevronRightIcon className="size-3.5 shrink-0" aria-hidden="true" />}
            {index === items.length - 1 ? (
              <span aria-current="page" className="min-w-0 font-medium text-foreground">
                {item.label}
              </span>
            ) : item.href.startsWith('http') ? (
              <a href={item.href} className="min-w-0 hover:text-foreground hover:underline">
                {item.label}
              </a>
            ) : (
              <Link href={item.href} className="min-w-0 hover:text-foreground hover:underline">
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
