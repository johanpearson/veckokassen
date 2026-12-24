/** Now, and each time the app comes back from the background, when someone else can have changed things. */
export function whenShown(work: () => void) {
  const workIfShown = () => {
    if (!document.hidden) work();
  };
  workIfShown();
  document.addEventListener("visibilitychange", workIfShown);
  return () => document.removeEventListener("visibilitychange", workIfShown);
}
