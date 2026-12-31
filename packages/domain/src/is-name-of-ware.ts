import { readWareToUseUp } from "./read-ware-to-use-up.ts";

/** Whether it is a name from readWareToUseUp and nothing else. Only such ones may be sent to ReceptAPI. */
export const isNameOfWare = (text: string) => readWareToUseUp(text)?.name === text;
