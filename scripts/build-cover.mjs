#!/usr/bin/env node
/**
 * Composes the portfolio cover image from real screenshots + SVG chrome.
 *
 * - Browser-style window for the web shot (traffic lights, URL bar)
 * - iPhone-style rounded bezel for the mobile shot
 * - Dark teal gradient background, real product UI at native resolution
 *
 * Renders at 2x and downsamples for crisp output. Run with:
 *
 *   node scripts/build-cover.mjs
 */

import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const SHOTS_DIR = path.join(repoRoot, "docs/screenshots");
const OUT_PATH = path.join(SHOTS_DIR, "cover.png");
const WEB_SRC = path.join(SHOTS_DIR, "web-dashboard.png");
const MOBILE_SRC = path.join(SHOTS_DIR, "mobile-ai.png");

const SCALE = 2;
const FINAL_W = 1200;
const FINAL_H = 800;
const W = FINAL_W * SCALE;
const H = FINAL_H * SCALE;

const COLORS = {
  bgFrom: "#06141B",
  bgTo: "#0B3A35",
  glow: "#0E7C66",
  text: "#FFFFFF",
  textMuted: "rgba(255,255,255,0.72)",
  accent: "#3DBFA5",
  chromeBar: "#1A2730",
  chromeBorder: "rgba(255,255,255,0.08)",
  urlBar: "#0F1A22",
  trafficRed: "#FF5F57",
  trafficYellow: "#FEBC2E",
  trafficGreen: "#28C840",
  phoneBezel: "#0A1218",
};

function background() {
  return `
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${COLORS.bgFrom}"/>
          <stop offset="100%" stop-color="${COLORS.bgTo}"/>
        </linearGradient>
        <radialGradient id="glow" cx="78%" cy="55%" r="55%">
          <stop offset="0%" stop-color="${COLORS.glow}" stop-opacity="0.28"/>
          <stop offset="60%" stop-color="${COLORS.glow}" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="${COLORS.glow}" stop-opacity="0"/>
        </radialGradient>
        <pattern id="dots" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="rgba(255,255,255,0.04)"/>
        </pattern>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#bg)"/>
      <rect width="${W}" height="${H}" fill="url(#dots)"/>
      <rect width="${W}" height="${H}" fill="url(#glow)"/>
    </svg>`;
}

function textBlock() {
  const padX = 90 * SCALE;
  const top = 290 * SCALE;
  const eyebrowSize = 13 * SCALE;
  const headlineSize = 72 * SCALE;
  const subheadSize = 22 * SCALE;
  const pillSize = 14 * SCALE;
  const pillH = 34 * SCALE;
  const pillGap = 10 * SCALE;
  const pills = ["Next.js 16", "Expo", "Supabase", "OpenRouter"];

  // Crude width estimate per char so we can lay pills out in a row without a text-measure step.
  const pillWidths = pills.map((p) => p.length * pillSize * 0.62 + 28 * SCALE);

  let pillsSvg = "";
  let cursorX = padX;
  const pillY = top + 64 * SCALE + 34 * SCALE + 36 * SCALE;
  pills.forEach((label, i) => {
    const w = pillWidths[i];
    pillsSvg += `
      <g transform="translate(${cursorX}, ${pillY})">
        <rect width="${w}" height="${pillH}" rx="${pillH / 2}" ry="${pillH / 2}"
          fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.18)" stroke-width="1"/>
        <text x="${w / 2}" y="${pillH / 2 + pillSize * 0.35}" font-family="Inter, -apple-system, system-ui, sans-serif"
          font-size="${pillSize}" font-weight="500" fill="${COLORS.text}" text-anchor="middle">${label}</text>
      </g>`;
    cursorX += w + pillGap;
  });

  return `
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <!-- Brand badge -->
      <g transform="translate(${padX}, ${top - 100 * SCALE})">
        <rect width="${60 * SCALE}" height="${60 * SCALE}" rx="${16 * SCALE}" ry="${16 * SCALE}" fill="${COLORS.glow}"/>
        <text x="${30 * SCALE}" y="${42 * SCALE}" font-family="Inter, sans-serif" font-size="${32 * SCALE}"
          font-weight="800" fill="#FFFFFF" text-anchor="middle">D</text>
      </g>

      <!-- Eyebrow -->
      <text x="${padX}" y="${top}" font-family="Inter, sans-serif"
        font-size="${eyebrowSize}" font-weight="700" letter-spacing="${4}" fill="${COLORS.accent}">
        CASE STUDY · 2026
      </text>

      <!-- Headline -->
      <text x="${padX}" y="${top + 64 * SCALE}" font-family="Inter, sans-serif"
        font-size="${headlineSize}" font-weight="800" fill="${COLORS.text}" letter-spacing="-2">
        Dealflow AI
      </text>

      <!-- Subhead -->
      <text x="${padX}" y="${top + 64 * SCALE + 34 * SCALE}" font-family="Inter, sans-serif"
        font-size="${subheadSize}" font-weight="400" fill="${COLORS.textMuted}">
        AI-native CRM for freelancers &amp; small teams
      </text>

      <!-- Tech pills -->
      ${pillsSvg}
    </svg>`;
}

async function makeBrowserCard() {
  const cardW = 640; // unscaled — leaves the left ~45% for the headline column
  const chromeH = 28;
  const radius = 10;

  const meta = await sharp(WEB_SRC).metadata();
  const shotAspect = (meta.height || 1) / (meta.width || 1);
  const innerW = cardW;
  const innerH = Math.round(innerW * shotAspect);
  const cardH = chromeH + innerH;

  const cardWPx = cardW * SCALE;
  const cardHPx = cardH * SCALE;
  const chromeHPx = chromeH * SCALE;
  const radiusPx = radius * SCALE;

  // Resize screenshot up to scaled inner width to keep pixel density consistent.
  const shotBuf = await sharp(WEB_SRC)
    .resize({ width: innerW * SCALE, withoutEnlargement: false })
    .png()
    .toBuffer();

  const chrome = Buffer.from(`
    <svg width="${cardWPx}" height="${cardHPx}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="round">
          <rect width="${cardWPx}" height="${cardHPx}" rx="${radiusPx}" ry="${radiusPx}"/>
        </clipPath>
      </defs>
      <g clip-path="url(#round)">
        <rect width="${cardWPx}" height="${chromeHPx}" fill="${COLORS.chromeBar}"/>
        <line x1="0" y1="${chromeHPx}" x2="${cardWPx}" y2="${chromeHPx}" stroke="${COLORS.chromeBorder}" stroke-width="1"/>
        <!-- Traffic lights -->
        <circle cx="${22 * SCALE}" cy="${chromeHPx / 2}" r="${6.5 * SCALE}" fill="${COLORS.trafficRed}"/>
        <circle cx="${44 * SCALE}" cy="${chromeHPx / 2}" r="${6.5 * SCALE}" fill="${COLORS.trafficYellow}"/>
        <circle cx="${66 * SCALE}" cy="${chromeHPx / 2}" r="${6.5 * SCALE}" fill="${COLORS.trafficGreen}"/>
        <!-- URL pill -->
        <rect x="${cardWPx / 2 - 180 * SCALE}" y="${(chromeHPx - 22 * SCALE) / 2}"
          width="${360 * SCALE}" height="${22 * SCALE}" rx="${11 * SCALE}" fill="${COLORS.urlBar}"/>
        <text x="${cardWPx / 2}" y="${(chromeHPx - 22 * SCALE) / 2 + 15 * SCALE}"
          font-family="Inter, sans-serif" font-size="${11 * SCALE}" fill="rgba(255,255,255,0.55)"
          text-anchor="middle">dealflow.ai/dashboard</text>
      </g>
      <rect width="${cardWPx}" height="${cardHPx}" rx="${radiusPx}" ry="${radiusPx}"
        fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    </svg>
  `);

  // Build a base card with rounded clipping and composite chrome + screenshot.
  const mask = Buffer.from(`
    <svg width="${cardWPx}" height="${cardHPx}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${cardWPx}" height="${cardHPx}" rx="${radiusPx}" ry="${radiusPx}" fill="#fff"/>
    </svg>
  `);

  const card = await sharp({
    create: {
      width: cardWPx,
      height: cardHPx,
      channels: 4,
      background: { r: 12, g: 22, b: 28, alpha: 1 },
    },
  })
    .composite([
      { input: shotBuf, top: chromeHPx, left: 0 },
      { input: chrome, top: 0, left: 0 },
      { input: mask, blend: "dest-in" },
    ])
    .png()
    .toBuffer();

  return { buffer: card, width: cardWPx, height: cardHPx };
}

async function makePhoneCard() {
  const phoneW = 200; // unscaled
  const bezel = 8;
  const radius = 30;

  const meta = await sharp(MOBILE_SRC).metadata();
  const shotAspect = (meta.height || 1) / (meta.width || 1);
  const innerW = phoneW - bezel * 2;
  const innerH = Math.round(innerW * shotAspect);
  const phoneH = innerH + bezel * 2;

  const phoneWPx = phoneW * SCALE;
  const phoneHPx = phoneH * SCALE;
  const bezelPx = bezel * SCALE;
  const radiusPx = radius * SCALE;
  const innerRadiusPx = (radius - bezel) * SCALE;

  const shotBuf = await sharp(MOBILE_SRC)
    .resize({ width: innerW * SCALE, withoutEnlargement: false })
    .png()
    .toBuffer();

  // Inner rounded mask for the screenshot so corners follow the phone bezel.
  const innerMask = Buffer.from(`
    <svg width="${innerW * SCALE}" height="${innerH * SCALE}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${innerW * SCALE}" height="${innerH * SCALE}" rx="${innerRadiusPx}" ry="${innerRadiusPx}" fill="#fff"/>
    </svg>
  `);

  const innerShot = await sharp(shotBuf)
    .composite([{ input: innerMask, blend: "dest-in" }])
    .png()
    .toBuffer();

  // Dynamic-island detail.
  const island = Buffer.from(`
    <svg width="${phoneWPx}" height="${phoneHPx}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${phoneWPx / 2 - 38 * SCALE}" y="${bezelPx + 8 * SCALE}"
        width="${76 * SCALE}" height="${20 * SCALE}" rx="${10 * SCALE}" fill="#000"/>
    </svg>
  `);

  const bezelShape = Buffer.from(`
    <svg width="${phoneWPx}" height="${phoneHPx}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${phoneWPx}" height="${phoneHPx}" rx="${radiusPx}" ry="${radiusPx}" fill="${COLORS.phoneBezel}"/>
      <rect width="${phoneWPx}" height="${phoneHPx}" rx="${radiusPx}" ry="${radiusPx}"
        fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.5"/>
    </svg>
  `);

  const phone = await sharp({
    create: {
      width: phoneWPx,
      height: phoneHPx,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      { input: bezelShape, top: 0, left: 0 },
      { input: innerShot, top: bezelPx, left: bezelPx },
      { input: island, top: 0, left: 0 },
    ])
    .png()
    .toBuffer();

  return { buffer: phone, width: phoneWPx, height: phoneHPx };
}

async function dropShadow(buf, blur = 30, alpha = 0.5, pad = 0) {
  // Build a soft drop shadow the same size as the input (plus optional pad).
  // We extract the alpha mask, blur it, then re-color it black at the given alpha.
  const meta = await sharp(buf).metadata();
  const w = meta.width + pad * 2;
  const h = meta.height + pad * 2;

  const padded = await sharp({
    create: {
      width: w,
      height: h,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: buf, top: pad, left: pad }])
    .png()
    .toBuffer();

  const alphaMask = await sharp(padded)
    .extractChannel("alpha")
    .blur(blur)
    .png()
    .toBuffer();

  const shadowColored = await sharp({
    create: {
      width: w,
      height: h,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha },
    },
  })
    .composite([{ input: alphaMask, blend: "dest-in" }])
    .png()
    .toBuffer();

  return { buffer: shadowColored, width: w, height: h, pad };
}

async function build() {
  if (!existsSync(SHOTS_DIR)) mkdirSync(SHOTS_DIR, { recursive: true });
  if (!existsSync(WEB_SRC) || !existsSync(MOBILE_SRC)) {
    throw new Error(`Missing source screenshots in ${SHOTS_DIR}`);
  }

  const base = sharp(Buffer.from(background()));

  const browser = await makeBrowserCard();
  const phone = await makePhoneCard();

  // Use small pads so the shadow buffer never exceeds the canvas dimensions.
  const browserShadow = await dropShadow(browser.buffer, 26 * SCALE, 0.55, 24 * SCALE);
  const phoneShadow = await dropShadow(phone.buffer, 22 * SCALE, 0.55, 24 * SCALE);

  // Right-aligned device cluster with the phone overlapping the browser's
  // bottom-right corner.
  const rightMargin = 70 * SCALE;
  const browserLeft = Math.round(W - browser.width - rightMargin - 80 * SCALE);
  const browserTop = Math.round((H - browser.height) / 2 - 20 * SCALE);

  // Phone sits to the right and slightly below the browser, breaking out of
  // its corner for a layered marketing look.
  const phoneLeft = Math.round(W - phone.width - rightMargin);
  const phoneTop = Math.round(
    browserTop + browser.height - phone.height + 110 * SCALE,
  );

  // Crop any shadow buffer that would extend past the canvas before compositing.
  async function fitToCanvas(buf, top, left) {
    const meta = await sharp(buf).metadata();
    const w = meta.width;
    const h = meta.height;
    const cropLeft = Math.max(0, -left);
    const cropTop = Math.max(0, -top);
    const newLeft = Math.max(0, left);
    const newTop = Math.max(0, top);
    const newW = Math.min(w - cropLeft, W - newLeft);
    const newH = Math.min(h - cropTop, H - newTop);
    if (newW <= 0 || newH <= 0) return null;
    if (cropLeft === 0 && cropTop === 0 && newW === w && newH === h) {
      return { input: buf, top: newTop, left: newLeft };
    }
    const cropped = await sharp(buf)
      .extract({ left: cropLeft, top: cropTop, width: newW, height: newH })
      .png()
      .toBuffer();
    return { input: cropped, top: newTop, left: newLeft };
  }

  const layerInputs = [
    {
      buf: browserShadow.buffer,
      top: browserTop - browserShadow.pad + 24 * SCALE,
      left: browserLeft - browserShadow.pad,
    },
    { buf: browser.buffer, top: browserTop, left: browserLeft },
    {
      buf: phoneShadow.buffer,
      top: phoneTop - phoneShadow.pad + 20 * SCALE,
      left: phoneLeft - phoneShadow.pad,
    },
    { buf: phone.buffer, top: phoneTop, left: phoneLeft },
    { buf: Buffer.from(textBlock()), top: 0, left: 0 },
  ];

  const layers = [];
  for (const { buf, top, left } of layerInputs) {
    const layer = await fitToCanvas(buf, top, left);
    if (layer) layers.push(layer);
  }

  const composed = await base.composite(layers).png().toBuffer();

  await sharp(composed)
    .resize(FINAL_W, FINAL_H, { fit: "cover", kernel: sharp.kernel.lanczos3 })
    .png({ compressionLevel: 9 })
    .toFile(OUT_PATH);

  // Also write a non-scaled "@2x" version next to it for crisp social/portfolio sharing.
  await sharp(composed)
    .png({ compressionLevel: 9 })
    .toFile(OUT_PATH.replace(/\.png$/, "@2x.png"));

  console.log(`Wrote ${path.relative(repoRoot, OUT_PATH)}`);
  console.log(`Wrote ${path.relative(repoRoot, OUT_PATH.replace(/\.png$/, "@2x.png"))}`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
