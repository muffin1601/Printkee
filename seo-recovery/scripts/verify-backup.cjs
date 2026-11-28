// Read-only verification: never prints connection strings or product records.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { EJSON } = require('../../backend-next/node_modules/bson');
const dir = path.resolve(process.argv[2]);
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
if (manifest.format !== 'MongoDB Extended JSON v2 NDJSON') throw new Error('Unsupported backup format');
for (const entry of manifest.collections) {
  if (!/^[\w-]+$/.test(entry.name) || entry.file !== `${entry.name}.ndjson`) throw new Error('Unsafe backup path');
  const raw = fs.readFileSync(path.join(dir, entry.file));
  if (crypto.createHash('sha256').update(raw).digest('hex') !== entry.sha256) throw new Error(`Checksum mismatch: ${entry.name}`);
  const lines = raw.toString('utf8').split('\n').filter(Boolean);
  if (lines.length !== entry.count) throw new Error(`Count mismatch: ${entry.name}`);
  for (const line of lines) EJSON.parse(line, { relaxed: false });
}
console.log(JSON.stringify({ readable: true, createdAt: manifest.createdAt,
  collections: manifest.collections.map(({ name, count }) => ({ name, count })),
  documents: manifest.collections.reduce((sum, item) => sum + item.count, 0) }, null, 2));
