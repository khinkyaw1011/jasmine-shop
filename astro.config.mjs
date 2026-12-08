// @ts-check
import { defineConfig } from "astro/config";
import wix from "@wix/astro";
import wixPages from "@wix/astro-pages";
import react from "@astrojs/react";
import wixHostingAdapter from "@wix/astro-wix-hosting-adapter";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  output: "server",
  adapter: wixHostingAdapter(),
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
