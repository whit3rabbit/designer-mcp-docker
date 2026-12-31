import { createApp, defineComponent, h, onBeforeUnmount, onErrorCaptured, onMounted, ref } from "vue";

// Error boundary per demo: if one demo throws at runtime, sibling demos on
// the same item page still mount and render.
const DemoBoundary = defineComponent({
  name: "RekaDemoBoundary",
  setup(_, { slots }) {
    const failed = ref(false);
    onErrorCaptured(() => {
      failed.value = true;
      return false;
    });
    return () =>
      failed.value
        ? h("p", { role: "alert", class: "kit-demo-error" }, "This demo could not render offline. Its source is on the item page.")
        : slots.default?.();
  },
});

const DemoList = defineComponent({
  name: "RekaDemoList",
  props: {
    demos: { type: Array, required: true },
  },
  setup(props) {
    let observer = null;
    onMounted(() => {
      document.documentElement.dataset.preview = "ready";
      let last = 0;
      const report = () => {
        try {
          const root = document.getElementById("preview-root");
          const height = Math.ceil(Math.max(
            root ? root.getBoundingClientRect().height : 0,
            document.body ? document.body.scrollHeight : 0,
          ));
          if (height && height !== last) {
            last = height;
            window.parent.postMessage({ source: "design-preview", type: "height", height }, "*");
          }
        } catch {
          // Framing and measurement are best effort.
        }
      };
      observer = new ResizeObserver(report);
      observer.observe(document.body);
      report();
    });
    onBeforeUnmount(() => {
      observer?.disconnect();
    });

    const only = new URLSearchParams(location.search).get("demo");
    const shown = only ? props.demos.filter((d) => d.id === only) : props.demos;

    return () =>
      h(
        "div",
        { class: "kit-demos" },
        shown.map(({ id, title, Demo }) =>
          h("section", { key: id, id: `demo-${id}`, class: "kit-demo" }, [
            h("h2", null, title),
            h("div", { class: "kit-demo-body" }, h(DemoBoundary, null, { default: () => h(Demo) })),
          ]),
        ),
      );
  },
});

export function mount(demos) {
  createApp(DemoList, { demos }).mount("#preview-root");
}
