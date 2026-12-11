"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type Ref } from "react";
import {
  CalendarDays,
  ClipboardCheck,
  House,
  Lightbulb,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { rememberNav, useRememberedNav } from "@/lib/navMemory";
import { Skeleton } from "./Skeleton";
import UserMenu from "./UserMenu";

export type NavIconKind = "home" | "calendar" | "attendance" | "suggestion" | "review";

export type NavLink = {
  href: string;
  label: string;
  icon?: NavIconKind;
};

const NAV_ICONS: Record<NavIconKind, LucideIcon> = {
  home: House,
  calendar: CalendarDays,
  attendance: ClipboardCheck,
  suggestion: Lightbulb,
  review: UserCheck,
};

/** Scroll distance (px) that counts as a deliberate move, so tiny jitters don't toggle the bar. */
const SCROLL_DOWN_THRESHOLD = 8;
const SCROLL_UP_THRESHOLD = 4;

/** Fired when a nav link (or the brand) is clicked while already on its page, so that page can reload its data. */
export const PAGE_RESELECT_EVENT = "site-nav:page-reselect";

const NAV_LINKS: readonly NavLink[] = [
  { href: "/home", label: "Home", icon: "home" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/attendance", label: "Attendance", icon: "attendance" },
  { href: "/suggestions", label: "Suggestion Box", icon: "suggestion" },
];

/** Tabs for admins on /home — standard links plus User Account Review. */
export const HOME_ADMIN_NAV_LINKS: readonly NavLink[] = [
  ...NAV_LINKS,
  { href: "/admin/user-account-review", label: "User Account Review", icon: "review" },
];

/** Extra entries shown in the profile dropdown, e.g. the admin console. */
export const ADMIN_MENU_LINKS: readonly NavLink[] = [
  { href: "/admin", label: "Admin console" },
];

type SiteNavProps = {
  initials: string;
  name: string;
  /** Replaces the user chip text, e.g. admins get "ADMIN" instead of their name. */
  nameOverride?: string;
  userId: string;
  avatarUrl: string;
  isProfilePage?: boolean;
  links?: readonly NavLink[];
  brandHref?: string;
  /** Overrides the user menu's profile entry so admins skip the student page. */
  profileHref?: string;
  profileLabel?: string;
  /** Extra entries shown in the profile dropdown (e.g. admin console). */
  menuLinks?: readonly NavLink[];
};

export default function SiteNav({
  initials,
  name,
  nameOverride,
  userId,
  avatarUrl,
  isProfilePage = false,
  links = NAV_LINKS,
  brandHref = "/home",
  profileHref,
  profileLabel,
  menuLinks
}: SiteNavProps) {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Slide the bar away while scrolling down, bring it back as soon as the user scrolls up a bit.
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    function update() {
      frame = 0;
      const y = window.scrollY;
      const barHeight = barRef.current?.offsetHeight ?? 0;
      setScrolled(y > 0);

      if (y <= barHeight) setHidden(false);
      else if (y - lastY > SCROLL_DOWN_THRESHOLD) setHidden(true);
      else if (lastY - y > SCROLL_UP_THRESHOLD) setHidden(false);
      else return;

      lastY = y;
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Lets sticky page content (e.g. the home sidebar) sit just below the bar while it's showing.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--nav-offset", hidden ? "0px" : `${barRef.current?.offsetHeight ?? 0}px`);
  }, [hidden]);

  useEffect(() => () => {
    document.documentElement.style.removeProperty("--nav-offset");
  }, []);

  useEffect(() => {
    rememberNav({
      links,
      user: { initials, name, nameOverride, userId, avatarUrl, profileHref, profileLabel, menuLinks },
    });
  }, [links, initials, name, nameOverride, userId, avatarUrl, profileHref, profileLabel, menuLinks]);

  // Clicking a link to the page you're already on would do nothing, so jump to the top and let the page refresh itself.
  function onLinkClick(e: MouseEvent<HTMLAnchorElement>, href: string) {
    if (pathname !== href || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.dispatchEvent(new Event(PAGE_RESELECT_EVENT));
  }

  return (
    <NavChrome
      barRef={barRef}
      barClassName={`${hidden ? "is-hidden" : ""} ${scrolled ? "is-scrolled" : ""}`}
      pathname={pathname}
      links={links}
      brandHref={brandHref}
      onLinkClick={onLinkClick}
    >
      <UserMenu
        initials={initials}
        name={name}
        nameOverride={nameOverride}
        userId={userId}
        avatarUrl={avatarUrl}
        isProfilePage={isProfilePage}
        profileHref={profileHref}
        profileLabel={profileLabel}
        menuLinks={menuLinks}
      />
    </NavChrome>
  );
}

/**
 * Stands in for SiteNav while a page loads (see the loading.tsx files). Moving between pages
 * it repeats the tabs and user menu the last SiteNav showed, so the bar doesn't visibly change.
 * On a full page load nothing is known about the user yet, so it shows the standard tabs and a
 * placeholder chip. `pathname` is the page being loaded, so the right tab is already highlighted.
 */
export function SiteNavSkeleton({
  pathname,
  links,
  brandHref = "/home",
}: {
  pathname: string;
  links?: readonly NavLink[];
  brandHref?: string;
}) {
  const remembered = useRememberedNav();

  return (
    <NavChrome pathname={pathname} links={links ?? remembered?.links ?? NAV_LINKS} brandHref={brandHref}>
      {remembered ? (
        <UserMenu {...remembered.user} />
      ) : (
        <span className="user-chip" aria-hidden="true">
          <Skeleton dark className="size-[30px] shrink-0 rounded-full" />
          <Skeleton dark className="h-3 w-24 max-[900px]:hidden" />
        </span>
      )}
    </NavChrome>
  );
}

type NavChromeProps = {
  pathname: string;
  links: readonly NavLink[];
  brandHref: string;
  /** Right end of the bar: the user menu, or its placeholder. */
  children: ReactNode;
  barRef?: Ref<HTMLDivElement>;
  barClassName?: string;
  onLinkClick?: (e: MouseEvent<HTMLAnchorElement>, href: string) => void;
};

/** The bar, its tabs and the phone tab bar, shared by SiteNav and SiteNavSkeleton. */
function NavChrome({ pathname, links, brandHref, children, barRef, barClassName = "", onLinkClick }: NavChromeProps) {
  const clickHandler = (href: string) =>
    onLinkClick && ((e: MouseEvent<HTMLAnchorElement>) => onLinkClick(e, href));

  return (
    <>
    <div ref={barRef} className={`site-nav-bar ${barClassName}`}>
      <header className="site-header">
        <Link
          href={brandHref}
          className="brand text-base"
          onClick={clickHandler(brandHref)}
        >
          <Image
            src="/logo.svg"
            alt="Andres Bonifacio College School of Engineering logo"
            width={28}
            height={28}
            loading="eager"
            decoding="sync"
            className="size-7 shrink-0 object-contain"
          />
          SOE HUB
        </Link>
        <nav className="main-nav" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className={pathname === link.href || pathname.startsWith(`${link.href}/`) ? "current" : undefined}
              onClick={clickHandler(link.href)}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        {/* Tablet: tabs live as icons in the header (no floating bar). */}
        <nav className="tablet-icon-nav" aria-label="Primary">
          {links
            .filter((link) => link.icon)
            .map((link) => {
              const Icon = NAV_ICONS[link.icon as NavIconKind];
              // Route-less tabs stay inert so a click never pushes "#"
              // into the router and breaks later navigation.
              if (link.href === "#") {
                return (
                  <button
                    key={link.label}
                    type="button"
                    aria-label={`${link.label} (coming soon)`}
                    title={`${link.label} — coming soon`}
                    aria-disabled="true"
                    className="tablet-icon-nav-item is-disabled"
                    onClick={(e) => e.preventDefault()}
                  >
                    <Icon size={22} strokeWidth={2} aria-hidden="true" />
                  </button>
                );
              }
              const active = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-label={link.label}
                  title={link.label}
                  aria-current={active ? "page" : undefined}
                  className={`tablet-icon-nav-item${active ? " is-active" : ""}`}
                  onClick={clickHandler(link.href)}
                >
                  <Icon size={22} strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                </Link>
              );
            })}
        </nav>
        {children}
      </header>
      <div className="header-accent" />
    </div>

    {/* Tablet / mobile: floating icon tab bar matching the rectangular tick-frame theme. */}
    <nav className="mobile-tabbar tick-frame" aria-label="Primary">
      <span className="tick-bl" aria-hidden="true" />
      <span className="tick-br" aria-hidden="true" />
      {links
        .filter((link) => link.icon)
        .map((link) => {
          const Icon = NAV_ICONS[link.icon as NavIconKind];
          const active = pathname === link.href;
          return (
            <Link
              key={link.label}
              href={link.href}
              aria-label={link.label}
              title={link.label}
              aria-current={active ? "page" : undefined}
              className={`mobile-tabbar-item${active ? " is-active" : ""}`}
              onClick={clickHandler(link.href)}
            >
              <Icon size={22} strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
              <span className="mobile-tabbar-dot" aria-hidden="true" />
            </Link>
          );
        })}
    </nav>

    <style jsx global>{`
      /* Floating bar is phone-only; the tablet icon nav shows in its range. */
      .mobile-tabbar {
        display: none;
      }

      .tablet-icon-nav {
        display: none;
      }

      @media (max-width: 900px) {
        /* Desktop text tabs hide below desktop widths. */
        .site-header .main-nav {
          display: none;
        }
      }

      /* Tablet: tabs live as icons in the header — no floating bar. */
      @media (min-width: 521px) and (max-width: 900px) {
        /* Belt-and-suspenders: the floating bar must never show on tablet. */
        .mobile-tabbar.tick-frame {
          display: none;
        }

        .site-header {
          position: relative;
        }

        /* Always dead-centre of the header, regardless of brand/chip widths. */
        .tablet-icon-nav {
          display: flex;
          align-items: center;
          gap: 2px;
          height: 100%;
          position: absolute;
          left: 50%;
          top: 0;
          bottom: 0;
          transform: translateX(-50%);
        }

        .tablet-icon-nav-item {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 48px;
          height: 100%;
          background: none;
          border: none;
          font: inherit;
          color: #c6d3e5;
          text-decoration: none;
          cursor: pointer;
          transition: color 0.15s ease, background-color 0.15s ease;
        }

        .tablet-icon-nav-item:hover {
          color: var(--white);
          background-color: rgba(255, 255, 255, 0.04);
        }

        .tablet-icon-nav-item.is-active {
          color: var(--white);
          background-color: rgba(255, 255, 255, 0.06);
        }

        /* Orange tab indicator growing from the centre, like the desktop tabs. */
        .tablet-icon-nav-item::after {
          content: '';
          position: absolute;
          left: 12px;
          right: 12px;
          bottom: 0;
          height: 3px;
          border-radius: 3px 3px 0 0;
          background: var(--orange);
          transform: scaleX(0);
          transition: transform 0.2s ease;
        }

        .tablet-icon-nav-item:hover::after {
          transform: scaleX(0.5);
        }

        .tablet-icon-nav-item.is-active::after {
          transform: scaleX(1);
        }

        .tablet-icon-nav-item:focus-visible {
          outline: 2px solid var(--grid);
          outline-offset: -6px;
          border-radius: 6px;
        }

        .tablet-icon-nav-item.is-disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .tablet-icon-nav-item.is-disabled:hover {
          color: #c6d3e5;
          background-color: transparent;
        }

        .tablet-icon-nav-item.is-disabled::after {
          display: none;
        }
      }

      /* Narrow tablets: slimmer centred icons so they never collide
         with the brand or the user chip (5-icon admin case). */
      @media (min-width: 521px) and (max-width: 700px) {
        .tablet-icon-nav {
          gap: 0;
        }

        .tablet-icon-nav-item {
          width: 42px;
        }

        .tablet-icon-nav-item::after {
          left: 9px;
          right: 9px;
        }
      }

      /* Phone: floating icon bar below the screen. */
      @media (max-width: 520px) {
        /* Keep page content clear of the floating bar. */
        body {
          padding-bottom: calc(84px + env(safe-area-inset-bottom, 0px));
        }

        .mobile-tabbar.tick-frame {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 2px;
          position: fixed;
          left: 50%;
          transform: translateX(-50%);
          bottom: calc(12px + env(safe-area-inset-bottom, 0px));
          z-index: 100;
          /* Compressed: shrink-wrap the icons and stay centred, so there is
             never dead space at the sides on any phone width. */
          width: auto;
          max-width: calc(100% - 24px);
          /* Rectangular theme bar: override tick-frame padding but keep its
             6px radius + navy corner ticks. */
          padding: 5px 15px;
          background: var(--white);
          border: 1px solid #c9bfa0;
          border-radius: 6px;
          box-shadow:
            0 10px 30px rgba(13, 30, 56, 0.22),
            0 2px 8px rgba(13, 30, 56, 0.12);
        }

        .mobile-tabbar-item {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          flex: 0 0 auto;
          width: 50px;
          height: 50px;
          min-width: 50px;
          min-height: 50px;
          padding: 6px;
          border-radius: 10px;
          color: var(--ink-soft);
          text-decoration: none;
          transition: color 0.15s ease, background-color 0.15s ease, transform 0.15s ease;
        }

        .mobile-tabbar-item:hover {
          color: var(--navy);
          background-color: rgba(19, 42, 77, 0.06);
        }

        .mobile-tabbar-item:active {
          transform: scale(0.94);
        }

        .mobile-tabbar-item:focus-visible {
          outline: 2px solid var(--blue);
          outline-offset: 2px;
        }

        .mobile-tabbar-item.is-active {
          color: var(--navy);
          background: #E6F3FF;
        }

        .mobile-tabbar-item.is-active:hover {
          color: var(--navy);
          background: #D6EAFB;
        }

        .mobile-tabbar-dot {
          width: 25px;
          height: 2px;
          border-radius: 1px;
          background: var(--orange);
          opacity: 0;
          transform: scale(0.5);
          transition: opacity 0.15s ease, transform 0.15s ease;
        }

        .mobile-tabbar-item.is-active .mobile-tabbar-dot {
          opacity: 1;
          transform: scale(1);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .mobile-tabbar-item,
        .mobile-tabbar-dot {
          transition: none;
        }
      }
    `}</style>
    </>
  );
}