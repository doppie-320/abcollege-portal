export const instant = false;

import type { Metadata } from "next";
import SuggestionsContent from "./SuggestionsContent";
import { getProfile, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchSuggestions } from "@/lib/suggestions-server";

export const metadata: Metadata = {
  title: "Suggestion Box — SOE Hub",
};

export default async function SuggestionsPage() {
  const [profile, admin, supabase] = await Promise.all([getProfile(), isAdmin(), createClient()]);
  const suggestions = await fetchSuggestions(
    supabase,
    { id: profile.id, name: profile.name, initials: profile.initials, avatarUrl: profile.avatarUrl },
    admin,
  );

  return <SuggestionsContent profile={profile} isAdmin={admin} initialSuggestions={suggestions} />;
}
