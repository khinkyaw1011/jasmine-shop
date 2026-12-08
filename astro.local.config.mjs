// @ts-check
// Local dev only (`npm run dev`; `npm run dev:wix` is the Wix CLI's own dev, which needs workerd): the same site without the Wix hosting adapter.
// The adapter runs pages in Cloudflare's workerd.exe, which Windows Smart App Control blocks
// ("spawn UNKNOWN"). Builds, previews and releases keep using astro.config.mjs.
import { defineConfig } from "astro/config";
import wix from "@wix/astro";
import wixPages from "@wix/astro-pages";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",
  integrations: [wix(), wixPages(), react()],
  security: { checkOrigin: false },
  image: {
    domains: ["static.wixstatic.com"],
  },
  vite: {
    plugins: [tailwindcss()],
    // The product page lazy-loads the 3D viewer (plan 09); pre-bundle its packages so the dev server
    // doesn't reload mid-request when they are first imported (agent_instructions, Known gotchas).
    optimizeDeps: {
      include: ["three", "@react-three/fiber", "@react-three/drei", "three/examples/jsm/libs/meshopt_decoder.module.js"],
    },
  },
});
