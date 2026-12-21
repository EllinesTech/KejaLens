// open-next.config.ts — configuration for @opennextjs/cloudflare builds.
import { defineCloudflareConfig } from '@opennextjs/cloudflare';

export default defineCloudflareConfig({
  // Caching is left disabled (dummy incremental cache) so no R2 bucket or
  // service binding is required to deploy. To enable ISR caching later, see
  // https://opennext.js.org/cloudflare/caching
});
