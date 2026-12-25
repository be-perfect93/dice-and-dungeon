// Spine 3.8 skeletons for the prototype (spine-canvas runtime).
// Skeleton data is embedded by assets/spine/spine_data.js so the game also runs from file://.
// Each actor draws into its own canvas, laid over a host element that used to show a flat image
// (object-fit: contain, aligned to the bottom centre), at the same size the image was shown.
(() => {
'use strict';
const loaded = {};
function loadSkeleton(name) {
  if (loaded[name]) return loaded[name];
  return loaded[name] = new Promise((resolve, reject) => {
    const files = (window.SPINE_FILES || {})[name];
    if (!files) return reject(new Error('No Spine data for ' + name));
    // one or more atlas pages (files.pages, or the single files.page)
    const names = files.pages || [files.page];
    const loadPage = file => new Promise((ok, fail) => {
      const page = new Image();
      page.onload = () => {
        const texture = new spine.canvas.CanvasTexture(page);
        // Pre-shrunk copies of the atlas page (halving steps), like the mipmaps the browser uses for <img>:
        // drawing a 1024 px page straight down to a ~50 px knight loses detail, a closer copy keeps it sharp.
        texture.mips = [page];
        // iOS WebKit (Safari, Telegram) caps total canvas memory: getContext can return null there,
        // so stop making copies rather than fail the whole skeleton.
        try {
          for (let im = page; im.width > 64 && texture.mips.length < 6;) {
            const c = document.createElement('canvas');
            c.width = Math.ceil(im.width / 2); c.height = Math.ceil(im.height / 2);
            const g = c.getContext('2d');
            if (!g) { c.width = c.height = 0; break; }
            g.imageSmoothingQuality = 'high';
            g.drawImage(im, 0, 0, c.width, c.height);
            texture.mips.push(im = c);
          }
        } catch (e) { console.warn('spine mips', name, e); }
        ok(texture);
      };
      page.onerror = () => fail(new Error('Could not load ' + page.src));
      page.src = 'assets/spine/' + name + '/' + file;
    });
    Promise.all(names.map(loadPage)).then(textures => {
      const byName = Object.fromEntries(names.map((n, i) => [n, textures[i]]));
      const atlas = new spine.TextureAtlas(files.atlas, path => byName[path] || textures[0]);
      const json = new spine.SkeletonJson(new spine.AtlasAttachmentLoader(atlas));
      const data = json.readSkeletonData(files.json);
      data.canvasTexture = textures[0];
      data.canvasTextures = textures;
      resolve(data);
    }, reject);
  });
}

// spine-canvas draws meshes triangle by triangle; each triangle's soft edge lets the background show
// through the joins (a faint grid on meshes). Draw each triangle a hair larger (this.inflate, in
// skeleton units) so neighbours overlap. The texture mapping still uses the exact vertices.
spine.canvas.SkeletonRenderer.prototype.drawTriangle = function (img, x0, y0, u0, v0, x1, y1, u1, v1, x2, y2, u2, v2) {
  // this._crop (set by drawSpecialMesh): img is a tinted crop of the page at (ox, oy); uvs scale by the page size
  const crop = this._crop && this._crop.img === img ? this._crop : null;
  const ctx = this.ctx, iw = crop ? crop.iw : img.width, ih = crop ? crop.ih : img.height, grow = this.inflate || 0;
  u0 *= iw; v0 *= ih; u1 *= iw; v1 *= ih; u2 *= iw; v2 *= ih;
  if (crop) { u0 -= crop.ox; v0 -= crop.oy; u1 -= crop.ox; v1 -= crop.oy; u2 -= crop.ox; v2 -= crop.oy; }
  const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3;
  const out = (x, y) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; return [x + dx / l * grow, y + dy / l * grow]; };
  const p0 = out(x0, y0), p1 = out(x1, y1), p2 = out(x2, y2);
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
  ctx.closePath();
  x1 -= x0; y1 -= y0; x2 -= x0; y2 -= y0;
  u1 -= u0; v1 -= v0; u2 -= u0; v2 -= v0;
  const det = 1 / (u1 * v2 - u2 * v1);
  if (!isFinite(det)) return;
  const a = (v2 * x1 - v1 * x2) * det, b = (v2 * y1 - v1 * y2) * det,
        c = (u1 * x2 - u2 * x1) * det, d = (u1 * y2 - u2 * y1) * det,
        e = x0 - a * u0 - c * v0, f = y0 - b * u0 - d * v0;
  ctx.save();
  ctx.transform(a, b, c, d, e, f);
  ctx.clip();
  ctx.drawImage(img, 0, 0);
  ctx.restore();
};

// spine-canvas ignores slot blend modes and attachment tint colours. Slots that need either (the boss
// FX: additive, tinted) are drawn here instead: additive = 'lighter', tint = a cached copy of the atlas
// page multiplied by the colour. Each region is drawn as one quad, so additive art shows no seam.
// Slots that are normal and untinted (all of the knight) still go through spine-canvas unchanged.
// Only the part of the page the slot uses is tinted, into one shared scratch canvas that is reused
// for every draw. (A cached full-page copy per colour leaked: colour timelines give a new colour each
// frame, and on iOS the canvas memory limit was hit, so later canvases, like the boss's, failed.)
let scratch = null, scratchCtx = null;
// Returns { img, ox, oy, iw, ih }: draw img at page offset (ox, oy); uvs scale by the page size iw x ih.
function tintedCrop(img, r, g, b, uvs) {
  const iw = img.width, ih = img.height;
  const key = [r, g, b].map(v => Math.round(v * 255)).join();
  if (key === '255,255,255') return { img, ox: 0, oy: 0, iw, ih };
  let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
  for (let i = 0; i < uvs.length; i += 2) {
    u0 = Math.min(u0, uvs[i]); u1 = Math.max(u1, uvs[i]);
    v0 = Math.min(v0, uvs[i + 1]); v1 = Math.max(v1, uvs[i + 1]);
  }
  const ox = Math.max(0, Math.floor(u0 * iw) - 1), oy = Math.max(0, Math.floor(v0 * ih) - 1);
  const w = Math.min(iw, Math.ceil(u1 * iw) + 1) - ox, h = Math.min(ih, Math.ceil(v1 * ih) + 1) - oy;
  if (w <= 0 || h <= 0) return { img, ox: 0, oy: 0, iw, ih };
  if (!scratch) { scratch = document.createElement('canvas'); scratchCtx = scratch.getContext('2d'); }
  if (!scratchCtx) return { img, ox: 0, oy: 0, iw, ih };          // no canvas memory: draw untinted
  if (scratch.width < w || scratch.height < h) {
    scratch.width = Math.max(scratch.width, w); scratch.height = Math.max(scratch.height, h);
  }
  const g2 = scratchCtx;
  g2.setTransform(1, 0, 0, 1, 0, 0);
  g2.globalCompositeOperation = 'copy';
  g2.drawImage(img, ox, oy, w, h, 0, 0, w, h);
  g2.globalCompositeOperation = 'multiply';
  g2.fillStyle = `rgb(${key})`;
  g2.fillRect(0, 0, w, h);
  g2.globalCompositeOperation = 'destination-in';
  g2.drawImage(img, ox, oy, w, h, 0, 0, w, h);
  g2.globalCompositeOperation = 'source-over';
  return { img: scratch, ox, oy, iw, ih };
}
const baseDrawTriangles = spine.canvas.SkeletonRenderer.prototype.drawTriangles;
spine.canvas.SkeletonRenderer.prototype.drawTriangles = function (skeleton) {
  const order = skeleton.drawOrder;
  // Invisible slots still carry meshes during FX timelines. Skip their vertex and triangle work.
  const slots = order.filter(slot => {
    const attachment = slot.getAttachment();
    return slot.bone.active && slot.color.a > 0 && attachment && (!attachment.color || attachment.color.a > 0);
  });
  const special = slot => {
    const a = slot.getAttachment();
    if (!(a instanceof spine.RegionAttachment || a instanceof spine.MeshAttachment)) return false;
    const c = a.color;
    return slot.data.blendMode === spine.BlendMode.Additive || c.r < 1 || c.g < 1 || c.b < 1;
  };
  try {
    if (!slots.some(special)) {
      skeleton.drawOrder = slots;
      return baseDrawTriangles.call(this, skeleton);
    }
    // Draw runs of ordinary slots with spine-canvas, keeping their order relative to special slots.
    for (let i = 0; i < slots.length;) {
      const slot = slots[i];
      if (!special(slot)) {
        let j = i + 1;
        while (j < slots.length && !special(slots[j])) j++;
        skeleton.drawOrder = slots.slice(i, j);
        baseDrawTriangles.call(this, skeleton);
        i = j;
        continue;
      }
      if (slot.getAttachment() instanceof spine.MeshAttachment) this.drawSpecialMesh(slot);
      else this.drawSpecialRegion(slot);
      i++;
    }
  } finally {
    skeleton.drawOrder = order;
  }
};
spine.canvas.SkeletonRenderer.prototype.drawSpecialRegion = function (slot) {
  const a = slot.getAttachment(), sk = slot.bone.skeleton, ctx = this.ctx;
  const alpha = sk.color.a * slot.color.a * a.color.a;
  if (alpha <= 0) return;
  const v = this.computeRegionVertices(slot, a, false);
  const uvs = [0, 1, 2, 3].flatMap(k => [v[k * 8 + 6], v[k * 8 + 7]]);
  const tex = tintedCrop(a.region.texture.getImage(),
    sk.color.r * slot.color.r * a.color.r, sk.color.g * slot.color.g * a.color.g, sk.color.b * slot.color.b * a.color.b, uvs);
  const img = tex.img, iw = tex.iw, ih = tex.ih;
  const P = k => [v[k * 8], v[k * 8 + 1], v[k * 8 + 6] * iw, v[k * 8 + 7] * ih];
  const [p0, p1, p2, p3] = [P(0), P(1), P(2), P(3)];
  // affine map from texture (u,v) to screen (x,y) through corners 0, 1, 2
  const x1 = p1[0] - p0[0], y1 = p1[1] - p0[1], x2 = p2[0] - p0[0], y2 = p2[1] - p0[1];
  const u1 = p1[2] - p0[2], v1 = p1[3] - p0[3], u2 = p2[2] - p0[2], v2 = p2[3] - p0[3];
  const det = 1 / (u1 * v2 - u2 * v1);
  if (!isFinite(det)) return;
  const A = (v2 * x1 - v1 * x2) * det, B = (v2 * y1 - v1 * y2) * det,
        C = (u1 * x2 - u2 * x1) * det, D = (u1 * y2 - u2 * y1) * det,
        E = p0[0] - A * p0[2] - C * p0[3], F = p0[1] - B * p0[2] - D * p0[3];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = slot.data.blendMode === spine.BlendMode.Additive ? 'lighter' : 'source-over';
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
  ctx.closePath();
  ctx.clip();
  ctx.transform(A, B, C, D, E, F);
  ctx.drawImage(img, tex.ox, tex.oy);
  ctx.restore();
};

// Additive or tinted meshes (anim_chest's flash sequences): same tint and blend, drawn triangle by
// triangle with the tinted page. No inflate on additive meshes, so overlapping edges don't add twice.
spine.canvas.SkeletonRenderer.prototype.drawSpecialMesh = function (slot) {
  const a = slot.getAttachment(), sk = slot.bone.skeleton, ctx = this.ctx;
  const alpha = sk.color.a * slot.color.a * a.color.a;
  if (alpha <= 0) return;
  const v = this.computeMeshVertices(slot, a, false), tri = a.triangles;
  const uvs = [];
  for (let i = 0; i < tri.length; i++) uvs.push(v[tri[i] * 8 + 6], v[tri[i] * 8 + 7]);
  const tex = tintedCrop(a.region.texture.getImage(),
    sk.color.r * slot.color.r * a.color.r, sk.color.g * slot.color.g * a.color.g, sk.color.b * slot.color.b * a.color.b, uvs);
  const img = tex.img;
  this._crop = tex;
  const additive = slot.data.blendMode === spine.BlendMode.Additive, grow = this.inflate;
  if (additive) this.inflate = 0;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over';
  for (let i = 0; i < tri.length; i += 3) {
    const t0 = tri[i] * 8, t1 = tri[i + 1] * 8, t2 = tri[i + 2] * 8;
    this.drawTriangle(img, v[t0], v[t0 + 1], v[t0 + 6], v[t0 + 7], v[t1], v[t1 + 1], v[t1 + 6], v[t1 + 7], v[t2], v[t2 + 1], v[t2 + 6], v[t2 + 7]);
  }
  ctx.restore();
  this._crop = null;
  this.inflate = grow;
};

const actors = new Set();
let last = 0;
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
  last = now;
  for (const a of actors) a.update(dt);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// frame: the art box of the original flat image in skeleton units
// (x, y = its bottom-left corner, size = its side; the image was square).
// margin: extra room around it, in units, so jumps and swings are not clipped.
class SpineActor {
  constructor(host, name, { frame, margin = { left: 256, right: 256, top: 300, bottom: 0 }, idle = 'idle', mix = 0.1 } = {}) {
    this.host = host;
    this.name = name;
    this.frame = frame;
    this.margin = margin;
    this.idle = idle;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'spine-actor';
    host.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingQuality = 'high';
    this.renderer = new spine.canvas.SkeletonRenderer(this.ctx);
    this.renderer.triangleRendering = true;           // meshes
    this.waiters = [];
    this.ready = loadSkeleton(name).then(data => {
      this.skeleton = new spine.Skeleton(data);
      this.texture = data.canvasTexture;
      const stateData = new spine.AnimationStateData(data);
      stateData.defaultMix = mix;
      this.state = new spine.AnimationState(stateData);
      this.state.addListener({ complete: entry => this.finish(entry) });
      if (!this.state.getCurrent(0) && idle) this.state.setAnimation(0, idle, true);
      actors.add(this);
      return this;
    });
  }
  finish(entry) {
    const done = this.waiters.filter(w => w.entry === entry);
    this.waiters = this.waiters.filter(w => w.entry !== entry);
    done.forEach(w => w.resolve());
  }
  // Plays an animation once (or looping). Resolves when a one-shot reaches its end.
  play(anim, { loop = false, timeScale = 1, then = null } = {}) {
    return this.ready.then(() => new Promise(resolve => {
      this.waiters.filter(w => w.entry.trackIndex === 0).forEach(w => w.resolve());
      this.waiters = [];
      const entry = this.state.setAnimation(0, anim, loop);
      entry.timeScale = timeScale;
      if (then) this.state.addAnimation(0, then, true, 0);
      if (loop) resolve(); else this.waiters.push({ entry, resolve });
    }));
  }
  playIdle() { return this.play(this.idle, { loop: true }); }
  // 1 = the art's own facing, -1 = mirrored
  setFacing(dir) { this.facing = dir < 0 ? -1 : 1; }
  layout() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return false;
    const f = this.frame, m = this.margin;
    const s = Math.min(w, h) / f.size;               // px per unit, like object-fit: contain
    const cw = (f.size + m.left + m.right) * s, ch = (f.size + m.top + m.bottom) * s;
    // The host can be enlarged on screen by CSS 3D transforms (the board camera), so draw at the
    // size it really shows at: device pixels x on-screen zoom, not just its layout size.
    const r = this.host.getBoundingClientRect();
    const zoom = Math.min(Math.max(r.width / w, r.height / h, 1), 6);
    const dpr = Math.min(Math.round((window.devicePixelRatio || 1) * zoom * 4) / 4, 8);
    if (this.key !== [w, h, dpr].join()) {
      this.key = [w, h, dpr].join();
      Object.assign(this.canvas.style, {
        width: cw + 'px', height: ch + 'px',
        left: (w - f.size * s) / 2 - m.left * s + 'px',
        bottom: -m.bottom * s + 'px'
      });
      this.canvas.width = Math.round(cw * dpr);
      this.canvas.height = Math.round(ch * dpr);
    }
    this.scale = s * dpr;
    return true;
  }
  update(dt) {
    if (!this.skeleton || !this.host.isConnected) return;
    this.state.update(dt);
    this.state.apply(this.skeleton);
    if (!this.layout()) return;
    const f = this.frame, m = this.margin, sk = this.skeleton;
    sk.scaleX = this.facing || 1; sk.scaleY = -1;     // canvas is y-down
    sk.x = m.left - f.x;
    sk.y = m.top + f.size + f.y;
    sk.updateWorldTransform();
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.imageSmoothingQuality = 'high';
    // pick the smallest atlas copy that still has at least as many pixels as the knight shows on screen
    const mips = this.texture && this.texture.mips;
    if (mips) {
      let k = 0;
      while (k < mips.length - 1 && 1 / 2 ** (k + 1) >= this.scale) k++;
      this.texture._image = mips[k];
    }
    this.renderer.inflate = 0.6 / this.scale;          // ~0.6 screen pixel
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.renderer.draw(sk);
  }
  destroy() {
    actors.delete(this);
    this.canvas.remove();
  }
}
window.SpineActor = SpineActor;
window.loadSpineSkeleton = loadSkeleton;
})();
