// @ts-check
import { defineConfig } from "astro/config";

import preact from "@astrojs/preact";

// https://astro.build/config
export default defineConfig({
    site: "https://erik-jenkins.github.io",
    integrations: [preact()],
    markdown: {
        syntaxHighlight: false,
    },
});
