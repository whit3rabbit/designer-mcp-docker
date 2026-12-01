import { readFile } from "node:fs/promises";
import { join } from "node:path";

// The vendored shadcn theme as Tailwind v4 css: :root and .dark custom
// properties plus the @theme inline mapping. Shared by every shadcn-style
// preview build (ReUI, and the Tailwind UI kits).
export async function shadcnThemeCss(vendor) {
  const { cssVars } = JSON.parse(await readFile(join(vendor, "theme.json"), "utf8"));
  const roles = Object.keys(cssVars.light);
  // The vendored theme predates shadcn's sidebar palette, which several
  // registries @apply. Provide the standard values.
  const sidebarRoles = ["sidebar", "sidebar-foreground", "sidebar-primary", "sidebar-primary-foreground",
    "sidebar-accent", "sidebar-accent-foreground", "sidebar-border", "sidebar-ring"];
  const sidebarVars = {
    light: "hsl(0 0% 98%)|hsl(240 5.3% 26.1%)|hsl(240 5.9% 10%)|hsl(0 0% 98%)|hsl(240 4.8% 95.9%)|hsl(240 5.9% 10%)|hsl(220 13% 91%)|hsl(217.2 91.2% 59.8%)",
    dark: "hsl(240 5.9% 10%)|hsl(240 4.8% 95.9%)|hsl(224.3 76.3% 48%)|hsl(0 0% 100%)|hsl(240 3.7% 15.9%)|hsl(240 4.8% 95.9%)|hsl(240 3.7% 15.9%)|hsl(217.2 91.2% 59.8%)",
  };
  const sidebarByRole = (theme) => sidebarRoles
    .map((name, i) => `  --${name}: ${sidebarVars[theme].split("|")[i]};`)
    .join("\n");
  const values = (theme) => Object.entries(cssVars[theme]).map(([name, value]) => `--${name}: hsl(${value});`).join("\n")
    + "\n" + sidebarByRole(theme);
  return `@custom-variant dark (&:is(.dark *));
:root { ${values("light")} --radius: .625rem; }
.dark { ${values("dark")} }
@theme inline {
  ${roles.concat(sidebarRoles).map((name) => `--color-${name}: var(--${name});`).join("\n  ")}
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}
@layer base {
  * { @apply border-border outline-ring/50; }
  body { @apply bg-background text-foreground; font-family: Inter, system-ui, sans-serif; }
}
`;
}
