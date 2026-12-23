import { orAfter, supabase } from "../account/supabase";

interface NotesChange {
  readonly recipeId: string;
  /** The text the person started from. */
  readonly before: string;
  /** An empty text removes the notes. */
  readonly after: string;
}

/** "conflict" when someone else in the household has changed the notes, and then nothing is saved. */
export async function saveNotes({ recipeId, before, after }: NotesChange): Promise<"saved" | "conflict" | "failed"> {
  const result = await orAfter(15, undefined, supabase.rpc("save_recipe_notes", { recipe_id: recipeId, before, after }));
  if (result?.error !== null) return "failed";
  return result.data === true ? "saved" : "conflict";
}
