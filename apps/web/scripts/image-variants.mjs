#!/usr/bin/env node
// Derives the smaller image variants the site serves through `srcset` from the full-size originals in
// public/. Rerun after replacing an original (`pnpm images`); outputs are committed like the originals.
import sharp from 'sharp';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pub = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
const p = (...parts) => path.join(pub, ...parts);
const VARIANT = /-\d+\.(webp|avif|jpg)$/;

async function write(input, output, width, format) {
  let img = sharp(input).resize({ width, withoutEnlargement: true });
  if (format === 'webp') img = img.webp({ quality: 80, effort: 6 });
  if (format === 'avif') img = img.avif({ quality: 55, effort: 6 });
  if (format === 'jpg') img = img.jpeg({ quality: 78, mozjpeg: true });
  await img.toFile(output);
  console.info(`${path.relative(pub, output).padEnd(52)} ${(statSync(output).size / 1024).toFixed(1)} KiB`);
}

// The raccoon-in-keyhole mark is shown at most ~48 px tall; 96 px covers 2× screens.
await sharp(p('logo.png')).resize({ height: 96 }).webp({ quality: 90, effort: 6 }).toFile(p('brand/logo-mark.webp'));
console.info('brand/logo-mark.webp');
await write(p('brand/mascot.webp'), p('brand/mascot-240.webp'), 240, 'webp');
await write(p('brand/neon-wallpaper.webp'), p('brand/neon-wallpaper-480.webp'), 480, 'webp');
await write(p('brand/neon-wallpaper.webp'), p('brand/neon-wallpaper-760.webp'), 760, 'webp');
await write(p('hardware/attractap.webp'), p('hardware/attractap-600.webp'), 600, 'webp');

// Hero film posters: phones get a smaller portrait poster, laptops a smaller landscape one.
for (const file of readdirSync(p('hero-film'))) {
  const match = file.match(/^poster-(portrait|landscape)(\.de)?\.(avif|webp|jpg)$/);
  if (!match) continue;
  const [, shape, de = '', format] = match;
  const width = shape === 'portrait' ? 720 : 1280;
  await write(p('hero-film', file), p('hero-film', `poster-${shape}${de}-${width}.${format}`), width, format);
}

// Desktop screenshots are 2000 px wide for 2× screens; most frames are ~600 px, so add a 1000 px one.
function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (entry.endsWith('.webp') && !entry.startsWith('mobile-') && !VARIANT.test(entry)) yield full;
  }
}
for (const file of walk(p('screenshots'))) await write(file, file.replace(/\.webp$/, '-1000.webp'), 1000, 'webp');
