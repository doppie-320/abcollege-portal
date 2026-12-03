import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  SUGGESTION_CATEGORIES,
  type Suggestion,
  type SuggestionAuthor,
  type SuggestionCategory,
} from "@/lib/suggestions";

type SuggestionRow = {
  user_id: string;
  created_at: string;
  category: string;
  title: string;
  body: string;
  anonymous: boolean;
};

type UserRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_path: string | null;
};

function isSuggestionCategory(value: string): value is SuggestionCategory {
  return SUGGESTION_CATEGORIES.some((category) => category === value);
}

function toAuthor(row: UserRow, supabase: SupabaseClient): SuggestionAuthor {
  const firstName = row.first_name?.trim() ?? "";
  const lastName = row.last_name?.trim() ?? "";
  return {
    id: row.id,
    name: `${firstName} ${lastName}`.trim() || "SOE member",
    initials: `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "?",
    avatarUrl: row.avatar_path
      ? supabase.storage.from("avatars").getPublicUrl(row.avatar_path).data.publicUrl
      : "",
  };
}

function toCategory(value: string): SuggestionCategory {
  if (!isSuggestionCategory(value)) {
    throw new Error(`Unknown suggestion category in database: ${value}`);
  }
  return value;
}

/** Reads the current viewer's suggestions, or the full board for an admin. */
export async function fetchSuggestions(
  supabase: SupabaseClient,
  viewer: SuggestionAuthor,
  isAdmin: boolean,
): Promise<Suggestion[]> {
  let query = supabase
    .from("suggestions")
    .select("user_id, created_at, category, title, body, anonymous")
    .order("created_at", { ascending: false });

  if (!isAdmin) query = query.eq("user_id", viewer.id);

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []) as SuggestionRow[];
  const authorIds = [
    ...new Set(
      rows
        .filter((row) => !row.anonymous || row.user_id === viewer.id)
        .map((row) => row.user_id)
        .filter((id) => id !== viewer.id),
    ),
  ];

  const authors = new Map<string, SuggestionAuthor>([[viewer.id, viewer]]);
  if (authorIds.length > 0) {
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("id, first_name, last_name, avatar_path")
      .in("id", authorIds);
    if (userError) throw userError;

    for (const row of (userData ?? []) as UserRow[]) authors.set(row.id, toAuthor(row, supabase));
  }

  return rows.map((row) => {
    const own = row.user_id === viewer.id;
    const hidden = row.anonymous && !own;
    return {
      id: hidden
        ? `anonymous:${createHash("sha256").update(`${row.user_id}:${row.created_at}`).digest("hex")}`
        : `${row.user_id}:${row.created_at}`,
      category: toCategory(row.category),
      title: row.title,
      body: row.body,
      authorId: hidden ? "" : row.user_id,
      author: hidden
        ? null
        : authors.get(row.user_id) ?? {
            id: row.user_id,
            name: "SOE member",
            initials: "?",
            avatarUrl: "",
          },
      anonymous: row.anonymous,
      createdAt: row.created_at,
      updatedAt: null,
    };
  });
}
