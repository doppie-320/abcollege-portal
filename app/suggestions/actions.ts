"use server";

import { isApproved } from "@/lib/auth";
import {
  validateSuggestion,
  type Suggestion,
  type SuggestionCategory,
  type SuggestionInput,
} from "@/lib/suggestions";
import { createClient } from "@/lib/supabase/server";
import { refresh } from "next/cache";

type SuggestionRow = {
  user_id: string;
  created_at: string;
  category: SuggestionCategory;
  title: string;
  body: string;
  anonymous: boolean;
};

export async function createSuggestion(input: SuggestionInput): Promise<Omit<Suggestion, "author">> {
  const checked = validateSuggestion(input);
  if ("fieldErrors" in checked) {
    throw new Error(`Invalid suggestion input: ${Object.values(checked.fieldErrors).join(" ")}`);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("You must be signed in to submit a suggestion.");
  if (!(await isApproved(supabase, user.id))) {
    throw new Error("Only approved accounts can submit suggestions.");
  }

  const { data, error } = await supabase
    .from("suggestions")
    .insert({
      user_id: user.id,
      category: checked.input.category,
      title: checked.input.title,
      body: checked.input.body,
      anonymous: checked.input.anonymous,
    })
    .select("user_id, created_at, category, title, body, anonymous")
    .single();

  if (error) throw error;
  if (!data) throw new Error("The suggestion was not returned after saving.");

  const row = data as SuggestionRow;
  refresh();

  return {
    id: `${row.user_id}:${row.created_at}`,
    category: row.category,
    title: row.title,
    body: row.body,
    authorId: row.user_id,
    anonymous: row.anonymous,
    createdAt: row.created_at,
    updatedAt: null,
  };
}
