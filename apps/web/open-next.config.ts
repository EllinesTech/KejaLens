import type { OpenNextConfig } from "@opennextjs/cloudflare";

const config: OpenNextConfig = {
  default: {
    override: {
      // Dummy incremental cache — R2-backed ISR is deferred.
      // See docs/OPERATIONS.md for the follow-on task.
      incrementalCache: "dummy",
      tagCache: "dummy",
      queue: "dummy",
    },
  },
  middleware: {
    external: true,
  },
};

export default config;
