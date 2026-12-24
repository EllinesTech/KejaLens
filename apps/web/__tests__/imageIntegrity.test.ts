import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';

const webRoot = process.cwd();
const publicRoot = join(webRoot, 'public');

/** Recursively collect source files whose contents may reference public assets. */
function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectSourceFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

const sourceRoots = ['app', 'components', 'lib'].map((dir) => join(webRoot, dir));
const sourceFiles = sourceRoots.flatMap((root) => collectSourceFiles(root));

/** Every local asset path referenced as a plain string literal in app/components/lib. */
function referencedPublicPaths(source: string): string[] {
  const paths = new Set<string>();
  const pattern = /['"`](\/(?:images|brand)\/[^'"`\s)]+)['"`]/g;
  for (const match of source.matchAll(pattern)) paths.add(match[1]);
  return [...paths];
}

const allReferences = sourceFiles.flatMap((file) =>
  referencedPublicPaths(readFileSync(file, 'utf8')),
);

describe('public asset integrity', () => {
  it('references at least one local image path', () => {
    expect(allReferences.length).toBeGreaterThan(0);
  });

  it('every referenced /images and /brand path exists under public/', () => {
    for (const publicPath of allReferences) {
      const onDisk = join(publicRoot, publicPath);
      expect(existsSync(onDisk), publicPath).toBe(true);
      expect(statSync(onDisk).isFile(), publicPath).toBe(true);
    }
  });

  it('builds asset paths only through string literals, never dynamic templates', () => {
    for (const file of sourceFiles) {
      const source = readFileSync(file, 'utf8');
      expect(source.includes('`/images/'), file).toBe(false);
      expect(source.includes('`/brand/'), file).toBe(false);
    }
  });

  it('keeps the homepage free of remote Unsplash URLs', () => {
    const homepage = readFileSync(join(webRoot, 'app/page.tsx'), 'utf8');
    expect(homepage.includes('images.unsplash.com')).toBe(false);
  });
});
