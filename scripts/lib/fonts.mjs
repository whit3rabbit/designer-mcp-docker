/**
 * fonts.mjs: the @fontsource families baked into fonts/fonts.css by
 * frontend/build.mjs (one per @fontsource dependency in frontend/package.json).
 * Shared by /components/fonts and design_resolve (designer:font:<slug>), so a
 * slug always resolves to the exact family name the CSS declares.
 */

export const BAKED_FONTS = [
  { family: "Inter", category: "Sans-serif", variable: true, desc: "Clean neo-grotesque UI typeface built for high-legibility screens." },
  { family: "Geist", category: "Sans-serif", variable: true, desc: "Swiss-inspired grotesque from Vercel, tuned for developer tools and dashboards." },
  { family: "DM Sans", category: "Sans-serif", variable: true, desc: "Low-contrast geometric sans for compact product UI and marketing pages." },
  { family: "Plus Jakarta Sans", category: "Sans-serif", variable: true, desc: "Rounded modern geometric sans with open counters for friendly SaaS brands." },
  { family: "Space Grotesk", category: "Sans-serif", variable: true, desc: "Proportional grotesque derived from Space Mono, with quirky technical details." },
  { family: "IBM Plex Sans", category: "Sans-serif", variable: true, desc: "Corporate grotesque with engineered details, pairs with Plex Mono." },
  { family: "Archivo", category: "Sans-serif", variable: true, desc: "Grotesque sans-serif built for bold headlines and modernist grids." },
  { family: "Manrope", category: "Sans-serif", variable: true, desc: "Modern geometric sans-serif with crisp tabular figures." },
  { family: "Figtree", category: "Sans-serif", variable: true, desc: "Friendly, clean geometric sans for SaaS interfaces." },
  { family: "Google Sans Flex", category: "Sans-serif", variable: true, desc: "Optical-size variable geometric sans-serif." },
  { family: "Barlow", category: "Sans-serif", variable: false, desc: "Slightly rounded low-contrast grotesque inspired by California signage." },
  { family: "Lora", category: "Serif", variable: true, desc: "Well-balanced contemporary editorial serif with calligraphic roots." },
  { family: "Source Serif 4", category: "Serif", variable: true, desc: "Transitional editorial serif optimized for long-form reading." },
  { family: "Fraunces", category: "Serif", variable: true, desc: "Soft-serifed Old Style display face with a wonky, warm personality." },
  { family: "Playfair Display", category: "Serif", variable: true, desc: "High-contrast transitional serif for elegant editorial headlines." },
  { family: "Instrument Serif", category: "Serif", variable: false, desc: "Condensed display serif with a contemporary editorial feel (400 and italic)." },
  { family: "Cormorant Garamond", category: "Serif", variable: true, desc: "High-contrast display serif for luxury and editorial hero titles." },
  { family: "Geist Mono", category: "Monospace", variable: true, desc: "Monospace companion to Geist for code, terminals and data." },
  { family: "JetBrains Mono", category: "Monospace", variable: true, desc: "Developer monospace with tall x-height and code ligatures." },
  { family: "IBM Plex Mono", category: "Monospace", variable: false, desc: "Plex family monospace for code blocks and technical labels." },
  { family: "Bricolage Grotesque", category: "Display", variable: true, desc: "Expressive variable grotesque with ink traps for punchy headlines." },
  { family: "Barlow Condensed", category: "Display", variable: false, desc: "Condensed industrial display variant of Barlow." },
  { family: "Caprasimo", category: "Display", variable: false, desc: "Expressive high-contrast soft display serif for posters and heroes." },
].map((f) => ({ ...f, slug: fontSlug(f.family) }));

export function fontSlug(family) {
  return family.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/** CSS generic family to fall back to for a category. */
export function fontFallback(category) {
  return category === "Monospace" ? "monospace" : category === "Serif" ? "serif" : "sans-serif";
}

export function bakedFont(slug) {
  return BAKED_FONTS.find((f) => f.slug === slug) || null;
}
