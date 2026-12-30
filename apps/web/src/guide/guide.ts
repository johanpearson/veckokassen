/** The questions of the guide in order, and what was answered. The database has the same, see supabase/migrations/20270122100000_guide.sql. */
export const guideSteps = ["household", "exclusions", "recipes", "stores", "summary"] as const;
export type GuideStep = (typeof guideSteps)[number];

/** "left" when the guide is done, and "closed" when somebody has closed the list of what is left. */
export type Guide = GuideStep | "left" | "closed";

/** The step that the owner is at. undefined when the guide is done, and for a household from before it. */
export const stepOf = (guide: Guide | null) => guideSteps.find((step) => step === guide);

export const stepBefore = (step: GuideStep) => guideSteps[guideSteps.indexOf(step) - 1];
export const guideAfter = (step: GuideStep): Guide => guideSteps[guideSteps.indexOf(step) + 1] ?? "left";
