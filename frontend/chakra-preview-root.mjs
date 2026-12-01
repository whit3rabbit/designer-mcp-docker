import { createElement as h } from "react";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { mountDemos } from "./kit-preview-root.mjs";

// The default system (light), as the docs render the examples.
export const mount = (demos) => mountDemos(demos, ({ children }) => h(ChakraProvider, { value: defaultSystem }, children));
