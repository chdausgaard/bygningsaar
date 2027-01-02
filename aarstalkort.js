// Where the year stands in a house on the map.
import { meter, punkt, meterPrPixel } from './faelles.js';

// Where a year has room inside the walls, and which way it must lie: in the middle of the
// longest wing, along it. fra is the zoom from which it fits.
const pladsen = new Map();
export function inde(f) {
  const gemt = pladsen.get(f.properties.id);
  if (gemt) return gemt;
  const ringe = (f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates[0])
    .map((r) => r.map((q) => { const [x, y] = meter(q); return [x, -y]; }));
  const kanter = ringe.flatMap((r) => r.slice(1).map((b, i) => [r[i], b]));
  const retning = new Map();
  for (const [a, b] of kanter) {
    const v = Math.round((((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 180) % 180) / 6) % 30;
    retning.set(v, (retning.get(v) || 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const veje = [...retning].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([v]) => (v * 6 * Math.PI) / 180);
  const xs = ringe[0].map((q) => q[0]); const ys = ringe[0].map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let bedst = { point: 0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, v: 0, frit: 1, halv: 1 };
  for (let i = 1; i < 36; i++) for (let j = 1; j < 36; j++) {
    const x = x0 + ((x1 - x0) * i) / 36; const y = y0 + ((y1 - y0) * j) / 36;
    let inden = false; let frit = Infinity;
    for (const [[ax, ay], [bx, by]] of kanter) {
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inden = !inden;
      const ux = bx - ax; const uy = by - ay;
      const t = Math.min(1, Math.max(0, (ux * (x - ax) + uy * (y - ay)) / (ux * ux + uy * uy || 1)));
      frit = Math.min(frit, Math.hypot(x - ax - t * ux, y - ay - t * uy));
    }
    if (!inden || frit < 1.5) continue;
    for (const v of veje) {
      const dx = Math.cos(v); const dy = Math.sin(v);
      let frem = Infinity; let bag = Infinity;
      for (const [[ax, ay], [bx, by]] of kanter) {
        const n = dx * (by - ay) - dy * (bx - ax);
        if (Math.abs(n) < 1e-9) continue;
        const t = ((ax - x) * (by - ay) - (ay - y) * (bx - ax)) / n;
        const u = ((ax - x) * dy - (ay - y) * dx) / n;
        if (u < 0 || u > 1) continue;
        if (t > 0) frem = Math.min(frem, t); else bag = Math.min(bag, -t);
      }
      const halv = Math.min(frem, bag);
      const point = Math.min(frit, 5) * 3 + Math.min(halv, 16);
      if (point > bedst.point) bedst = { point, x, y, v, frit, halv };
    }
  }
  let drejet = (-bedst.v * 180) / Math.PI;
  if (drejet <= -90) drejet += 180;
  const fra = Math.log2(meterPrPixel() * Math.max(7.5 / bedst.frit, 17 / bedst.halv));
  const ud = { sted: punkt([bedst.x, -bedst.y]), grader: drejet, fra };
  pladsen.set(f.properties.id, ud);
  return ud;
}
