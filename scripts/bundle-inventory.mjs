import { mkdirSync, writeFileSync } from 'node:fs';

/** Output chunk module records, not a string search in minified JS. Evidence only. */
export function bundleInventory(platform) {
  let sequence = 0;
  return {
    name: 'electro-bundle-inventory',
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((item) => item.type === 'chunk');
      const records = chunks.map((chunk) => ({ file: chunk.fileName, packages: [...new Set(Object.keys(chunk.modules).flatMap((id) => {
        const match = id.replaceAll('\\', '/').match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
        return match ? [match[1]] : [];
      }))].sort() }));
      mkdirSync('.release-work', { recursive: true });
      writeFileSync(`.release-work/${platform}-${++sequence}-inventory.json`, JSON.stringify(records, null, 2));
    },
  };
}
