import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: ["@storybook/addon-vitest"],
  // Not in public/, because Vite would publish it with the site.
  staticDirs: [
    { from: "../node_modules/msw/lib/mockServiceWorker.js", to: "/mockServiceWorker.js" },
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
};

export default config;
