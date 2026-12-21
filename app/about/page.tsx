import type { Metadata } from "next";
import SiteNav, { ADMIN_MENU_LINKS, HOME_ADMIN_NAV_LINKS } from "@/components/NavigationHeader";
import { getProfile, isAdmin } from "@/lib/auth";
import { AboutGuide, AboutSidebar } from "./AboutGuide";
import ScrollToTop from "./ScrollToTop";

export const instant = false;

export const metadata: Metadata = {
  title: "About — SOE Hub",
};

export default async function AboutPage() {
  const [profile, admin] = await Promise.all([getProfile(), isAdmin()]);

  return (
    <>
      <SiteNav
        initials={profile.initials}
        name={profile.name}
        userId={profile.id}
        avatarUrl={profile.avatarUrl}
        links={admin ? HOME_ADMIN_NAV_LINKS : undefined}
        menuLinks={admin ? ADMIN_MENU_LINKS : undefined}
      />
      <main className="page-wrap">
        <header>
          <span className="eyebrow page-eyebrow">SOE HUB / ABOUT THE PORTAL</span>
          <h1 className="page-title">What is SOE Hub?</h1>
          <div className="mt-[14px] border-t border-rule" aria-hidden="true" />
          <p className="mt-4 max-w-3xl leading-7 text-ink-soft">
            SOE Hub is the School of Engineering student portal, bringing announcements, events,
            attendance, and other student council resources together in one place. This page is a
            short guide to every section — what it does, who can use it, and how to get started.
          </p>
        </header>

        <div className="aboutLayout mt-10">
          <div className="aboutContent min-w-0">
            <AboutGuide />
          </div>
          <AboutSidebar />
        </div>
      </main>
      <ScrollToTop />
    </>
  );
}
