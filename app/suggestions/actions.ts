"use server";

import { getAccountStatus } from "@/lib/auth";
import {
  validateSuggestion,
  type Suggestion,
  type SuggestionCategory,
  type SuggestionInput,
} from "@/lib/suggestions";
import { hashSuggestionUserId } from "@/lib/suggestions-server";
import { createClient } from "@/lib/supabase/server";
import { refresh } from "next/cache";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

type SuggestionRow = {
  suggestion_id: number;
  user_id: string | null;
  hashed_id: string | null;
  created_at: string;
  category: SuggestionCategory;
  title: string;
  body: string;
  anonymous: boolean;
};

type SuggestionKey = Pick<Suggestion, "id" | "anonymous">;

async function requireApprovedUser(supabase: SupabaseServerClient) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) throw new Error("You must be signed in to manage suggestions.");
  if ((await getAccountStatus(supabase, user.id)) !== "approved") {
    throw new Error("Only approved accounts can manage suggestions.");
  }
  return user;
}

function toSuggestionRecord(
  row: SuggestionRow,
  authorId: string,
  updatedAt: string | null,
): Omit<Suggestion, "author"> {
  return {
    id: String(row.suggestion_id),
    category: row.category,
    title: row.title,
    body: row.body,
    authorId,
    anonymous: row.anonymous,
    createdAt: row.created_at,
    updatedAt,
  };
}

export async function createSuggestion(input: SuggestionInput): Promise<Omit<Suggestion, "author">> {
  const checked = validateSuggestion(input);
  if ("fieldErrors" in checked) {
    throw new Error(`Invalid suggestion input: ${Object.values(checked.fieldErrors).join(" ")}`);
  }

  const supabase = await createClient();
  const user = await requireApprovedUser(supabase);

  const { data, error } = await supabase
    .from("suggestions")
    .insert({
      user_id: checked.input.anonymous ? null : user.id,
      hashed_id: checked.input.anonymous ? hashSuggestionUserId(user.id) : null,
      category: checked.input.category,
      title: checked.input.title,
      body: checked.input.body,
      anonymous: checked.input.anonymous,
    })
    .select("suggestion_id, user_id, hashed_id, created_at, category, title, body, anonymous")
    .single();

  if (error) throw error;
  if (!data) throw new Error("The suggestion was not returned after saving.");

  const row = data as SuggestionRow;
  refresh();

  return toSuggestionRecord(row, user.id, null);
}

export async function updateSuggestion(
  input: SuggestionInput,
  suggestionId: string,
  wasAnonymous: boolean,
): Promise<Omit<Suggestion, "author">> {
  const checked = validateSuggestion(input);
  if ("fieldErrors" in checked) {
    throw new Error(`Invalid suggestion input: ${Object.values(checked.fieldErrors).join(" ")}`);
  }

  const supabase = await createClient();
  const user = await requireApprovedUser(supabase);
  const numericSuggestionId = parseSuggestionId(suggestionId);
  const authorHash = hashSuggestionUserId(user.id);
  const updatedUserId = checked.input.anonymous ? null : user.id;
  const updatedHashedId = checked.input.anonymous ? authorHash : null;
  const updateQuery = supabase
    .from("suggestions")
    .update({
      user_id: updatedUserId,
      hashed_id: updatedHashedId,
      category: checked.input.category,
      title: checked.input.title,
      body: checked.input.body,
      anonymous: checked.input.anonymous,
    })
    .eq("suggestion_id", numericSuggestionId)
    .eq("anonymous", wasAnonymous);
  const scopedUpdate = wasAnonymous
    ? updateQuery.eq("hashed_id", authorHash).is("user_id", null)
    : updateQuery.eq("user_id", user.id).is("hashed_id", null);
  const { data, error } = await scopedUpdate
    .select("suggestion_id, user_id, hashed_id, created_at, category, title, body, anonymous")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Suggestion not found or you cannot edit it.");

  return toSuggestionRecord(data as SuggestionRow, user.id, new Date().toISOString());
}

export async function deleteSuggestion(target: SuggestionKey): Promise<void> {
  const supabase = await createClient();
  const user = await requireApprovedUser(supabase);
  const numericSuggestionId = parseSuggestionId(target.id);
  const { data: adminRow, error: adminError } = await supabase
    .from("admins")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (adminError) throw adminError;

  let query = supabase
    .from("suggestions")
    .delete()
    .eq("suggestion_id", numericSuggestionId)
    .eq("anonymous", target.anonymous);
  if (!adminRow) {
    query = target.anonymous
      ? query.eq("hashed_id", hashSuggestionUserId(user.id)).is("user_id", null)
      : query.eq("user_id", user.id).is("hashed_id", null);
  }
  const { data, error } = await query.select("suggestion_id");

  if (error) throw error;
  if (!data?.length) throw new Error("Suggestion not found or you cannot delete it.");
}

function parseSuggestionId(id: string): number {
  if (!/^[1-9]\d*$/.test(id)) throw new Error("Invalid suggestion ID.");
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId)) throw new Error("Invalid suggestion ID.");
  return numericId;
}
