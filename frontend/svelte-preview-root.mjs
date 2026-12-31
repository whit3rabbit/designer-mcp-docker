import { mount as mountSvelte } from "svelte";

function reportHeightSoon() {
  let last = 0;
  const report = () => {
    try {
      const root = document.getElementById("preview-root");
      const height = Math.ceil(
        Math.max(
          root ? root.getBoundingClientRect().height : 0,
          document.body ? document.body.scrollHeight : 0,
        ),
      );
      if (height && height !== last) {
        last = height;
        window.parent.postMessage({ source: "design-preview", type: "height", height }, "*");
      }
    } catch {
      // Best-effort height reporting inside sandboxed iframe.
    }
  };
  const observer = new ResizeObserver(report);
  observer.observe(document.body);
  report();
}

/** Mount Svelte 5 / Bits UI demos into #preview-root. */
export function mount(demos) {
  const root = document.querySelector("#preview-root");
  if (!root) return;
  const only = new URLSearchParams(location.search).get("demo");
  const shown = only ? demos.filter((d) => d.id === only) : demos;

  const container = document.createElement("div");
  container.className = "kit-demos";
  root.replaceChildren(container);

  for (const { id, title, Demo } of shown) {
    const section = document.createElement("section");
    section.id = `demo-${id}`;
    section.className = "kit-demo";

    const heading = document.createElement("h2");
    heading.textContent = title;

    const body = document.createElement("div");
    body.className = "kit-demo-body";

    section.append(heading, body);
    container.append(section);

    try {
      mountSvelte(Demo, { target: body });
    } catch {
      const err = document.createElement("p");
      err.setAttribute("role", "alert");
      err.className = "kit-demo-error";
      err.textContent = "This demo could not render offline. Its source is on the item page.";
      body.replaceChildren(err);
    }
  }

  document.documentElement.dataset.preview = "ready";
  reportHeightSoon();
}
