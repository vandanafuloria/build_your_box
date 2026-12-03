/** Storefront theme tokens (synced to shop metafield `byb_design`). */
export const DEFAULT_DESIGN = {
  trigger_background: "#8b3a4a",
  trigger_text: "#ffffff",
  primary_background: "#8b3a4a",
  primary_text: "#ffffff",
  modal_background: "#ffffff",
  accent_color: "#8b3a4a",
  overlay_color: "#000000",
  overlay_opacity: 45,
  card_border_width: 2,
  card_border_radius: 12,
};

export const DESIGN_FIELDS = [
  {
    key: "trigger_background",
    label: "Product page button — background",
    group: "Product page",
  },
  {
    key: "trigger_text",
    label: "Product page button — text",
    group: "Product page",
  },
  {
    key: "modal_background",
    label: "Modal — background",
    group: "Modal",
  },
  {
    key: "primary_background",
    label: "Modal — Add to cart background",
    group: "Modal",
  },
  {
    key: "primary_text",
    label: "Modal — Add to cart text",
    group: "Modal",
  },
  {
    key: "accent_color",
    label: "Selected card border color",
    group: "Product cards",
  },
  {
    key: "overlay_color",
    label: "Backdrop — color",
    group: "Backdrop",
  },
];

export const DESIGN_RANGES = [
  {
    key: "card_border_width",
    label: "Border thickness",
    group: "Product cards",
    min: 1,
    max: 6,
    unit: "px",
  },
  {
    key: "card_border_radius",
    label: "Corner radius",
    group: "Product cards",
    min: 0,
    max: 24,
    unit: "px",
  },
  {
    key: "overlay_opacity",
    label: "Backdrop darkness",
    group: "Backdrop",
    min: 0,
    max: 90,
    unit: "%",
  },
];

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function normalizeHex(value, fallback) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  let hex = value.trim();
  if (!hex.startsWith("#")) hex = `#${hex}`;
  if (HEX_RE.test(hex)) return hex.toLowerCase();
  return fallback;
}

function clampOpacity(value, fallback) {
  const n = Number(value);
  if (Number.isNaN(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n)));
}

function clampPx(value, fallback, min, max) {
  const n = Number(value);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeDesign(raw) {
  const base = { ...DEFAULT_DESIGN };
  if (!raw || typeof raw !== "object") return base;
  return {
    trigger_background: normalizeHex(
      raw.trigger_background,
      base.trigger_background,
    ),
    trigger_text: normalizeHex(raw.trigger_text, base.trigger_text),
    primary_background: normalizeHex(
      raw.primary_background,
      base.primary_background,
    ),
    primary_text: normalizeHex(raw.primary_text, base.primary_text),
    modal_background: normalizeHex(raw.modal_background, base.modal_background),
    accent_color: normalizeHex(raw.accent_color, base.accent_color),
    overlay_color: normalizeHex(raw.overlay_color, base.overlay_color),
    overlay_opacity: clampOpacity(raw.overlay_opacity, base.overlay_opacity),
    card_border_width: clampPx(
      raw.card_border_width,
      base.card_border_width,
      1,
      6,
    ),
    card_border_radius: clampPx(
      raw.card_border_radius,
      base.card_border_radius,
      0,
      24,
    ),
    updated_at:
      typeof raw.updated_at === "string" ? raw.updated_at : undefined,
  };
}