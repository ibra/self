import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import { postDefaults } from "./src/lib/post-defaults.mjs";

// https://astro.build/config
export default defineConfig({
  site: "https://ibra.pk",
  markdown: {
    processor: unified({ remarkPlugins: [postDefaults] }),
  },
});
