// Cleans the image-to-3D bottle mesh and writes a compact binary the scene loads.
// Input:  assets-in/frasco-hunyuan.glb (generated with Hunyuan3D-2.1 from a product photo; not committed)
// Output: public/models/cosmic-body.bin  →  [u32 vertexCount][u32 indexCount][f32 xyz…][u32 idx…]
// Usage:  node scripts/prepare-bottle.mjs [targetTriangles=24000]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { MeshoptSimplifier } from "meshoptimizer";

const SRC = "assets-in/frasco-hunyuan.glb";
const OUT = "public/models/cosmic-body.bin";
const TARGET_TRIS = Number(process.argv[2] ?? 24000);

/* ---------- read GLB (single mesh, single primitive) ---------- */
const glb = readFileSync(SRC);
if (glb.toString("ascii", 0, 4) !== "glTF") throw new Error("not a GLB");
const jsonLen = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString());
const binStart = 20 + jsonLen + 8;
const bin = glb.subarray(binStart);

function accessor(i) {
  const a = json.accessors[i];
  const v = json.bufferViews[a.bufferView];
  const off = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const comps = { SCALAR: 1, VEC3: 3 }[a.type];
  const n = a.count * comps;
  const buf = bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + n * (a.componentType === 5126 || a.componentType === 5125 ? 4 : 2));
  if (a.componentType === 5126) return new Float32Array(buf);
  if (a.componentType === 5125) return new Uint32Array(buf);
  if (a.componentType === 5123) return Uint32Array.from(new Uint16Array(buf));
  throw new Error("unsupported componentType " + a.componentType);
}
const prim = json.meshes[0].primitives[0];
let pos = accessor(prim.attributes.POSITION);
let idx = accessor(prim.indices);
// apply the node transform if there is one (rotation/scale only matter for orientation)
const node = json.nodes.find((n) => n.mesh === 0) ?? {};
if (node.matrix || node.rotation || node.scale) console.warn("node transform present — check orientation", node);

/* ---------- drop the generator's floor slab and the spray neck ---------- */
// The generator adds a thin square slab under the object; the spray neck is hidden by our sphere cap.
{
  let minY = Infinity;
  for (let i = 1; i < pos.length; i += 3) minY = Math.min(minY, pos[i]);
    const r = (v) => Math.hypot(pos[v * 3], pos[v * 3 + 2]);
  const y = (v) => pos[v * 3 + 1];
  let neckY = Infinity; // first height above the shoulder where the section narrows to the neck
  const bins = new Map();
  for (let v = 0; v < pos.length / 3; v++) if (r(v) < 0.4) { const k = Math.floor((y(v) - minY) / 0.01); bins.set(k, Math.max(bins.get(k) ?? 0, r(v))); }
  const top = Math.max(...bins.keys());
  for (let k = Math.floor(top * 0.6); k <= top; k++) if ((bins.get(k) ?? 1) < 0.062) { neckY = minY + k * 0.01; break; }
  const out = [];
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [idx[t], idx[t + 1], idx[t + 2]];
    if (tri.some((v) => r(v) > 0.2)) continue; // outer slab
    out.push(...tri);
  }
  // Flatten instead of cutting, so the surface stays closed: below the foot line everything is pressed
  // onto one plane inside the foot radius; above the neck line the same, inside the neck radius.
  const FOOT = minY + 0.04;
  const radiusAt = (h, band = 0.006) => { let m = 0; for (let v = 0; v < pos.length / 3; v++) if (Math.abs(y(v) - h) < band && r(v) < 0.2) m = Math.max(m, r(v)); return m; };
  const rFoot = radiusAt(FOOT + 0.004) * 0.985;
  const rNeck = radiusAt(neckY - 0.004);
  for (let v = 0; v < pos.length / 3; v++) {
    const yy = y(v), rr = r(v);
    const clampTo = (h, rmax) => { pos[v * 3 + 1] = h; if (rr > rmax) { pos[v * 3] *= rmax / rr; pos[v * 3 + 2] *= rmax / rr; } };
    if (yy < FOOT) clampTo(FOOT, rFoot);
    else if (yy > neckY) clampTo(neckY, rNeck);
  }
  console.log('foot r', rFoot.toFixed(3), 'neck r', rNeck.toFixed(3));
  console.log('slab/neck removed:', (idx.length - out.length) / 3, 'triangles; neck cut at', (neckY - minY).toFixed(3));
  idx = Uint32Array.from(out);
}

/* ---------- weld + keep the largest connected component ---------- */
const vCount = pos.length / 3;
const parent = new Int32Array(vCount).map((_, i) => i);
const find = (x) => {
  while (parent[x] !== x) x = parent[x] = parent[parent[x]];
  return x;
};
// weld coincident vertices first so seams don't split components
const key = (i) => `${Math.round(pos[i * 3] * 1e4)},${Math.round(pos[i * 3 + 1] * 1e4)},${Math.round(pos[i * 3 + 2] * 1e4)}`;
const seen = new Map();
const remap = new Uint32Array(vCount);
for (let i = 0; i < vCount; i++) {
  const k = key(i);
  if (seen.has(k)) remap[i] = seen.get(k);
  else seen.set(k, (remap[i] = i));
}
for (let t = 0; t < idx.length; t += 3) {
  const a = find(remap[idx[t]]), b = find(remap[idx[t + 1]]), c = find(remap[idx[t + 2]]);
  parent[b] = a;
  parent[find(c)] = find(a);
}
const size = new Map();
for (let t = 0; t < idx.length; t++) {
  const r = find(remap[idx[t]]);
  size.set(r, (size.get(r) ?? 0) + 1);
}
const comps = [...size.entries()].sort((a, b) => b[1] - a[1]);
console.log("components (index refs):", comps.slice(0, 5).map((c) => c[1]).join(", "));
const keep = comps[0][0];
const kept = [];
for (let t = 0; t < idx.length; t += 3) if (find(remap[idx[t]]) === keep) kept.push(remap[idx[t]], remap[idx[t + 1]], remap[idx[t + 2]]);
idx = Uint32Array.from(kept);

/* ---------- close open boundaries (disabled: flattening keeps the mesh closed) ---------- */
if (process.env.CAP) {
  const edges = new Map();
  for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = idx[t + e], b = idx[t + ((e + 1) % 3)];
    const k = a + ',' + b, rk = b + ',' + a;
    if (edges.has(rk)) edges.delete(rk); else edges.set(k, [a, b]);
  }
  // remaining directed edges are the boundary; chain them into loops
  const next = new Map();
  for (const [a, b] of edges.values()) next.set(a, b);
  const visited = new Set();
  const add = [];
  const P = Array.from(pos);
  let loops = 0;
  for (const start of next.keys()) {
    if (visited.has(start)) continue;
    const loop = [];
    let v = start;
    while (v !== undefined && !visited.has(v)) { visited.add(v); loop.push(v); v = next.get(v); }
    if (loop.length < 8) continue;
    loops++;
    let cx = 0, cy = 0, cz = 0;
    for (const u of loop) { cx += P[u * 3]; cy += P[u * 3 + 1]; cz += P[u * 3 + 2]; }
    const c = P.length / 3;
    P.push(cx / loop.length, cy / loop.length, cz / loop.length);
    // flatten the rim to its mean height so the base sits flat
    for (const u of loop) P[u * 3 + 1] = cy / loop.length;
    for (let i = 0; i < loop.length; i++) add.push(loop[(i + 1) % loop.length], loop[i], c);
  }
  pos = Float32Array.from(P);
  idx = Uint32Array.from([...idx, ...add]);
  console.log('capped boundary loops:', loops);
}

/* ---------- compact vertices ---------- */
{
  const map = new Int32Array(vCount).fill(-1);
  const p = [];
  for (let t = 0; t < idx.length; t++) {
    const v = idx[t];
    if (map[v] < 0) {
      map[v] = p.length / 3;
      p.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    }
    idx[t] = map[v];
  }
  pos = Float32Array.from(p);
}

/* ---------- Taubin smoothing: removes the generator's voxel stepping without shrinking ---------- */
{
  const n = pos.length / 3;
  const nbr = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
    nbr[a].add(b).add(c); nbr[b].add(a).add(c); nbr[c].add(a).add(b);
  }
  // boundary vertices (open neck rim / base) stay put
  const edgeCount = new Map();
  for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = idx[t + e], b = idx[t + ((e + 1) % 3)];
    const k = a < b ? a * n + b : b * n + a;
    edgeCount.set(k, (edgeCount.get(k) ?? 0) + 1);
  }
  const fixed = new Uint8Array(n);
  for (const [k, c] of edgeCount) if (c === 1) { fixed[Math.floor(k / n)] = 1; fixed[k % n] = 1; }
  const step = (lambda) => {
    const next = Float32Array.from(pos);
    for (let v = 0; v < n; v++) {
      if (fixed[v] || nbr[v].size === 0) continue;
      let x = 0, y = 0, z = 0;
      for (const u of nbr[v]) { x += pos[u * 3]; y += pos[u * 3 + 1]; z += pos[u * 3 + 2]; }
      const k = nbr[v].size;
      next[v * 3] += lambda * (x / k - pos[v * 3]);
      next[v * 3 + 1] += lambda * (y / k - pos[v * 3 + 1]);
      next[v * 3 + 2] += lambda * (z / k - pos[v * 3 + 2]);
    }
    pos = next;
  };
  const ITER = Number(process.env.SMOOTH ?? 30);
  for (let i = 0; i < ITER; i++) { step(0.5); step(-0.53); }
  console.log('taubin iterations', ITER);
}

/* ---------- simplify ---------- */
await MeshoptSimplifier.ready;
const targetIndex = Math.min(idx.length, TARGET_TRIS * 3);
const [simple, err] = MeshoptSimplifier.simplify(idx, pos, 3, targetIndex, 0.002, ["LockBorder"]);
console.log(`triangles ${idx.length / 3} → ${simple.length / 3} (error ${err.toFixed(5)})`);
idx = simple;
{
  const map = new Int32Array(pos.length / 3).fill(-1);
  const p = [];
  for (let t = 0; t < idx.length; t++) {
    const v = idx[t];
    if (map[v] < 0) {
      map[v] = p.length / 3;
      p.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    }
    idx[t] = map[v];
  }
  pos = Float32Array.from(p);
}

/* ---------- normalise: base at y=0, centred on x/z, height 1 ---------- */
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) {
  min[k] = Math.min(min[k], pos[i + k]);
  max[k] = Math.max(max[k], pos[i + k]);
}
const h = max[1] - min[1];
const cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2;
for (let i = 0; i < pos.length; i += 3) {
  pos[i] = (pos[i] - cx) / h;
  pos[i + 1] = (pos[i + 1] - min[1]) / h;
  pos[i + 2] = (pos[i + 2] - cz) / h;
}
console.log("normalised size w/d per height:", ((max[0] - min[0]) / h).toFixed(3), ((max[2] - min[2]) / h).toFixed(3));

/* ---------- write ---------- */
mkdirSync("public/models", { recursive: true });
const header = new Uint32Array([pos.length / 3, idx.length]);
const out = Buffer.concat([Buffer.from(header.buffer), Buffer.from(pos.buffer), Buffer.from(Uint32Array.from(idx).buffer)]);
writeFileSync(OUT, out);
console.log(`wrote ${OUT}: ${pos.length / 3} vertices, ${idx.length / 3} triangles, ${(out.length / 1024).toFixed(0)} KB`);
