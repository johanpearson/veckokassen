export type Phone = "iphone" | "android";

/** Only a guess of what to show first. The person can choose the other one. */
export const likelyPhone = (): Phone => (/Android/.test(navigator.userAgent) ? "android" : "iphone");
