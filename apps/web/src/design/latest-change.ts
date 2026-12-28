export interface LatestChange {
  readonly text: string;
  readonly undo?: (() => void) | undefined;
  /** When the way back is more than an undo. */
  readonly undoText?: string;
  /** Until something else happens or it is closed, so that nobody has to hurry. */
  readonly stays?: boolean;
}
