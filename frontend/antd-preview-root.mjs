import { createElement as h } from "react";
import { App as AntdApp, ConfigProvider } from "antd";
import { mountDemos } from "./kit-preview-root.mjs";

// Light theme only: the upstream demos are authored on the default token set.
// App supplies the message/notification context several demos call into.
export const mount = (demos) => mountDemos(demos, ({ children }) => h(ConfigProvider, null, h(AntdApp, null, children)));
