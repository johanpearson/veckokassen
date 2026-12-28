/** In pixels. More than the row with suggestions above the keys, and less than the keys. */
const keyboard = 150;

let { innerWidth: width, innerHeight: height } = window;

// Android keeps the focus in the field when the keyboard is closed with back, and the dock is hidden as long as a field has it.
addEventListener("resize", () => {
  const isClosed = innerWidth === width && innerHeight - height > keyboard;
  ({ innerWidth: width, innerHeight: height } = window);
  if (isClosed && document.activeElement instanceof HTMLElement && document.activeElement.matches(":is(input, textarea)")) document.activeElement.blur();
});
