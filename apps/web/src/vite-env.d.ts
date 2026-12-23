interface ImportMetaEnv {
  /** Short id of the commit this build was made from. Set in vite.config.ts. */
  readonly VITE_COMMIT: string;
  /** The public address and key of our Supabase project. Checked in vite.config.ts. */
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_KEY: string;
}
