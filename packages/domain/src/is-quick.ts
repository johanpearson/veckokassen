/** Counted from the time, so it is never saved as a tag. */
export const isQuick = ({ minutes }: { readonly minutes: number }) => minutes <= 30;
