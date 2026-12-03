import { useEffect, useMemo, useState } from "react";
import { useFetcher, useLoaderData, useRevalidator } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { AccordionSection } from "../components/byb/AccordionSection";
import { LivePreview } from "../components/byb/LivePreview";
import { ProductPicker } from "../components/byb/ProductPicker";
import {
  DEFAULT_DRAFT_HANDLE,
  getBoxByHandle,
  saveBox,
  slugifyHandle,
} from "../services/byb-box.server";
import { fetchProducts, fetchShopContext } from "../services/catalog.server";
import {
  loadProductsForSync,
  syncStorefrontConfig,
} from "../services/placement.server";
import { formatMoney } from "../utils/money";
import styles from "../styles/byb-admin.module.css";

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const shop = await fetchShopContext(admin);
  let products = [];
  let draft = null;
  try {
    const [catalog, saved] = await Promise.all([
      fetchProducts(admin, { first: 100 }),
      getBoxByHandle(admin, DEFAULT_DRAFT_HANDLE),
    ]);
    products = catalog.products;
    draft = saved;
  } catch (error) {
    console.error("[byb] create-box loader", error);
  }

  const initial = draft || {
    boxName: "Tidy Twigs Gift Box",
    heading: "Build Your Box",
    description:
      "Choose your favourite products and create a personalized gift box.",
    maxItems: 5,
    status: "draft",
    hamperProductId: "",
    addonProductIds: [],
  };

  return { shop, products, initial };
};

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const payload = JSON.parse(formData.get("payload") || "{}");
  const status = intent === "publish" ? "published" : "draft";
  const handle =
    status === "published"
      ? slugifyHandle(payload.boxName)
      : DEFAULT_DRAFT_HANDLE;

  try {
    await saveBox(admin, {
      handle,
      status,
      boxName: payload.boxName,
      heading: payload.heading,
      description: payload.description,
      maxItems: payload.maxItems,
      hamperProductId: payload.hamperProductId,
      addonProductIds: payload.addonProductIds,
    });
    const products = await loadProductsForSync(admin);
    await syncStorefrontConfig(
      admin,
      { ...payload, status },
      products,
    );
    return { ok: true, status, handle };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Save failed",
    };
  }
};

const SECTIONS = [
  { id: 1, title: "Basic Information", defaultOpen: true, fields: "basic" },
  {
    id: 2,
    title: "Box Configuration",
    subtitle: "Price, selection limits, box type",
    fields: "config",
  },
  {
    id: 3,
    title: "Products",
    subtitle: "Choose which products can be added",
    fields: "products",
  },
  {
    id: 4,
    title: "Design & Style",
    subtitle: "Colors, button, layout, typography",
    fields: "placeholder",
  },
  {
    id: 5,
    title: "Advanced Settings",
    subtitle: "Variants, inventory, and more",
    fields: "placeholder",
  },
];

export default function CreateBoxRoute() {
  const { shop, products, initial } = useLoaderData();
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
  const shopify = useAppBridge();
  const [form, setForm] = useState({
    boxName: initial.boxName,
    heading: initial.heading,
    description: initial.description,
    maxItems: initial.maxItems,
    status: initial.status || "draft",
    hamperProductId: initial.hamperProductId || "",
    addonProductIds: initial.addonProductIds || [],
  });

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const previewProducts = useMemo(() => {
    const pool =
      form.addonProductIds.length > 0
        ? products.filter((p) => form.addonProductIds.includes(p.id))
        : products.slice(0, 4);
    return pool.slice(0, 4);
  }, [form.addonProductIds, products]);

  const submit = (intent) => {
    fetcher.submit(
      { intent, payload: JSON.stringify(form) },
      { method: "POST" },
    );
  };

  useEffect(() => {
    if (!fetcher.data) return;
    if (fetcher.data.ok) {
      shopify.toast.show(
        fetcher.data.status === "published"
          ? "Box published to this store."
          : "Draft saved for this store.",
      );
      if (fetcher.data.status === "published") {
        update("status", "published");
      }
      revalidator.revalidate();
    } else if (fetcher.data.error) {
      shopify.toast.show(fetcher.data.error, { isError: true });
    }
  }, [fetcher.data, shopify, revalidator]);

  const isSaving = fetcher.state !== "idle";
  const statusLabel = form.status === "published" ? "Published" : "Draft";

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Create Box</h1>
          <p className={styles.pageSubtitle}>
            Connected to <strong>{shop.name}</strong> — products below are
            loaded from this store&apos;s catalog ({shop.productsCount} total).
          </p>
        </div>
        <div className={styles.headerActions}>
          <span
            className={
              form.status === "published"
                ? styles.badgePublished
                : styles.badgeDraft
            }
          >
            {statusLabel}
          </span>
          <button
            type="button"
            className={styles.btnSecondary}
            disabled={isSaving}
            onClick={() => submit("draft")}
          >
            Save draft
          </button>
          <a
            className={styles.btnSecondary}
            href={shop.url}
            target="_blank"
            rel="noreferrer"
          >
            Preview on Store
          </a>
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={isSaving}
            onClick={() => submit("publish")}
          >
            {isSaving ? "Saving…" : "Publish"}
          </button>
        </div>
      </header>

      <div className={styles.createLayout}>
        <div className={styles.panel}>
          {SECTIONS.map((section) => (
            <AccordionSection
              key={section.id}
              step={section.id}
              title={section.title}
              subtitle={section.subtitle}
              defaultOpen={section.defaultOpen}
            >
                {section.fields === "basic" ? (
                  <>
                    <div className={styles.field}>
                      <label className={styles.label} htmlFor="boxName">
                        Box Name
                      </label>
                      <input
                        id="boxName"
                        className={styles.input}
                        value={form.boxName}
                        onChange={(e) => update("boxName", e.target.value)}
                        autoComplete="off"
                      />
                    </div>
                    <div className={styles.field}>
                      <label className={styles.label} htmlFor="heading">
                        Heading
                      </label>
                      <input
                        id="heading"
                        className={styles.input}
                        value={form.heading}
                        onChange={(e) => update("heading", e.target.value)}
                        autoComplete="off"
                      />
                    </div>
                    <div className={styles.field}>
                      <label className={styles.label} htmlFor="description">
                        Description
                      </label>
                      <textarea
                        id="description"
                        className={styles.textarea}
                        value={form.description}
                        onChange={(e) => update("description", e.target.value)}
                      />
                    </div>
                  </>
                ) : null}

                {section.fields === "config" ? (
                  <>
                    <div className={styles.field}>
                      <label className={styles.label} htmlFor="maxItems">
                        Max products customer can select
                      </label>
                      <input
                        id="maxItems"
                        type="number"
                        min={1}
                        max={50}
                        className={styles.input}
                        value={form.maxItems}
                        onChange={(e) =>
                          update("maxItems", Number(e.target.value) || 1)
                        }
                      />
                    </div>
                    <div className={styles.field}>
                      <label className={styles.label} htmlFor="hamper">
                        Hamper / parent product (optional)
                      </label>
                      <select
                        id="hamper"
                        className={styles.input}
                        value={form.hamperProductId}
                        onChange={(e) =>
                          update("hamperProductId", e.target.value)
                        }
                      >
                        <option value="">— Select from store —</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title} (
                            {formatMoney(p.priceAmount, p.currencyCode)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : null}

                {section.fields === "products" ? (
                  <ProductPicker
                    products={products}
                    selectedIds={form.addonProductIds}
                    onChange={(ids) => update("addonProductIds", ids)}
                    maxSelectable={100}
                  />
                ) : null}

                {section.fields === "placeholder" ? (
                  <p className={styles.placeholderSection}>
                    Theme colors and advanced rules come in the next iteration.
                    Product and box data already save to Shopify metaobjects on
                    this store.
                  </p>
                ) : null}
            </AccordionSection>
          ))}
        </div>

        <LivePreview
          heading={form.heading}
          description={form.description}
          maxItems={form.maxItems}
          products={previewProducts}
          currencyCode={shop.currencyCode}
        />
      </div>
    </>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);