/**
 * Custom Next.js image loader for Cloudflare Pages.
 *
 * Next.js with `output: 'export'` cannot run its built-in image optimisation
 * server at request time. Cloudflare Pages provides the same transforms through
 * its `/cdn-cgi/image/` edge handler instead.
 *
 * Usage: set `loader: 'custom'` and `loaderFile: './lib/image-loader.ts'` in
 * next.config.ts. Next.js calls this function whenever it generates a srcset entry.
 */

interface ImageLoaderProps {
  src: string;
  width: number;
  quality?: number;
}

export default function cloudflareImageLoader({ src, width, quality }: ImageLoaderProps): string {
  // Pass through data URIs (blur placeholders) unchanged.
  if (src.startsWith('data:')) return src;

  const q = quality ?? 75;

  // Cloudflare image resizing rewrites the response at the edge.
  // Works for both local static assets and remote URLs served via the same origin.
  return `/cdn-cgi/image/format=auto,width=${width},quality=${q}${src}`;
}
