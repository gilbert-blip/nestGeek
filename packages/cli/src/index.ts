#!/usr/bin/env node
import * as fs from 'fs/promises';
import * as path from 'path';

async function main() {
  const args = process.argv.slice(2);
  if (args[0] !== 'openapi' || args[1] !== 'pull') {
    console.error('Usage: nestgeek-cli openapi pull --url <baseUrl> [--out <file>]');
    process.exit(1);
  }

  let base = 'http://127.0.0.1:3000';
  let outFile = path.join(process.cwd(), 'openapi.json');

  for (let i = 2; i < args.length; i++) {
    if (args[i] === '--url' && args[i + 1]) {
      base = args[++i].replace(/\/$/, '');
    } else if (args[i] === '--out' && args[i + 1]) {
      outFile = path.resolve(args[++i]);
    }
  }

  const url = `${base}/api-json`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
    process.exit(1);
  }
  const json = await res.text();
  await fs.writeFile(outFile, json, 'utf8');
  console.log(`Wrote ${outFile}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
