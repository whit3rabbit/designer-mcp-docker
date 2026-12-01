import { Component, createElement as h, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { useReportHeight } from "./preview-height.mjs";

// One boundary per demo: a demo that throws at runtime shows a note and the
// rest of the item's demos still render.
class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? h("p", { role: "alert", className: "kit-demo-error" }, "This demo could not render offline. Its source is on the item page.")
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
  return h("div", { className: "kit-demos" }, shown.map(({ id, title, Demo }) =>
    h("section", { key: id, id: `demo-${id}`, className: "kit-demo" },
      h("h2", null, title),
      h("div", { className: "kit-demo-body" }, h(Boundary, null, h(Demo))))));
}

/** Mount a kit's demos, optionally inside the kit's own provider. */
export function mountDemos(demos, Wrap = null) {
  const list = h(DemoList, { demos });
  createRoot(document.querySelector("#preview-root")).render(Wrap ? h(Wrap, null, list) : list);
}
