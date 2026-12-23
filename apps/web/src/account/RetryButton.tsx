import { accountTexts } from "./account.texts";

/** Starts the app again, because Supabase refuses to renew a session for a minute after it has failed. */
export function RetryButton({ className }: { className: "main-button" | "text-button" }) {
  return (
    <button type="button" className={className} onClick={() => location.reload()}>
      {accountTexts.retry}
    </button>
  );
}
