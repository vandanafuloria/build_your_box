(function () {
  const PROXY_PATH = "/apps/build-your-box/config";

  const DEFAULT_DESIGN = {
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

  function parseJson(script) {
    if (!script) return null;
    try {
      return JSON.parse(script.textContent || "");
    } catch {
      return null;
    }
  }

  function normalizeHex(value, fallback) {
    if (typeof value !== "string" || !value.trim()) return fallback;
    let hex = value.trim();
    if (!hex.startsWith("#")) hex = `#${hex}`;
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex)) {
      return hex.toLowerCase();
    }
    return fallback;
  }

  function clampPx(value, fallback, min, max) {
    const n = Number(value);
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function normalizeDesign(raw) {
    const base = { ...DEFAULT_DESIGN };
    if (!raw || typeof raw !== "object") return base;
    const opacity = Number(raw.overlay_opacity);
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
      modal_background: normalizeHex(
        raw.modal_background,
        base.modal_background,
      ),
      accent_color: normalizeHex(raw.accent_color, base.accent_color),
      overlay_color: normalizeHex(raw.overlay_color, base.overlay_color),
      overlay_opacity: Number.isNaN(opacity)
        ? base.overlay_opacity
        : Math.min(100, Math.max(0, Math.round(opacity))),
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
    };
  }

  function overlayRgba(design) {
    const hex = normalizeHex(design.overlay_color, "#000000").slice(1);
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const b = Number.parseInt(hex.slice(4, 6), 16);
    const a = (design.overlay_opacity ?? 45) / 100;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  function applyDesign(root, design) {
    const d = normalizeDesign(design);
    root.style.setProperty("--byb-trigger-bg", d.trigger_background);
    root.style.setProperty("--byb-trigger-text", d.trigger_text);
    root.style.setProperty("--byb-primary-bg", d.primary_background);
    root.style.setProperty("--byb-primary-text", d.primary_text);
    root.style.setProperty("--byb-modal-bg", d.modal_background);
    root.style.setProperty("--byb-accent", d.accent_color);
    root.style.setProperty("--byb-overlay", overlayRgba(d));
    root.style.setProperty(
      "--byb-card-border-width",
      `${d.card_border_width}px`,
    );
    root.style.setProperty(
      "--byb-card-border-radius",
      `${d.card_border_radius}px`,
    );
  }

  function loadInlineDesign(root) {
    return parseJson(root.querySelector("[data-byb-design]"));
  }

  async function loadConfig(root) {
    const inline = parseJson(root.querySelector("[data-byb-config]"));
    const inlineDesign = loadInlineDesign(root);
    const base = inline || { addons: [] };
    if (inlineDesign) base.design = inlineDesign;

    if (inline?.addons?.length) return base;

    try {
      const res = await fetch(PROXY_PATH, {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return base;
      const data = await res.json();
      const merged = { ...base, ...data };
      if (!merged.design && inlineDesign) merged.design = inlineDesign;
      return merged;
    } catch {
      return base;
    }
  }

  async function initRoot(root) {
    if (root.dataset.bybInit === "1") return;
    root.dataset.bybInit = "1";

    const config = await loadConfig(root);
    applyDesign(root, config?.design || loadInlineDesign(root));
    const openBtn = root.querySelector("[data-byb-open]");
    const modal = root.querySelector("[data-byb-modal]");
    const grid = root.querySelector("[data-byb-grid]");
    const countEl = root.querySelector("[data-byb-count]");
    const addBtn = root.querySelector("[data-byb-add]");
    const errorEl = root.querySelector("[data-byb-error]");
    const closeEls = root.querySelectorAll("[data-byb-close]");

    const maxItems = config?.max_items || 5;
    const selected = new Map();

    const titleEl = root.querySelector(".byb-app-block__title");
  if (titleEl && config?.heading) {
    titleEl.textContent = config.heading;
  }

    function setError(msg) {
      if (!errorEl) return;
      if (!msg) {
        errorEl.hidden = true;
        errorEl.textContent = "";
        return;
      }
      errorEl.hidden = false;
      errorEl.textContent = msg;
    }

    function renderGrid() {
      if (!grid) return;
      grid.innerHTML = "";
      const addons = config?.addons || [];
      if (!addons.length) {
        grid.innerHTML =
          '<p class="byb-app-block__desc">No add-ons loaded. In Admin: Build Your Box → Create Box → choose products → Publish. Then refresh this page.</p>';
        return;
      }
      addons.forEach((addon) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "byb-app-block__card";
        card.dataset.variantId = String(addon.variant_id || "");
        const price = addon.price_amount
          ? `${addon.price_amount} ${addon.currency_code || ""}`.trim()
          : "";
        card.innerHTML = `
          <span class="byb-app-block__card-img">
            ${
              addon.image_url
                ? `<img src="${addon.image_url}" alt="" loading="lazy" />`
                : ""
            }
          </span>
          <span class="byb-app-block__card-title">${addon.title || "Product"}</span>
          <span class="byb-app-block__card-price">${price}</span>
        `;
        card.addEventListener("click", () => {
          const vid = card.dataset.variantId;
          if (!vid) return;
          if (selected.has(vid)) {
            selected.delete(vid);
            card.classList.remove("byb-app-block__card--selected");
          } else if (selected.size >= maxItems) {
            setError(`You can select up to ${maxItems} items.`);
            return;
          } else {
            selected.set(vid, addon);
            card.classList.add("byb-app-block__card--selected");
          }
          setError("");
          updateCount();
        });
        grid.appendChild(card);
      });
    }

    function updateCount() {
      if (countEl) {
        countEl.textContent = `${selected.size} / ${maxItems} items selected`;
      }
      if (addBtn) addBtn.disabled = selected.size === 0;
    }

    function openModal() {
      if (!config?.addons?.length) {
        setError(
          config?.error ||
            "Publish a box in the Build Your Box app (with add-ons selected), then refresh.",
        );
      }
      if (modal) modal.hidden = false;
      document.body.style.overflow = "hidden";
      renderGrid();
      updateCount();
    }

    function closeModal() {
      if (modal) modal.hidden = true;
      document.body.style.overflow = "";
      selected.clear();
      setError("");
    }

    openBtn?.addEventListener("click", openModal);
    closeEls.forEach((el) => el.addEventListener("click", closeModal));
    modal?.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    addBtn?.addEventListener("click", async () => {
      const items = [];
      if (config?.hamper?.variant_id) {
        items.push({
          id: config.hamper.variant_id,
          quantity: 1,
          properties: { _tt_byb_bundle: "1", _tt_byb_role: "parent" },
        });
      }
      selected.forEach((addon, vid) => {
        items.push({
          id: Number(vid),
          quantity: 1,
          properties: {
            _tt_byb_bundle: "1",
            _tt_byb_role: "child",
            _tt_byb_parent_title: config?.box_name || config?.heading || "Box",
          },
        });
      });
      if (!items.length) {
        setError("Select at least one add-on.");
        return;
      }
      addBtn.disabled = true;
      try {
        const res = await fetch("/cart/add.js", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.description || data?.message || "Cart error");
        }
        window.location.href = "/cart";
      } catch (err) {
        setError(err.message || "Could not add to cart.");
        addBtn.disabled = false;
      }
    });
  }

  function initAll() {
    document.querySelectorAll("[data-byb-root]").forEach((root) => {
      initRoot(root);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }

  document.addEventListener("shopify:section:load", initAll);
})();