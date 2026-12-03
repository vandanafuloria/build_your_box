import { Link, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { listBoxes } from "../services/byb-box.server";
import { fetchShopContext } from "../services/catalog.server";
import styles from "../styles/byb-admin.module.css";

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const [shop, boxes] = await Promise.all([
    fetchShopContext(admin),
    listBoxes(admin),
  ]);

  const published = boxes.filter((b) => b.status === "published").length;
  const drafts = boxes.filter((b) => b.status !== "published").length;
  const addonsTotal = boxes.reduce(
    (sum, b) => sum + (b.addonProductIds?.length || 0),
    0,
  );

  return { shop, boxes, published, drafts, addonsTotal };
};

export default function OverviewRoute() {
  const { shop, published, drafts, addonsTotal } = useLoaderData();

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Overview</h1>
          <p className={styles.pageSubtitle}>
            This install is scoped to <strong>{shop.name}</strong> (
            {shop.myshopifyDomain}). Each store gets its own products and saved
            boxes.
          </p>
        </div>
        <div className={styles.headerActions}>
          <Link to="/app/create-box" className={styles.btnPrimary}>
            Create Box
          </Link>
        </div>
      </header>

      <div className={styles.overviewGrid}>
        <article className={styles.statCard}>
          <h3>Published boxes</h3>
          <p className={styles.statValue}>{published}</p>
        </article>
        <article className={styles.statCard}>
          <h3>Drafts</h3>
          <p className={styles.statValue}>{drafts}</p>
        </article>
        <article className={styles.statCard}>
          <h3>Store products</h3>
          <p className={styles.statValue}>{shop.productsCount}</p>
        </article>
        <article className={styles.statCard}>
          <h3>Add-ons configured</h3>
          <p className={styles.statValue}>{addonsTotal}</p>
        </article>
      </div>
    </>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);