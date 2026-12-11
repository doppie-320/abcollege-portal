"use client";

import Link from "next/link";
import SiteNav, { ADMIN_MENU_LINKS, HOME_ADMIN_NAV_LINKS } from "@/components/NavigationHeader";
import type { Profile } from "@/lib/auth";

type AdminModule = {
  href: string;
  title: string;
  description: string;
  tag: string;
  cta: string;
  icon: "review" | "attendance" | "fines" | "suggestions";
};

const ADMIN_MODULES: readonly AdminModule[] = [
  {
    href: "/admin/user-account-review",
    title: "User Account Review",
    description:
      "Check pending registrations and approve or decline student accounts.",
    tag: "Pending",
    cta: "View Accounts",
    icon: "review",
  },
  {
    href: "/admin/attendance",
    title: "Event Attendance",
    description:
      "Turn on check-in for events, assign scanners, and export who attended.",
    tag: "Events",
    cta: "Manage Attendance",
    icon: "attendance",
  },
  {
    href: "/admin/fines",
    title: "Fines",
    description:
      "Review fines for missed events, record payments, and adjust or waive them with a reason.",
    tag: "Payments",
    cta: "Manage Fines",
    icon: "fines",
  },
  {
    href: "/suggestions",
    title: "Suggestion Box",
    description:
      "Read what students suggest and take down anything inappropriate.",
    tag: "Feedback",
    cta: "Open Inbox",
    icon: "suggestions",
  },
];

type AdminContentProps = {
  profile: Profile;
};

export default function AdminContent({ profile }: AdminContentProps) {
  return (
    <>
      <SiteNav
        initials={profile.initials}
        name={profile.name}
        userId={profile.id}
        avatarUrl={profile.avatarUrl}
        links={HOME_ADMIN_NAV_LINKS}
        menuLinks={ADMIN_MENU_LINKS}
      />

      <div className="page-wrap">
        <div className="mb-8">
          <span className="eyebrow page-eyebrow">SOE HUB / ADMIN PANEL</span>
          <h1 className="page-title">Admin Console</h1>
          <p className="mt-3.5 mb-0 text-xs text-ink-soft">
            Council tools for managing the SOE Hub portal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {ADMIN_MODULES.map((module, index) => (
            <Link
              key={module.href}
              href={module.href}
              className="tick-frame animate-fade-in-up group flex flex-col gap-3 no-underline transition-all duration-150 hover:-translate-x-px hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue" style={{ animationDelay: `${index * 70}ms` }}
            >
              <span className="tick-bl" />
              <span className="tick-br" />

              <div className="flex items-start justify-between gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center border border-navy bg-vellum text-navy-deep">
                  <ModuleIcon name={module.icon} />
                </span>
                <span className="tag orange">{module.tag}</span>
              </div>

              <div className="mt-1">
                <h2 className="mb-1 text-xl">{module.title}</h2>
                <p className="mb-0 text-[13px] text-ink-soft">
                  {module.description}
                </p>
              </div>

              <span className="mt-auto flex items-center gap-2 pt-2 font-mono text-[11px] text-blue">
                {module.cta}
                <span className="transition-transform duration-150 group-hover:translate-x-1">
                  &rarr;
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

function ModuleIcon({ name }: { name: AdminModule["icon"] }) {
  if (name === "review") {
    return (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      </svg>
    );
  }

  if (name === "attendance") {
    return (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
        <path d="m8 12 3 3 5-6" />
      </svg>
    );
  }

  if (name === "fines") {
    return (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6" />
        <path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82" />
      </svg>
    );
  }

  if (name === "suggestions") {
    return (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
        <path d="M9 18h6M10 22h4" />
      </svg>
    );
  }

  return null;
}
