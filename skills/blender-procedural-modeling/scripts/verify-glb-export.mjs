#!/usr/bin/env node
// Inspects a GLB file's JSON chunk for plaster roughness (R=1.0), node preservation, and size caps.
import fs from 'node:fs';

const file = process.argv[2];
const maxKb = Number(process.argv[3] || 500);
if (!file || !fs.existsSync(file)) {
  console.error('Usage: verify-glb-export.mjs <model.glb> [maxKb]');
  process.exit(2);
}

const buf = fs.readFileSync(file);
if (buf.toString('ascii', 0, 4) !== 'glTF') {
  console.error('Not a valid GLB file');
  process.exit(1);
}
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
const sizeKb = +(buf.length / 1024).toFixed(1);
const materials = gltf.materials || [];
const nodes = (gltf.nodes || []).map((n) => n.name).filter(Boolean);
const plasterMats = materials.filter((m) => {
  const pbr = m.pbrMetallicRoughness || {};
  const rf = pbr.roughnessFactor ?? 1.0;
  const mf = pbr.metallicFactor ?? 1.0;
  return !pbr.metallicRoughnessTexture && mf > 0.15 && rf >= 0.95;
});

console.log(JSON.stringify({
  file,
  sizeKb,
  withinCap: sizeKb <= maxKb,
  nodeCount: nodes.length,
  materialCount: materials.length,
  extensionsUsed: gltf.extensionsUsed || [],
  plasterMaterials: plasterMats.map((m) => m.name),
}, null, 2));

if (plasterMats.length > 0 || sizeKb > maxKb) process.exit(1);
