export type Phone = "iphone" | "android";

/** Only a guess. Where it matters the person can choose the other one. */
export const likelyPhone = (): Phone => (/Android/.test(navigator.userAgent) ? "android" : "iphone");
