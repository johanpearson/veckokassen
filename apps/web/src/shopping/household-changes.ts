import { signedInAccount, supabase } from "../account/supabase";
import { whenShown } from "../navigation/when-shown";
import { onNetworkChange } from "./sync-list";

const { realtime } = supabase;

let last: Promise<unknown> = Promise.resolve();
/** One thing at a time, since a new connection can only listen when the old one has ended. */
const inTurn = (work: () => Promise<unknown>) => void (last = last.then(work).catch(() => {}));

async function disconnect() {
  // The connection first, or a dead one would keep us waiting for its answer.
  await realtime.disconnect();
  await realtime.removeAllChannels();
}

/** "anything" also when the phone listens again, since something can have changed before that. */
type Changed = "checked_items" | "own_items" | "anything";
type OnChange = (changed: Changed) => void;
/** The lists are fetched together with what is on them. */
const parts = new Map<string, Changed>([
  ["checked_items", "checked_items"],
  ["own_items", "own_items"],
  ["lists", "own_items"],
]);
/** "members" is only sent to those who are no longer in the household. The app then starts without it, or with or without the stores' prices. */
const startsAgain = new Set(["members", "has_store_prices"]);
const changedBy = (event: string): Changed => parts.get(event) ?? "anything";

async function connect(onChange: OnChange) {
  const account = signedInAccount();
  if (!account) return;
  // Otherwise the first try can be made before the session is known, and refused.
  await realtime.setAuth();
  realtime
    .channel(account, { config: { private: true, broadcast: { replication_ready: true } } })
    .on("broadcast", { event: "*" }, ({ event }) => (startsAgain.has(event) ? location.reload() : onChange(changedBy(event))))
    // Later than "SUBSCRIBED", which can come before the database's messages get through. Also each time it has connected again by itself.
    .on("system", {}, () => onChange("anything"))
    .subscribe();
}

export function listenToHousehold(onChange: OnChange) {
  // After a rest or a lost network the connection can be dead without the phone knowing it.
  const reconnect = () =>
    inTurn(async () => {
      await disconnect();
      await connect(onChange);
    });
  const stops = [whenShown(reconnect), onNetworkChange(reconnect)];
  return () => {
    for (const stop of stops) stop();
    inTurn(disconnect);
  };
}
