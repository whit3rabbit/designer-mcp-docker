/**
 * icon-packs.mjs: one description of every offline icon pack, shared by the
 * frontend build (frontend/icon-packs.mjs bakes the SVG JSON), the gallery
 * page (/components/icons) and design_resolve (designer:icon:<set>:<name>).
 * Keeping it in one place means the gallery, the baked files and the MCP
 * import hints cannot drift apart.
 *
 * Icon names are kebab-case. A non-default variant appends its suffix
 * (tabler `home-filled`, phosphor `house-fill`), which is also how each
 * upstream React package names or selects that variant.
 */

const pascal = (kebab) =>
  String(kebab).split("-").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");

export const ICON_PACKS = [
  {
    id: "lucide", name: "Lucide", pkg: "lucide", react: "lucide-react", license: "ISC",
    viewBox: "0 0 24 24", stroke: true, strokeWidth: 2,
    // Lucide renders from the vendored UMD bundle, not a baked JSON file.
    file: null,
    variants: [{ id: "outline", label: "Outline", suffix: "" }],
    jsx: (name) => ({ component: pascal(name), import: `import { ${pascal(name)} } from "lucide-react";`, tag: `<${pascal(name)} size={24} strokeWidth={2} />` }),
  },
  {
    id: "tabler", name: "Tabler", pkg: "@tabler/icons", react: "@tabler/icons-react", license: "MIT",
    viewBox: "0 0 24 24", stroke: true, strokeWidth: 2, file: "icons/tabler.json",
    variants: [{ id: "outline", label: "Outline", suffix: "" }, { id: "filled", label: "Filled", suffix: "-filled", fill: true }],
    jsx: (name) => ({ component: `Icon${pascal(name)}`, import: `import { Icon${pascal(name)} } from "@tabler/icons-react";`, tag: `<Icon${pascal(name)} size={24} stroke={2} />` }),
  },
  {
    id: "phosphor", name: "Phosphor", pkg: "@phosphor-icons/react", react: "@phosphor-icons/react", license: "MIT",
    viewBox: "0 0 256 256", stroke: false, file: "icons/phosphor.json",
    variants: [{ id: "regular", label: "Regular", suffix: "" }, { id: "fill", label: "Fill", suffix: "-fill" }],
    jsx: (name) => {
      const fill = name.endsWith("-fill");
      const c = pascal(fill ? name.slice(0, -5) : name);
      return { component: c, import: `import { ${c} } from "@phosphor-icons/react";`, tag: `<${c} size={24}${fill ? ' weight="fill"' : ""} />` };
    },
  },
  {
    id: "hugeicons", name: "Hugeicons", pkg: "@hugeicons/core-free-icons", react: "@hugeicons/react", license: "MIT",
    viewBox: "0 0 24 24", stroke: true, strokeWidth: 1.5, file: "icons/hugeicons.json",
    variants: [{ id: "stroke", label: "Stroke", suffix: "" }],
    jsx: (name) => {
      const c = `${pascal(name)}Icon`;
      return {
        component: c,
        import: `import { HugeiconsIcon } from "@hugeicons/react";\nimport { ${c} } from "@hugeicons/core-free-icons";`,
        tag: `<HugeiconsIcon icon={${c}} size={24} strokeWidth={1.5} />`,
      };
    },
  },
  {
    id: "radix", name: "Radix Icons", pkg: "@radix-ui/react-icons", react: "@radix-ui/react-icons", license: "MIT",
    viewBox: "0 0 15 15", stroke: false, file: "icons/radix.json",
    variants: [{ id: "default", label: "Default", suffix: "" }],
    jsx: (name) => ({ component: `${pascal(name)}Icon`, import: `import { ${pascal(name)}Icon } from "@radix-ui/react-icons";`, tag: `<${pascal(name)}Icon width={15} height={15} />` }),
  },
];

export function iconPack(id) {
  return ICON_PACKS.find((p) => p.id === id) || null;
}
