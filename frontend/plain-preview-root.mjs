import { mountDemos } from "./kit-preview-root.mjs";

// Tailwind kits need no provider: the compiled sheet carries the theme.
export const mount = (demos) => mountDemos(demos);
