import { answerOf, supabase } from "../account/supabase";
import { savedBy, type WatchedWare } from "./watched-wares";

/** What the household has said no to watching. */
export type DeclinedWare = Pick<WatchedWare, "ware">;

const table = () => supabase.from("declined_wares");

/** undefined when we can't reach them. */
export const loadDeclined = () => answerOf(table().select("ware").overrideTypes<DeclinedWare[], { merge: false }>());

export const declineWare = ({ ware }: DeclinedWare) => savedBy(table().upsert({ ware }, { ignoreDuplicates: true }));
export const undoDecline = ({ ware }: DeclinedWare) => savedBy(table().delete().eq("ware", ware));
