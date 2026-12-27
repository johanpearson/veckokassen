// The history is always the way down to the shown screen: Hem, Recept, a recipe, its form.
// Each step remembers the screens above it. A link to one of them goes back to it, and other links go one step down, so the history never has the same screen twice.
// The tabs start from Hem. Back from a tab is therefore Hem, and back from there leaves the app.
import { remember } from "./memory";
import { screensAbove } from "./screens-above";

/** Asks the person before leaving, and calls goOn if they want to. */
type Guard = (goOn: () => void) => void;

const home = import.meta.env.BASE_URL;
/** undefined for an address that was opened just now, and in steps from an older version of the app. */
const savedStepsAbove = (): readonly string[] | undefined => (Array.isArray(history.state?.above) ? history.state.above : undefined);
const stepsAbove = () => savedStepsAbove() ?? [];

// The browser does it too early, before the list is shown. See restoreScroll.
history.scrollRestoration = "manual";

// The same screen has one address, or it could be in the history twice.
if (location.pathname !== home && location.pathname.endsWith("/")) {
  history.replaceState(history.state, "", location.pathname.replace(/\/+$/, ""));
}

/** Puts the screens above under a link that opened the app further down, so that back leads there. */
function addStepsAbove() {
  const { href, pathname } = location;
  const memory = history.state;
  const paths = screensAbove(pathname.slice(home.length)).map((path) => home + path);
  for (const [index, address] of [...paths, href].entries()) {
    const step = { ...(address === href && memory), above: paths.slice(0, index) };
    if (index === 0) history.replaceState(step, "", address);
    else history.pushState(step, "", address);
  }
}
/** The app was opened on Hem, and the person has not gone anywhere yet. Not after a reload, and not from a notice, which has a question mark in its address. */
let isOpening = !savedStepsAbove() && location.pathname === home && location.search === "";
if (!savedStepsAbove()) addStepsAbove();

/** Not read from the address, which changes before we know if the person wants to leave. */
let shown = { path: location.pathname, above: stepsAbove() };
let onShow = () => {};
let guards: Guard[] = [];
let isReturning = false;
/** The browser answers a little later. Until then a second press must not go further. */
let isMoving = false;
/** A tab that is opened when the browser has gone back to Hem. */
let nextTab: Target | undefined;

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
/** Where the shown screen was opened from. */
export const pathAbove = () => shown.above.at(-1) ?? home;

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
  readonly isTab?: boolean;
}

/** Leaves without asking. */
export function goTo(target: Target) {
  guards = [];
  isOpening = false;
  if (isMoving || target.path === shown.path) return;
  const { above } = shown;
  const place = above.indexOf(target.path);
  if (place !== -1) return move(place - above.length);
  if (target.isTab && above.length > 0) {
    nextTab = target;
    return move(-above.length);
  }
  if (!target.isReplacing) remember({ scroll: window.scrollY });
  open(target);
}

/** Another first screen than Hem, for the person who has chosen one. Hem is behind it. */
export function openAppAt(path: string) {
  if (isOpening) goTo({ path });
}

/** Hem is always the first step, so an address without a way down is replaced by it. */
function open({ path, memory, isReplacing = path === home }: Target) {
  const above = stepsAbove();
  if (isReplacing) history.replaceState({ ...memory, above }, "", path);
  else history.pushState({ ...memory, above: [...above, location.pathname] }, "", path);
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
  if (nextTab) {
    const tab = nextTab;
    nextTab = undefined;
    return open(tab);
  }
  if (guards.length === 0) return show();
  // It has already happened, so undo it while the person thinks.
  const steps = shown.above.length - stepsAbove().length;
  isReturning = true;
  move(steps);
  askFirst(() => {
    guards = [];
    move(-steps);
  });
});
