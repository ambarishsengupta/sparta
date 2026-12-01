'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { isNoLoginDemo } from '../lib/demo-mode';
import { SignOutForm } from './account/SignOutForm';
import { useThresholdsVersion } from './vendor/actions/hooks';

const LINKS = [['/', 'Wardrobe'], ['/outfits', 'Outfits'], ['/catalogue', 'Catalogue'], ['/wishlist', 'Wishlist'], ['/purchases', 'Purchases']] as const;
const ACCOUNT_LINKS = [['/settings', 'Settings']] as const;
/** WO-0103: the vendor portal has its own links (a vendor has no wardrobe); the agreement page, which is all a vendor can open before accepting, has none. */
const VENDOR_LINKS = [['/vendor', 'Dashboard'], ['/vendor/gaps', 'Gaps'], ['/vendor/reports', 'Reports'], ['/vendor/account', 'Account']] as const;
/** Vendor plan, section 5: the no-login demo has the retail screens as well, grouped: Dashboard, Inventory and Insights (dropdowns), then Alerts (with the open alert count) and Account on the right. On a phone everything collapses into a "Menu" disclosure with the groups stacked. */
const INVENTORY_LINKS = [['/vendor/products', 'Products'], ['/vendor/stores', 'Stores'], ['/vendor/restock', 'Restock'], ['/vendor/orders', 'Orders'], ['/vendor/transfers', 'Transfers']] as const;
const INSIGHTS_LINKS = [['/vendor/locations', 'Locations'], ['/vendor/planning', 'Planning'], ['/vendor/gaps', 'Gaps'], ['/vendor/reports', 'Reports']] as const;
type GroupKey = 'inventory' | 'insights';
const GROUPS: readonly { key: GroupKey; label: string; links: readonly (readonly [string, string])[] }[] = [{ key: 'inventory', label: 'Inventory', links: INVENTORY_LINKS }, { key: 'insights', label: 'Insights', links: INSIGHTS_LINKS }];

/** WO-0173: the admin pages. Only the admin state can be on one (the proxy sends everyone else away from /admin/*), so these links show on those two pages only (the exact paths: an unrouted /admin/x shows the ordinary links), in place of the wardrobe links the admin cannot open. */
const ADMIN_LINKS = [['/admin/catalog', 'Catalogue'], ['/admin/pilot', 'End of pilot']] as const;

/** The no-login demo only: the "View as" switch and the admin links of the demo (the admin pages are not behind a sign-in there, so any path under /admin shows them). */
const VIEW_AS = [['SHOPPER', '/'], ['VENDOR', '/vendor'], ['ADMIN', '/admin/catalog']] as const;
const DEMO_ADMIN_LINKS = [['/admin/catalog', 'Catalogue review'], ['/admin/pilot', 'Pilot']] as const;

/** `signedIn` is set by the page shell when the app runs against Supabase; Sign out is a plain form post, so it works without scripts. */
export function Nav({ signedIn = false }: { signedIn?: boolean }) {
  const path = usePathname();
  const vendor = path === '/vendor' || path?.startsWith('/vendor/');
  const demo = isNoLoginDemo();
  const demoAdmin = demo && (path === '/admin' || path?.startsWith('/admin/') === true);
  const admin = demoAdmin || ADMIN_LINKS.some(([href]) => href === path);
  const links = demoAdmin ? DEMO_ADMIN_LINKS : admin ? ADMIN_LINKS : demo && vendor ? [] : vendor ? (path === '/vendor/agreement' ? [] : VENDOR_LINKS) : [...LINKS, ...(signedIn ? ACCOUNT_LINKS : [])];
  const view = demoAdmin ? 'ADMIN' : vendor ? 'VENDOR' : 'SHOPPER';
  const demoVendor = demo && vendor && !demoAdmin && !admin;
  const [ui, setUi] = useState<{ path: string | null; menu: boolean; group: GroupKey | null }>({ path: null, menu: false, group: null });   // belongs to the path it was set on: a route change closes the menu and the dropdowns without an effect
  const menuOpen = ui.path === path && ui.menu;
  const openGroup = ui.path === path ? ui.group : null;
  const setMenuOpen = (menu: boolean) => setUi({ path, menu, group: null });
  const setOpenGroup = (group: GroupKey | null) => setUi({ path, menu: menuOpen, group });
  const [alerts, setAlerts] = useState(0);
  const groupButtons = useRef<Partial<Record<GroupKey, HTMLButtonElement | null>>>({});
  const thresholds = useThresholdsVersion();   // the alert count follows the thresholds set on the alerts page
    useEffect(() => {
    if (openGroup === null) return;
    const key = openGroup;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setUi((u) => ({ ...u, group: null })); groupButtons.current[key]?.focus(); } };
    const onDown = (e: MouseEvent) => { if (!(e.target instanceof Element) || !e.target.closest('.nav-group')) setUi((u) => ({ ...u, group: null })); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [openGroup]);
  useEffect(() => {
    if (!demoVendor) return;
    let live = true;
    import('./vendor/actions/alerts').then((m) => { if (live) setAlerts(m.alertCount()); }, () => { if (live) setAlerts(0); });   // loaded here, so the retail data is not part of every other page
    return () => { live = false; };
  }, [demoVendor, thresholds]);
  const here = (href: string) => path === href || (vendor && href !== '/vendor' && path?.startsWith(`${href}/`));
  return (
    <header className="bar">
      <Link href={vendor ? '/vendor' : '/'} className="brand">Sparta</Link>
      <span className="demo-tag">Demo</span>
      {demo && <nav aria-label="View as" className="view-as">
        <span>View as</span>
        {VIEW_AS.map(([label, href]) => <Link key={label} href={href} aria-current={label === view ? 'true' : undefined}>{label}</Link>)}
      </nav>}
      {demoVendor && <button type="button" className="menu-toggle" aria-expanded={menuOpen} aria-controls="vendor-menu" onClick={() => setMenuOpen(!menuOpen)}>Menu{alerts > 0 ? ` (${alerts})` : ''}</button>}
      {demoVendor && <nav aria-label="Main" id="vendor-menu" className="vendor-menu" data-open={String(menuOpen)}>
        <Link href="/vendor" aria-current={here('/vendor') ? 'page' : undefined}>Dashboard</Link>
        {GROUPS.map((g) => {
          const inside = g.links.some(([href]) => here(href));
          const open = openGroup === g.key;
          return (
            <div key={g.key} className="nav-group" data-open={String(open)} data-here={inside ? 'true' : undefined}>
              <span className="nav-heading" aria-hidden="true">{g.label}</span>
              <button type="button" className="nav-group-btn" ref={(el) => { groupButtons.current[g.key] = el; }} aria-expanded={open} aria-controls={`nav-panel-${g.key}`} onClick={() => setOpenGroup(open ? null : g.key)}>{g.label}<span aria-hidden="true" className="nav-caret">{open ? '▴' : '▾'}</span></button>
              <div id={`nav-panel-${g.key}`} className="nav-panel" role="group" aria-label={g.label} hidden={!open}>
                {g.links.map(([href, label]) => <Link key={href} href={href} aria-current={here(href) ? 'page' : undefined}>{label}</Link>)}
              </div>
            </div>
          );
        })}
        <div className="nav-right">
          <Link href="/vendor/alerts" aria-current={here('/vendor/alerts') ? 'page' : undefined}>Alerts{alerts > 0 ? <span className="nav-count" aria-label={`, ${alerts} open ${alerts === 1 ? 'alert' : 'alerts'}`}>{alerts}</span> : null}</Link>
          <Link href="/vendor/account" aria-current={here('/vendor/account') ? 'page' : undefined}>Account</Link>
        </div>
      </nav>}
      {links.length > 0 && <nav aria-label="Main">
        {links.map(([href, label]) => <Link key={href} href={href} aria-current={here(href) ? 'page' : undefined}>{label}</Link>)}
      </nav>}
      {signedIn && <SignOutForm buttonClassName="linklike" />}
    </header>
  );
}
