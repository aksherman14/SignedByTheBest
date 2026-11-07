// Builds a 1080×1920 Instagram/TikTok story image on the fly.

const W = 1080, H = 1920;

function load(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, max: number, size: number, font: (s: number) => string) {
  let s = size;
  ctx.font = font(s);
  while (ctx.measureText(text).width > max && s > 30) { s -= 4; ctx.font = font(s); }
  return s;
}

export async function makeStory(o: { player: string; team?: string; image?: string; signed?: boolean; claimed?: boolean }) {
  await Promise.all(['400 100px Anton', '700 40px "JetBrains Mono"', '500 40px "Space Grotesk"']
    .map((f) => document.fonts?.load(f).catch(() => null)));
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a0d24'); bg.addColorStop(1, '#04050c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, col] of [[180, 300, 600, 'rgba(139,92,255,.35)'], [950, 700, 520, 'rgba(61,245,255,.25)'], [500, 1700, 700, 'rgba(255,79,216,.18)']] as const) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'transparent');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // Pitch lines
  ctx.strokeStyle = 'rgba(77,255,176,.12)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(W / 2, 760, 470, 0, Math.PI * 2); ctx.stroke();

  // Logo
  const logo = await load('/brand/logo-header.webp');
  if (logo) {
    // Fade the logo's baked background into the page
    const lw = 800, lh = Math.round((logo.height / logo.width) * lw);
    const off = document.createElement('canvas'); off.width = lw; off.height = lh;
    const o2 = off.getContext('2d')!;
    o2.drawImage(logo, 0, 0, lw, lh);
    o2.globalCompositeOperation = 'destination-in';
    o2.translate(lw / 2, lh / 2); o2.scale(1, lh / lw);
    const m = o2.createRadialGradient(0, 0, lw * 0.32, 0, 0, lw * 0.52);
    m.addColorStop(0, '#000'); m.addColorStop(1, 'transparent');
    o2.fillStyle = m; o2.fillRect(-lw, -lw, lw * 2, lw * 2);
    ctx.drawImage(off, (W - lw) / 2, 70);
  }

  // Sticker
  const cw = 620, ch = Math.round(cw * 431 / 327), cx = (W - cw) / 2, cy = 400;
  ctx.save();
  ctx.translate(W / 2, cy + ch / 2); ctx.rotate(-0.04); ctx.translate(-W / 2, -(cy + ch / 2));
  ctx.shadowColor = 'rgba(61,245,255,.55)'; ctx.shadowBlur = 80;
  rr(ctx, cx, cy, cw, ch, 26); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.shadowBlur = 0;
  const img = o.image ? await load(o.image) : null;
  ctx.save(); rr(ctx, cx, cy, cw, ch, 26); ctx.clip();
  if (img) {
    const s = Math.max(cw / img.width, ch / img.height);
    ctx.drawImage(img, cx + (cw - img.width * s) / 2, cy + (ch - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    const g = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
    g.addColorStop(0, '#1e2a5a'); g.addColorStop(1, '#0a0d1f');
    ctx.fillStyle = g; ctx.fillRect(cx, cy, cw, ch);
    ctx.fillStyle = 'rgba(233,238,255,.35)'; ctx.textAlign = 'center';
    ctx.font = '400 150px Anton, Impact, sans-serif';
    ctx.fillText(o.player.split(' ').map((w) => w[0]).join('').slice(0, 3), W / 2, cy + ch / 2 + 40);
    ctx.font = '700 40px "JetBrains Mono", monospace';
    ctx.fillText('✉️  IN THE MAIL', W / 2, cy + ch / 2 + 140);
  }
  ctx.restore();
  ctx.restore();

  // Text
  ctx.textAlign = 'center';
  const lead = o.claimed ? 'I BOUGHT A STAMP FOR' : o.signed ? 'SIGNED & BACK' : 'HELP GET THIS SIGNED';
  ctx.fillStyle = '#3df5ff';
  ctx.font = '700 40px "JetBrains Mono", monospace';
  ctx.fillText(lead, W / 2, 1310);

  const size = fitText(ctx, o.player.toUpperCase(), W - 120, 140, (s) => `400 ${s}px Anton, Impact, sans-serif`);
  const tg = ctx.createLinearGradient(100, 0, W - 100, 0);
  tg.addColorStop(0, '#ffffff'); tg.addColorStop(.55, '#3df5ff'); tg.addColorStop(1, '#ff4fd8');
  ctx.fillStyle = tg;
  ctx.font = `400 ${size}px Anton, Impact, sans-serif`;
  ctx.fillText(o.player.toUpperCase(), W / 2, 1310 + size + 10);

  if (o.team) {
    ctx.fillStyle = '#8d97c2';
    ctx.font = '500 44px "Space Grotesk", sans-serif';
    ctx.fillText(o.team, W / 2, 1310 + size + 90);
  }

  ctx.fillStyle = '#e9eeff';
  ctx.font = '500 42px "Space Grotesk", sans-serif';
  ctx.fillText('A father & son mailing every sticker', W / 2, 1700);
  ctx.fillText('to the players for an autograph.', W / 2, 1756);
  ctx.fillStyle = '#ffcf4a';
  ctx.font = '700 40px "JetBrains Mono", monospace';
  ctx.fillText(location.host.replace(/^www\./, '').toUpperCase(), W / 2, 1850);

  return new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
}
