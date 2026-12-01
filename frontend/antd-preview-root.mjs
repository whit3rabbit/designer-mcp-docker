import { Component, createElement as h, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { App as AntdApp, ConfigProvider } from "antd";
import { useReportHeight } from "./preview-height.mjs";

// One boundary per demo: a demo that throws at runtime shows a note and the
// rest of the component's demos still render.
class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? h("p", { role: "alert", className: "antd-demo-error" }, "This demo could not render offline. Its source is on the item page.")
      : this.props.children;
  }
}

function DemoList({ demos }) {
  useEffect(() => {
    document.documentElement.dataset.preview = "ready";
  }, []);
  useReportHeight();
  // ?demo=<id> narrows the page to one example (the gallery links each one).
  const only = new URLSearchParams(location.search).get("demo");
  const shown = only ? demos.filter((d) => d.id === only) : demos;
  return h("div", { className: "antd-demos" }, shown.map(({ id, title, Demo }) =>
    h("section", { key: id, id: `demo-${id}`, className: "antd-demo" },
      h("h2", null, title),
      h("div", { className: "antd-demo-body" }, h(Boundary, null, h(Demo))))));
}

// Light theme only: the upstream demos are authored on the default light token set.
export function mount(demos) {
  createRoot(document.querySelector("#preview-root")).render(
    h(ConfigProvider, null, h(AntdApp, null, h(DemoList, { demos }))),
  );
}
