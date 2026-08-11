import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Only the platform-independent logic is unit tested here. Screens are
    // verified by running the app; they need a React Native renderer that
    // would add far more setup than it earns on a project this size.
    include: ["lib/**/*.test.ts"],
    environment: "node",
  },
});
