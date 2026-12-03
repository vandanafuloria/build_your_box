import { DEFAULT_DESIGN, normalizeDesign } from "../constants/design";

function hexToRgb(hex) {
  const normalized = normalizeDesign({ overlay_color: hex }).overlay_color;
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(normalized);
  if (!m) return { r: 0, g: 0, b: 0 };
  return {
    r: Number.parseInt(m[1], 16),
    g: Number.parseInt(m[2], 16),
    b: Number.parseInt(m[3], 16),
  };
}

/** CSS custom properties for storefront root + admin preview. */
export function designToCssVars(design) {
  const d = normalizeDesign(design ?? DEFAULT_DESIGN);
  const { r, g, b } = hexToRgb(d.overlay_color);
  const overlay = `rgba(${r}, ${g}, ${b}, ${d.overlay_opacity / 100})`;

  return {
    "--byb-trigger-bg": d.trigger_background,
    "--byb-trigger-text": d.trigger_text,
    "--byb-primary-bg": d.primary_background,
    "--byb-primary-text": d.primary_text,
    "--byb-modal-bg": d.modal_background,
    "--byb-accent": d.accent_color,
    "--byb-overlay": overlay,
    "--byb-card-border-width": `${d.card_border_width}px`,
    "--byb-card-border-radius": `${d.card_border_radius}px`,
  };
}