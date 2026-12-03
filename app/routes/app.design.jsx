import { useEffect, useMemo, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import {
  DEFAULT_DESIGN,
  DESIGN_FIELDS,
  DESIGN_RANGES,
  normalizeDesign,
} from "../constants/design";
import { getDesign, saveDesign } from "../services/design.server";
import { designToCssVars } from "../utils/storefront-design";
import styles from "../styles/byb-admin.module.css";

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const design = await getDesign(admin);
  return { design };
};

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const payload = JSON.parse(formData.get("design") || "{}");
  try {
    const design = await saveDesign(admin, payload);
    return { ok: true, design };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Save failed",
    };
  }
};

function ColorControl({ fieldKey, label, value, onChange }) {
  return (
    <div className={styles.colorField}>
      <label className={styles.label} htmlFor={fieldKey}>
        {label}
      </label>
      <div className={styles.colorFieldRow}>
        <input
          id={fieldKey}
          type="color"
          className={styles.colorSwatch}
          value={value}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          aria-label={label}
        />
        <input
          type="text"
          className={styles.input}
          value={value}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          spellCheck={false}
        />
      </div>
    </div>
  );
}

function RangeControl({ fieldKey, label, value, min, max, unit, onChange }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={fieldKey}>
        {label} ({value}
        {unit})
      </label>
      <input
        id={fieldKey}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        className={styles.range}
      />
    </div>
  );
}

function designSections() {
  const groups = new Map();
  const ensure = (name) => {
    if (!groups.has(name)) {
      groups.set(name, { colors: [], ranges: [] });
    }
    return groups.get(name);
  };
  DESIGN_FIELDS.forEach((f) => {
    ensure(f.group).colors.push(f);
  });
  DESIGN_RANGES.forEach((f) => {
    ensure(f.group).ranges.push(f);
  });
  return [...groups.entries()];
}

export default function DesignRoute() {
  const { design: initial } = useLoaderData();
  const fetcher = useFetcher();
  const shopify = useAppBridge();
  const [design, setDesign] = useState(() => normalizeDesign(initial));

  useEffect(() => {
    const data = fetcher.data;
    if (!data) return;
    if (data.ok && data.design) {
      setDesign(normalizeDesign(data.design));
      shopify.toast.show("Storefront design saved.");
    } else if (data.error) {
      shopify.toast.show(data.error, { isError: true });
    }
  }, [fetcher.data, shopify]);

  const previewStyle = useMemo(
    () => designToCssVars(design),
    [design],
  );

  const onColorChange = (key, value) => {
    setDesign((prev) => normalizeDesign({ ...prev, [key]: value }));
  };

  const onRangeChange = (key, value) => {
    setDesign((prev) => normalizeDesign({ ...prev, [key]: value }));
  };

  const onSave = () => {
    fetcher.submit(
      { design: JSON.stringify(design) },
      { method: "POST", action: "/app/design" },
    );
  };

  const onReset = () => {
    setDesign(normalizeDesign(DEFAULT_DESIGN));
  };

  const sections = designSections();

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Design &amp; Preview</h1>
          <p className={styles.pageSubtitle}>
            Customize button and modal colors for your storefront box builder.
            Changes apply to every store where the app is installed (per shop).
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={onReset}
          >
            Reset defaults
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={onSave}
            disabled={fetcher.state !== "idle"}
          >
            Save design
          </button>
        </div>
      </header>

      <div className={styles.createLayout}>
        <article className={styles.panel} style={{ padding: 24 }}>
          {sections.map(([group, { colors, ranges }]) => (
            <section key={group} className={styles.designGroup}>
              <h2 className={styles.settingsHeading}>{group}</h2>
              {colors.map((f) => (
                <ColorControl
                  key={f.key}
                  fieldKey={f.key}
                  label={f.label}
                  value={design[f.key]}
                  onChange={onColorChange}
                />
              ))}
              {ranges.map((f) => (
                <RangeControl
                  key={f.key}
                  fieldKey={f.key}
                  label={f.label}
                  min={f.min}
                  max={f.max}
                  unit={f.unit}
                  value={design[f.key]}
                  onChange={onRangeChange}
                />
              ))}
            </section>
          ))}

          <p className={styles.placeholderSection} style={{ marginTop: 16 }}>
            Tip: after saving, hard-refresh a product page on your theme preview
            to see updates. Publish box content separately under Create Box.
          </p>
        </article>

        <article className={`${styles.panel} ${styles.previewPanel}`}>
          <DesignPreviewShell>
            <div className={styles.designPreviewWrap}>
              <p className={styles.previewSectionTitle}>Product page button</p>
              <button
                type="button"
                className={styles.designPreviewTrigger}
                style={{
                  background: previewStyle["--byb-trigger-bg"],
                  color: previewStyle["--byb-trigger-text"],
                }}
              >
                Build Your Box
              </button>

              <p
                className={styles.previewSectionTitle}
                style={{ marginTop: 20 }}
              >
                Modal (sample)
              </p>
              <div
                className={styles.designPreviewModal}
                style={{ background: previewStyle["--byb-overlay"] }}
              >
                <div
                  className={styles.designPreviewDialog}
                  style={{ background: previewStyle["--byb-modal-bg"] }}
                >
                  <p className={styles.designPreviewDialogTitle}>
                    Build Your Box
                  </p>
                  <div
                    className={styles.designPreviewCard}
                    style={{
                      borderWidth: previewStyle["--byb-card-border-width"],
                      borderStyle: "solid",
                      borderColor: previewStyle["--byb-accent"],
                      borderRadius: previewStyle["--byb-card-border-radius"],
                    }}
                  >
                    <div
                      className={styles.designPreviewCardImg}
                      style={{
                        borderRadius: `max(0px, calc(${previewStyle["--byb-card-border-radius"]} - 4px))`,
                      }}
                    />
                    <span>Sample product</span>
                  </div>
                  <div className={styles.designPreviewFooter}>
                    <button type="button" className={styles.designPreviewGhost}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className={styles.designPreviewPrimary}
                      style={{
                        background: previewStyle["--byb-primary-bg"],
                        color: previewStyle["--byb-primary-text"],
                        borderColor: previewStyle["--byb-primary-bg"],
                      }}
                    >
                      Add box to cart
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </DesignPreviewShell>
        </article>
      </div>
    </>
  );
}

function DesignPreviewShell({ children }) {
  return (
    <>
      <div className={styles.previewHeader}>
        <h2>Live preview</h2>
      </div>
      <div className={styles.previewFrame}>{children}</div>
    </>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);