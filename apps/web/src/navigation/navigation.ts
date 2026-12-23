// The history is always the way down to the shown screen: Veckan, Våra recept, a recipe, its form.
// Going up is therefore the same as going back, and the history never grows longer than that.
// Every link goes one step down or to a screen above. A link to somewhere else needs a new rule here.
import { remember } from "./memory";

/** Asks the person before leaving, and calls goOn if they want to. */
type Guard = (goOn: () => void) => void;

const stepsAbove = (): number => history.state?.above ?? 0;
const depthOf = (path: string) => path.split("/").filter(Boolean).length;

// The browser does it too early, before the list is shown. See restoreScroll.
history.scrollRestoration = "manual";

// The same screen has one address, or it would count as being above itself.
if (location.pathname !== import.meta.env.BASE_URL && location.pathname.endsWith("/")) {
  history.replaceState(history.state, "", location.pathname.replace(/\/+$/, ""));
}

/** Not read from the address, which changes before we know if the person wants to leave. */
let shown = { path: location.pathname, above: stepsAbove() };
let onShow = () => {};
let guards: Guard[] = [];
let isReturning = false;
/** The browser answers a little later. Until then a second press must not go further. */
let isMoving = false;

function move(steps: number) {
  // history.go(0) would load the app again.
  if (isMoving || steps === 0) return;
  isMoving = true;
  history.go(steps);
}
addEventListener("pageshow", () => (isMoving = false));

const show = () => {
  shown = { path: location.pathname, above: stepsAbove() };
  onShow();
};

export const shownPath = () => shown.path;

/** For React. There is only one listener, the screen that chooses the other screens. */
export function listen(listener: () => void) {
  onShow = listener;
  return () => (onShow = () => {});
}

interface Target {
  readonly path: string;
  /** For a new step. */
  readonly memory?: object;
  /** The shown step cannot be returned to. */
  readonly isReplacing?: boolean;
}

/** Leaves without asking. */
export function goTo(target: Target) {
  guards = [];
  if (isMoving || target.path === shown.path) return;
  if (shown.path.startsWith(target.path)) goUp(target.path);
  else goDown(target);
}

function goUp(path: string) {
  const steps = depthOf(shown.path) - depthOf(path);
  if (shown.above >= steps) return move(-steps);
  // The app was opened further down, so there is no step above to return to.
  history.replaceState({ above: 0 }, "", path);
  show();
}

function goDown({ path, memory, isReplacing }: Target) {
  if (isReplacing) history.replaceState({ ...memory, above: shown.above }, "", path);
  else {
    remember({ scroll: window.scrollY });
    history.pushState({ ...memory, above: shown.above + 1 }, "", path);
  }
  show();
}

/** Goes on at once when there is nothing to lose. */
export const askFirst = (goOn: () => void) => {
  const guard = guards.at(-1);
  if (guard) guard(goOn);
  else goOn();
};

const askBeforeUnload = (event: Event) => event.preventDefault();

/** Asks before the screen is left, until the returned function is called. */
export function guardAgainstLeaving(guard: Guard) {
  guards = [...guards, guard];
  addEventListener("beforeunload", askBeforeUnload);
  return () => {
    guards = guards.filter((other) => other !== guard);
    if (guards.length === 0) removeEventListener("beforeunload", askBeforeUnload);
  };
}

addEventListener("popstate", () => {
  isMoving = false;
  if (isReturning) {
    isReturning = false;
    return;
  }
  if (guards.length === 0) return show();
  // It has already happened, so undo it while the person thinks.
  const steps = shown.above - stepsAbove();
  isReturning = true;
  move(steps);
  askFirst(() => {
    guards = [];
    move(-steps);
  });
});
