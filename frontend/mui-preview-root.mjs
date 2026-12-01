import { createElement as h } from "react";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { mountDemos } from "./kit-preview-root.mjs";

// The default light theme, as the docs site renders the demos.
const theme = createTheme();
export const mount = (demos) => mountDemos(demos, ({ children }) => h(ThemeProvider, { theme }, children));
