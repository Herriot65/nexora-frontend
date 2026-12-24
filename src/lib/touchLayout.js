// Same rule as the 16px input size in index.css: phones and other touch-first screens.
// There, focusing a text box on its own opens the keyboard and can make iOS zoom in.
export const isTouchLayout = () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse), (max-width: 639px)").matches;
