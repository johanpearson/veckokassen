export const chains = ["ica", "citygross", "lidl"] as const;
export type Chain = (typeof chains)[number];
