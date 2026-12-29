'use client';

import type { SiteFooterProps, SiteNav } from '@chirag127/oriz-layout';
import { OrizPageFrame } from '@chirag127/oriz-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { BASE_PATH } from '@/lib/site';

interface CardsShellProps {
  readonly nav: SiteNav;
  readonly footer: Omit<SiteFooterProps, 'linkComponent'>;
  readonly brandIcon: ReactNode;
  readonly children: ReactNode;
}

/** Maintained frame with Next links and basePath-aware indexed search. */
export function CardsShell({ nav, footer, brandIcon, children }: CardsShellProps) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();

  return (
    <div className="oriz-shell">
      <OrizPageFrame
        sidebar={{
          label: nav.label,
          items: [...(nav.items ?? []), ...(nav.bottomItems ?? [])].map((item) => ({
            label: item.title,
            href: item.href,
          })),
          groups: nav.groups?.map((group) => ({
            label: group.title,
            collapsible: true,
            open: group.defaultOpen,
            items: group.items.map((item) => ({ label: item.title, href: item.href })),
          })),
        }}
        currentPath={pathname}
        linkComponent={Link}
        footer={{
          name: footer.brandName ?? 'Oriz Cards',
          blurb: footer.tagline ?? '',
          columns: footer.columns?.map((column) => ({
            title: column.title,
            items: column.items.map((item) => ({ label: item.title, href: item.href })),
          })),
          bottom: footer.bottom,
        }}
        header={{
          name: 'Oriz Cards',
          homeHref: '/',
          brandIcon,
          search: {
            bundlePath: `${BASE_PATH}/pagefind/`,
            placeholder: 'Search cards and tools…',
            onNavigate: (url) => {
              if (url.startsWith('http://') || url.startsWith('https://')) {
                window.location.assign(url);
              } else {
                const stripped = url.startsWith(BASE_PATH) ? url.slice(BASE_PATH.length) || '/' : url;
                router.push(stripped);
              }
            },
          },
        }}
      >
        {children}
      </OrizPageFrame>
    </div>
  );
}
