import { createElement as h } from "react";
import { PrimeReactProvider } from "primereact/api";
import { mountDemos } from "./kit-preview-root.mjs";

export const mount = (demos) => mountDemos(demos, ({ children }) => h(PrimeReactProvider, null, children));
