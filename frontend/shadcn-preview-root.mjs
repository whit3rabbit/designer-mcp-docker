import { Component, createElement as h, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { useReportHeight } from "./preview-height.mjs";
import { TooltipProvider } from "@/registry/radix-vega/ui/tooltip";
import { Toaster } from "@/registry/radix-vega/ui/sonner";

// ?theme=dark renders the dark palette; the docs examples carry no toggle.
try {
  if (new URLSearchParams(location.search).get("theme") === "dark") document.documentElement.classList.add("dark");
} catch {
  // Sandboxed frames may lack a usable location; light is the default.
}

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { document.documentElement.dataset.preview = "error"; }
  render() {
    return this.state.failed
      ? h("p", { role: "alert", className: "p-4 text-sm text-muted-foreground" }, "Unable to render this preview. Open the React source below.")
      : this.props.children;
  }
}

function DemoRoot({ demo }) {
  useEffect(() => { document.documentElement.dataset.preview = "ready"; }, []);
  useReportHeight();
  return h(TooltipProvider, null, h(demo), h(Toaster));
}

export function mount(demo) {
  createRoot(document.querySelector("#preview-root")).render(h(Boundary, null, h(DemoRoot, { demo })));
}
