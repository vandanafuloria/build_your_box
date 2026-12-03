import { boundary } from "@shopify/shopify-app-react-router/server";
import { Link, useLoaderData } from "react-router";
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
  return { shop, boxes };
};

export default function AllBoxesRoute() {
  const { shop, boxes } = useLoaderData();

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>All Boxes</h1>
          <p className={styles.pageSubtitle}>
            Saved configurations for {shop.name}.
          </p>
        </div>
        <div className={styles.headerActions}>
          <Link to="/app/create-box" className={styles.btnPrimary}>
            Create Box
          </Link>
        </div>
      </header>

      <article className={styles.panel} style={{ padding: 0 }}>
        {boxes.length === 0 ? (
          <p className={styles.placeholderSection} style={{ padding: 24 }}>
            No boxes saved yet on this store. Open Create Box — products load
            automatically after install.
          </p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th>Add-ons</th>
                <th>Handle</th>
              </tr>
            </thead>
            <tbody>
              {boxes.map((box) => (
                <tr key={box.id}>
                  <td>{box.boxName || "Untitled"}</td>
                  <td>{box.status || "draft"}</td>
                  <td>{box.addonProductIds?.length ?? 0}</td>
                  <td>
                    <code>{box.handle}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </article>
    </>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);