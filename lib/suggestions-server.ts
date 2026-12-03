import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  SUGGESTION_CATEGORIES,
  type Suggestion,
  type SuggestionAuthor,
  type SuggestionCategory,
} from "@/lib/suggestions";

type SuggestionRow = {
  suggestion_id: number;
  user_id: string | null;
  hashed_id: string | null;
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

export function hashSuggestionUserId(userId: string): string {
  return createHash("sha256").update(userId).digest("hex");
}

/** Reads the current viewer's suggestions, or the full board for an admin. */
export async function fetchSuggestions(
  supabase: SupabaseClient,
  viewer: SuggestionAuthor,
  isAdmin: boolean,
): Promise<Suggestion[]> {
  let query = supabase
    .from("suggestions")
    .select("suggestion_id, user_id, hashed_id, created_at, category, title, body, anonymous")
    .order("created_at", { ascending: false });

  const viewerHash = hashSuggestionUserId(viewer.id);
  if (!isAdmin) query = query.or(`user_id.eq.${viewer.id},hashed_id.eq.${viewerHash}`);

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []) as SuggestionRow[];
  const authorIds = [
    ...new Set(
      rows
        .filter((row) => !row.anonymous && row.user_id !== null)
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
    const own = row.anonymous ? row.hashed_id === viewerHash : row.user_id === viewer.id;
    const hidden = row.anonymous && !own;
    const authorId = row.user_id ?? "";
    return {
      id: String(row.suggestion_id),
      category: toCategory(row.category),
      title: row.title,
      body: row.body,
      authorId: own ? viewer.id : hidden ? "" : authorId,
      author: row.anonymous
        ? null
        : authors.get(authorId) ?? {
            id: authorId,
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
