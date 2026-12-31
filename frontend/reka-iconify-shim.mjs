import { defineComponent, h } from "vue";

// Offline shim for `@iconify/vue`: renders crisp inline SVGs for every icon
// referenced by Reka UI's upstream demos with zero outbound HTTP calls.
const PATHS = {
  "radix-icons:chevron-down": '<path d="M3.135 6.158a.5.5 0 0 1 .707-.023L7.5 9.565l3.658-3.43a.5.5 0 0 1 .684.73l-4 3.75a.5.5 0 0 1-.684 0l-4-3.75a.5.5 0 0 1-.023-.707Z" fill="currentColor"/>',
  "radix-icons:chevron-up": '<path d="M3.135 8.842a.5.5 0 0 0 .707.023L7.5 5.435l3.658 3.43a.5.5 0 0 0 .684-.73l-4-3.75a.5.5 0 0 0-.684 0l-4 3.75a.5.5 0 0 0-.023.707Z" fill="currentColor"/>',
  "radix-icons:chevron-left": '<path d="M8.842 3.135a.5.5 0 0 1 .023.707L5.435 7.5l3.43 3.658a.5.5 0 0 1-.73.684l-3.75-4a.5.5 0 0 1 0-.684l3.75-4a.5.5 0 0 1 .707-.023Z" fill="currentColor"/>',
  "radix-icons:chevron-right": '<path d="M6.158 3.135a.5.5 0 0 1 .707-.023l3.75 4a.5.5 0 0 1 0 .684l-3.75 4a.5.5 0 1 1-.73-.684L9.565 7.5 6.135 3.842a.5.5 0 0 1 .023-.707Z" fill="currentColor"/>',
  "radix-icons:double-arrow-left": '<path d="M7.854 3.146a.5.5 0 0 1 0 .708L4.207 7.5l3.647 3.646a.5.5 0 0 1-.708.708l-4-4a.5.5 0 0 1 0-.708l4-4a.5.5 0 0 1 .708 0Zm4 0a.5.5 0 0 1 0 .708L8.207 7.5l3.647 3.646a.5.5 0 0 1-.708.708l-4-4a.5.5 0 0 1 0-.708l4-4a.5.5 0 0 1 .708 0Z" fill="currentColor"/>',
  "radix-icons:double-arrow-right": '<path d="M3.146 3.146a.5.5 0 0 1 .708 0l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L6.793 7.5 3.146 3.854a.5.5 0 0 1 0-.708Zm4 0a.5.5 0 0 1 .708 0l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L10.793 7.5 7.146 3.854a.5.5 0 0 1 0-.708Z" fill="currentColor"/>',
  "radix-icons:caret-down": '<path d="M4.182 6.182a.45.45 0 0 1 .636 0L7.5 8.864l2.682-2.682a.45.45 0 0 1 .636.636l-3 3a.45.45 0 0 1-.636 0l-3-3a.45.45 0 0 1 0-.636Z" fill="currentColor"/>',
  "radix-icons:check": '<path d="M11.467 3.727a.6.6 0 0 1 .083.844l-5.04 6.2a.6.6 0 0 1-.905.03l-2.65-2.8a.6.6 0 1 1 .872-.824l2.183 2.307 4.613-5.674a.6.6 0 0 1 .844-.083Z" fill="currentColor"/>',
  "radix-icons:cross-2": '<path d="M11.782 4.032a.575.575 0 1 0-.813-.814L7.5 6.687 4.032 3.218a.575.575 0 0 0-.814.814L6.687 7.5l-3.469 3.468a.575.575 0 0 0 .814.814L7.5 8.313l3.469 3.469a.575.575 0 0 0 .813-.814L8.313 7.5l3.469-3.468Z" fill="currentColor"/>',
  "radix-icons:plus": '<path d="M8 2.75a.5.5 0 0 0-1 0V7H2.75a.5.5 0 0 0 0 1H7v4.25a.5.5 0 0 0 1 0V8h4.25a.5.5 0 0 0 0-1H8V2.75Z" fill="currentColor"/>',
  "radix-icons:minus": '<path d="M2.75 7.5a.5.5 0 0 1 .5-.5h8.5a.5.5 0 0 1 0 1h-8.5a.5.5 0 0 1-.5-.5Z" fill="currentColor"/>',
  "radix-icons:dot-filled": '<circle cx="7.5" cy="7.5" r="2.75" fill="currentColor"/>',
  "radix-icons:hamburger-menu": '<path d="M2 3.75a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1h-10a.5.5 0 0 1-.5-.5Zm0 3.75a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1h-10a.5.5 0 0 1-.5-.5Zm0 3.75a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1h-10a.5.5 0 0 1-.5-.5Z" fill="currentColor"/>',
  "radix-icons:row-spacing": '<path d="M2.5 2a.5.5 0 0 0 0 1h10a.5.5 0 0 0 0-1h-10Zm0 10a.5.5 0 0 0 0 1h10a.5.5 0 0 0 0-1h-10Zm5-8L5.3 6.2a.45.45 0 0 0 .64.64L7.5 5.28l1.56 1.56a.45.45 0 1 0 .64-.64L7.5 4Zm0 7L5.3 8.8a.45.45 0 1 1 .64-.64L7.5 9.72l1.56-1.56a.45.45 0 0 1 .64.64L7.5 11Z" fill="currentColor"/>',
  "radix-icons:mixer-horizontal": '<path d="M2 4.5h3.5m2.5 0h5M5.5 4.5a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 0 0-2.5 0ZM2 10.5h6.5m2.5 0H13M8.5 10.5a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 0 0-2.5 0Z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/>',
  "radix-icons:calendar": '<path d="M4.5 1.5v2m6-2v2M2.5 5.5h10M3 3h9a1 1 0 0 1 1 1v8.5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/>',
  "radix-icons:home": '<path d="M7.5 2 2 6.6V13a.8.8 0 0 0 .8.8H6V9.5h3v4.3h3.2a.8.8 0 0 0 .8-.8V6.6L7.5 2Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="none"/>',
  "radix-icons:archive": '<path d="M2 3.2h11v2.6H2V3.2Zm1 2.6v6.7a.8.8 0 0 0 .8.8h7.4a.8.8 0 0 0 .8-.8V5.8M5.8 8.5h3.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/>',
  "radix-icons:font-bold": '<path d="M4.5 3h3.8a2.2 2.2 0 0 1 0 4.4H4.5V3Zm0 4.4h4.2a2.3 2.3 0 0 1 0 4.6H4.5V7.4Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" fill="none"/>',
  "radix-icons:font-italic": '<path d="M6.2 3h4.3M4.5 12h4.3M8.6 3 6.4 12" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
  "radix-icons:strikethrough": '<path d="M2.5 7.5h10M9.8 4.6C9.5 3.7 8.6 3.2 7.5 3.2c-1.3 0-2.2.7-2.2 1.7 0 2 4.7 1.2 4.7 3.7 0 1.2-1 2.2-2.6 2.2-1.3 0-2.2-.6-2.5-1.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/>',
  "radix-icons:text-align-left": '<path d="M2.5 4h10M2.5 7.5h7M2.5 11h10" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
  "radix-icons:text-align-center": '<path d="M2.5 4h10M4 7.5h7M2.5 11h10" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
  "radix-icons:text-align-right": '<path d="M2.5 4h10M5.5 7.5h7M2.5 11h10" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
  "lucide:x": '<path d="M11.5 3.5 3.5 11.5M3.5 3.5l8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
  "lucide:file": '<path d="M4 2h5l3 3v8H4V2Zm5 0v3h3" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="none"/>',
  "lucide:folder": '<path d="M2 4a1 1 0 0 1 1-1h3l1.3 1.5H12a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="none"/>',
  "lucide:folder-open": '<path d="M2 5a1 1 0 0 1 1-1h2.8l1.2 1.5h4.5a1 1 0 0 1 1 1V8H4.2L2 12.5V5Zm2.2 3H13l-1.5 4.5H2.5L4.2 8Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="none"/>',
  "material-symbols:star-rounded": '<path d="M7.5 1.8 9.2 5.3l3.9.6-2.8 2.7.7 3.9-3.5-1.8-3.5 1.8.7-3.9-2.8-2.7 3.9-.6 1.7-3.5Z" fill="currentColor"/>',
  "vscode-icons:file-type-vue": '<path d="M1.5 3h3l3 5.2L10.5 3h3L7.5 13 1.5 3Z" fill="#41B883"/><path d="M4.2 3h2.1L7.5 5.1 8.7 3h2.1L7.5 8.7 4.2 3Z" fill="#35495E"/>',
  "vscode-icons:file-type-typescript": '<rect x="2" y="2" width="11" height="11" rx="1.5" fill="#3178C6"/><path d="M4.2 6.8h3.4M5.9 6.8v4.4M8.7 10.6c.4.4.9.6 1.5.6.8 0 1.3-.4 1.3-1 0-.6-.4-.9-1.2-1.1l-.5-.2c-.6-.2-.9-.5-.9-1 0-.6.5-1.1 1.3-1.1.5 0 .9.1 1.2.4" stroke="#fff" stroke-width="1" stroke-linecap="round" fill="none"/>',
  "vscode-icons:file-type-nuxt": '<path d="M6.4 11.8H2.2L6.2 4.8l2 3.5-1.8 3.5Zm2.1 0h4.3L9.4 5.9 6.4 11.8h2.1Z" fill="#00DC82"/>',
};

const FALLBACK = '<circle cx="7.5" cy="7.5" r="4.5" stroke="currentColor" stroke-width="1.3" fill="none"/>';

export const Icon = defineComponent({
  name: "OfflineIconifyIcon",
  inheritAttrs: false,
  props: {
    icon: { type: String, required: true },
    width: { type: [String, Number], default: "1em" },
    height: { type: [String, Number], default: "1em" },
  },
  setup(props, { attrs }) {
    return () =>
      h("svg", {
        ...attrs,
        viewBox: "0 0 15 15",
        width: props.width,
        height: props.height,
        "aria-hidden": "true",
        style: [{ display: "inline-block", verticalAlign: "middle", flexShrink: 0 }, attrs.style],
        innerHTML: PATHS[props.icon] || FALLBACK,
      });
  },
});
