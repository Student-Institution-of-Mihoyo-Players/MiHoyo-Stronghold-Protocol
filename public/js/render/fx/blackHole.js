// The event supplies a fixed world-space centre and its lifetime in battle seconds.
import { clamp } from './limits.js';

const TAU = 2 * Math.PI;
const MAX_FIELDS = 12;

function arc(g, rx, ry, tilt, start, span, bend = 0) {
  const sinTilt = Math.sin(tilt);
  const cosTilt = Math.cos(tilt);
  const steps = Math.ceil(span * 8);
  for (let i = 0; i <= steps; i++) {
    const a = start + span * i / steps;
    const x = rx * Math.cos(a);
    const y = ry * Math.sin(a) + bend * Math.sin(Math.PI * i / steps);
    const px = x * cosTilt - y * sinTilt;
    const py = x * sinTilt + y * cosTilt;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
}

function drawDisk(g, t, radius) {
  const tilt = -0.27;
  const horizon = 0.31 * radius;
  // Bent light from the rear half of the disk appears as a faint arc above the horizon.
  g.lineStyle(0.025 * radius, 0x985cff, 0.24);
  arc(g, 0.78 * radius, 0.23 * radius, tilt, Math.PI, Math.PI, -0.22 * radius);
  g.lineStyle(0.012 * radius, 0xffc7a0, 0.48);
  arc(g, 0.56 * radius, 0.17 * radius, tilt, Math.PI, Math.PI, -0.23 * radius);

  g.lineStyle(0.045 * radius, 0x7f3be8, 0.29);
  g.drawCircle(0, 0, horizon + 0.018 * radius);
  g.lineStyle(0.018 * radius, 0xc995ff, 0.88);
  g.beginFill(0x080510).drawCircle(0, 0, horizon).endFill();

  // The foreground crosses the silhouette. Hot inner bands rotate faster than the outer debris.
  for (let i = 0; i < 5; i++) {
    const r = radius * (0.39 + 0.13 * i);
    const hot = i < 2;
    g.lineStyle((hot ? 0.04 : 0.022) * radius, hot ? 0xffa45e : 0x8848d8, hot ? 0.65 : 0.38);
    arc(g, r, r * 0.25, tilt, 0, Math.PI);
    g.lineStyle(0.024 * radius, hot ? 0xffe0ad : 0xcd9bff, hot ? 0.95 : 0.62);
    arc(g, r, r * 0.25, tilt, (t * (3.4 - i * 0.47) + i * 2.4) % TAU, 0.47 + i * 0.1);
  }
}

export class BlackHoles {
  constructor(ctx) {
    this.ctx = ctx;
    this.fields = [];
    this.p = { x: 0, y: 0, s: 0, depth: 0 };
    this.q = { x: 0, y: 0, s: 0, depth: 0 };
  }

  spawn(x, y, z, radius, duration) {
    if (!(duration > 0 && radius > 0)) return;
    const { P, layers } = this.ctx;
    const disc = new P.Graphics();
    const range = new P.Graphics();
    layers.fxNormal.addChild(disc);
    layers.groundFx.addChild(range);
    this.fields.push({ x, y, z, radius, duration, t: 0, disc, range });
    if (this.fields.length > MAX_FIELDS) this.destroyField(this.fields.shift());
  }

  update(dt) {
    if (!this.fields.length) return;
    const cam = this.ctx.cam();
    const { p, q } = this;
    let count = 0;
    for (const field of this.fields) {
      field.t += dt;
      const remaining = field.duration - field.t;
      if (remaining <= 0) { this.destroyField(field); continue; }
      this.fields[count++] = field;
      const alpha = Math.min(1, remaining / 0.4, 0.3 + field.t / 0.28);
      const { x, y, z, radius, disc, range } = field;
      cam.project(x, y, z + 0.03, p);
      cam.project(x, y + radius, z + 0.03, q);
      range.position.set(p.x, p.y);
      range.alpha = alpha;
      range.clear().lineStyle(1.5, 0xd5acff, 0.63).beginFill(0x5d2e8f, 0.12)
        .drawEllipse(0, 0, radius * p.s, Math.max(1, p.y - q.y)).endFill();

      // Lift the billboard above the target and its health bar. The ground ring stays on the actual cast point.
      disc.position.set(p.x, p.y - 1.6 * p.s);
      disc.alpha = alpha;
      disc.clear();
      drawDisk(disc, field.t, p.s * clamp(radius * 0.75, 0.45, 1.35) * Math.min(1, 0.55 + field.t * 1.8));
    }
    this.fields.length = count;
  }

  destroyField({ disc, range }) {
    disc.destroy();
    range.destroy();
  }

  clear() {
    for (const field of this.fields) this.destroyField(field);
    this.fields.length = 0;
  }
}
