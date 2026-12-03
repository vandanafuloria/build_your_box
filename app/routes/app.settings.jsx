import { useEffect, useState } from "react";
import {
  useActionData,
  useFetcher,
  useLoaderData,
  useOutletContext,
} from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import {
  fetchCollections,
  fetchProducts,
  fetchShopContext,
} from "../services/catalog.server";
import { DEFAULT_PLACEMENT } from "../constants/placement";
import { getPlacement, savePlacement } from "../services/placement.server";
import styles from "../styles/byb-admin.module.css";

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const [shop, placement, { products }, collections] = await Promise.all([
    fetchShopContext(admin),
    getPlacement(admin),
    fetchProducts(admin, { first: 100 }),
    fetchCollections(admin, { first: 50 }),
  ]);

  return {
    shop,
    placement,
    products,
    collections,
    shopDomain: session.shop,
    clientId: process.env.SHOPIFY_API_KEY || "",
  };
};

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const payload = JSON.parse(formData.get("placement") || "{}");
  try {
    const placement = await savePlacement(admin, payload);
    return { ok: true, placement };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Save failed",
    };
  }
};

const MODES = [
  {
    id: "all",
    label: "All product pages (incl. Default product)",
    help: "Show Build Your Box on every product page, including the Default product template. Use excludes below to hide on specific products.",
  },
  {
    id: "template_suffix",
    label: "Product templates (+ optional Default)",
    help: "Show on listed template suffixes. You can also include the Default product template (checkbox below).",
  },
  {
    id: "collection",
    label: "Products in a collection (category)",
    help: 'Show on any product in chosen collections (e.g. "Gift Hamper"). Product must belong to that collection.',
  },
  {
    id: "selected",
    label: "Selected products only",
    help: "Pick specific products that show the button below Add to cart.",
  },
];

export default function SettingsRoute() {
  const { shop, placement, products, collections, shopDomain, clientId } =
    useLoaderData();
  const { shop: outletShop } = useOutletContext() ?? {};
  const fetcher = useFetcher();
  const actionData = useActionData();
  const shopify = useAppBridge();

  const initialSuffixes =
    placement.template_suffixes?.join(", ") ??
    placement.template_suffix ??
    DEFAULT_PLACEMENT.template_suffix;

  const [state, setState] = useState({
    mode: placement.mode ?? DEFAULT_PLACEMENT.mode,
    template_suffixes_text: initialSuffixes,
    product_handles: placement.product_handles ?? [],
    exclude_handles: placement.exclude_handles ?? [],
    collection_handles: placement.collection_handles ?? [],
    include_default_template: placement.include_default_template !== false,
  });

  useEffect(() => {
    const data = fetcher.data || actionData;
    if (!data) return;
    if (data.ok) {
      shopify.toast.show("Placement saved for this store.");
    } else if (data.error) {
      shopify.toast.show(data.error, { isError: true });
    }
  }, [fetcher.data, actionData, shopify]);

  const toggleHandle = (listKey, handle) => {
    setState((prev) => {
      const list = new Set(prev[listKey]);
      if (list.has(handle)) list.delete(handle);
      else list.add(handle);
      return { ...prev, [listKey]: [...list] };
    });
  };

  const onSave = () => {
    const template_suffixes = state.template_suffixes_text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    fetcher.submit(
      {
        placement: JSON.stringify({
          ...state,
          template_suffixes,
          template_suffix: template_suffixes[0] ?? "",
        }),
      },
      { method: "POST", action: "/app/settings" },
    );
  };

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Settings</h1>
          <p className={styles.pageSubtitle}>
            Control where the storefront block appears on{" "}
            <strong>{outletShop?.name ?? shop.name}</strong>. Each installed store
            has its own placement rules.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={onSave}
            disabled={fetcher.state !== "idle"}
          >
            Save placement
          </button>
        </div>
      </header>

      <div className={styles.createLayout}>
        <article className={styles.panel} style={{ padding: 24 }}>
          <h2 className={styles.settingsHeading}>Storefront placement</h2>
          <p className={styles.placeholderSection}>
            The theme app block must be added once in the theme editor:{" "}
            <strong>Online Store → Customize → Products → your template → Add block
            → Apps → Build Your Box</strong> (place it below Buy buttons).
          </p>

          {MODES.map((mode) => (
            <label
              key={mode.id}
              className={styles.field}
              style={{ display: "flex", gap: 10, alignItems: "flex-start" }}
            >
              <input
                type="radio"
                name="mode"
                checked={state.mode === mode.id}
                onChange={() => setState((s) => ({ ...s, mode: mode.id }))}
              />
              <span>
                <strong>{mode.label}</strong>
                <span
                  style={{
                    display: "block",
                    fontSize: 12,
                    color: "#6d7175",
                    marginTop: 4,
                  }}
                >
                  {mode.help}
                </span>
              </span>
            </label>
          ))}

          {state.mode === "template_suffix" ? (
            <div className={styles.productPicker}>
              <label
                className={styles.field}
                style={{ display: "flex", gap: 10, alignItems: "center" }}
              >
                <input
                  type="checkbox"
                  checked={state.include_default_template}
                  onChange={(e) =>
                    setState((s) => ({
                      ...s,
                      include_default_template: e.target.checked,
                    }))
                  }
                />
                <span>
                  Also show on <strong>Default product</strong> template
                </span>
              </label>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="suffix">
                  Template suffixes (comma-separated)
                </label>
                <input
                  id="suffix"
                  className={styles.input}
                  value={state.template_suffixes_text}
                  onChange={(e) =>
                    setState((s) => ({
                      ...s,
                      template_suffixes_text: e.target.value,
                    }))
                  }
                  placeholder="build-your-box, gift-hamper"
                />
                <p className={styles.pickerMeta}>
                  Product → Theme template. Suffix is after &quot;product.&quot;
                  (e.g. build-your-box). Default has no suffix unless the checkbox
                  above is on.
                </p>
              </div>
            </div>
          ) : null}

          {state.mode === "collection" ? (
            <div className={styles.productPicker}>
              <p className={styles.label}>Collections (categories)</p>
              {collections.length === 0 ? (
                <p className={styles.pickerMeta}>
                  No collections in this store. Create one in Admin → Products →
                  Collections (e.g. Gift Hamper), add products, then save
                  placement here.
                </p>
              ) : null}
              <ul className={styles.productList}>
                {collections.map((c) => (
                  <li key={c.id}>
                    <label className={styles.productRow}>
                      <input
                        type="checkbox"
                        checked={state.collection_handles.includes(c.handle)}
                        onChange={() =>
                          toggleHandle("collection_handles", c.handle)
                        }
                      />
                      <span className={styles.productRowText}>
                        <strong>{c.title}</strong>
                        <span>
                          {c.handle} · {c.productsCount} product
                          {c.productsCount === 1 ? "" : "s"}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {state.mode === "selected" ? (
            <div className={styles.productPicker}>
              <p className={styles.label}>Products that show Build Your Box</p>
              <ul className={styles.productList}>
                {products.map((p) => (
                  <li key={p.id}>
                    <label className={styles.productRow}>
                      <input
                        type="checkbox"
                        checked={state.product_handles.includes(p.handle)}
                        onChange={() =>
                          toggleHandle("product_handles", p.handle)
                        }
                      />
                      <span className={styles.productRowText}>
                        <strong>{p.title}</strong>
                        <span>{p.handle}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {state.mode === "all" ? (
            <div className={styles.productPicker}>
              <p className={styles.label}>Exclude these products</p>
              <ul className={styles.productList}>
                {products.map((p) => (
                  <li key={p.id}>
                    <label className={styles.productRow}>
                      <input
                        type="checkbox"
                        checked={state.exclude_handles.includes(p.handle)}
                        onChange={() =>
                          toggleHandle("exclude_handles", p.handle)
                        }
                      />
                      <span className={styles.productRowText}>
                        <strong>{p.title}</strong>
                        <span>{p.handle}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </article>

        <article className={styles.panel} style={{ padding: 24 }}>
          <h2 className={styles.settingsHeading}>Install on another store</h2>
          <ol className={styles.settingsSteps}>
            <li>
              <a href="https://partners.shopify.com" target="_blank" rel="noreferrer">
                Shopify Partners
              </a>{" "}
              → Apps → <strong>build-your-box</strong> → Test your app / Select
              store → Install.
            </li>
            <li>
              Local dev:{" "}
              <code className={styles.codeBlock}>
                shopify app dev --store=client.myshopify.com
              </code>
            </li>
            <li>
              App Store listing: submit app for review; each merchant installs from
              the listing (separate OAuth per shop).
            </li>
          </ol>
          <h2 className={styles.settingsHeading}>This store</h2>
          <ul className={styles.settingsList}>
            <li>
              <strong>Domain:</strong> {shop.myshopifyDomain || shopDomain}
            </li>
            <li>
              <strong>Client ID:</strong> {clientId || "—"}
            </li>
          </ul>
        </article>
      </div>
    </>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);