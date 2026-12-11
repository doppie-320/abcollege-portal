export const instant = false;

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SiteNav, { ADMIN_MENU_LINKS, HOME_ADMIN_NAV_LINKS } from "@/components/NavigationHeader";
import { getProfile, isAdmin } from "@/lib/auth";
import { parseFineQuery } from "@/lib/fines";
import { fetchFinedEventOptions, fetchFinePage } from "@/lib/fines-server";
import FinesContent from "./FinesContent";

export const metadata: Metadata = {
  title: "Fines — SOE Hub",
};

export default async function AdminFinesPage({ searchParams }: PageProps<"/admin/fines">) {
  const query = parseFineQuery(await searchParams);

  // Read-only, so the fines load alongside the admin check; the database only
  // answers admins, and non-admins are redirected before any of it is used.
  const [profile, admin, finePage, events] = await Promise.all([
    getProfile(),
    isAdmin(),
    fetchFinePage(query),
    fetchFinedEventOptions(),
  ]);
  if (!admin) redirect("/home");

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
        <FinesContent query={query} events={events} {...finePage} />
      </div>
    </>
  );
}
