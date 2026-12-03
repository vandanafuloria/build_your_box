import { Form, useLoaderData, useNavigation } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useAppBridge } from "@shopify/app-bridge-react";
import { useEffect } from "react";
import { authenticate } from "../shopify.server";
import { fetchProducts, fetchShopContext } from "../services/catalog.server";
import { formatMoney } from "../utils/money";
import styles from "../styles/byb-admin.module.css";

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() || "";
  const query = q ? `title:*${q}*` : "";

  const [shop, { products }] = await Promise.all([
    fetchShopContext(admin),
    fetchProducts(admin, { first: 50, query }),
  ]);

  return { shop, products, q };
};

export default function ProductsRoute() {
  const { shop, products, q } = useLoaderData();
  const navigation = useNavigation();
  const shopify = useAppBridge();
  const loading = navigation.state === "loading";

  useEffect(() => {
    if (products.length === 0 && !loading) {
      shopify.toast.show(
        "No products returned — add products in Shopify Admin for this store.",
      );
    }
  }, [products.length, loading, shopify]);

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Products</h1>
          <p className={styles.pageSubtitle}>
            Catalog from <strong>{shop.name}</strong> (
            {shop.myshopifyDomain}). Showing {products.length} of{" "}
            {shop.productsCount} products.
          </p>
        </div>
      </header>

      <article className={styles.panel} style={{ padding: 20 }}>
        <Form method="get" className={styles.searchRow}>
          <input
            name="q"
            className={styles.input}
            placeholder="Search by title…"
            defaultValue={q}
            autoComplete="off"
          />
          <button type="submit" className={styles.btnSecondary}>
            Search
          </button>
        </Form>

        <ul className={styles.productList}>
          {products.map((product) => (
            <li key={product.id}>
              <div className={styles.productRowStatic}>
                <span className={styles.productThumb}>
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt="" />
                  ) : (
                    <span aria-hidden>📦</span>
                  )}
                </span>
                <span className={styles.productRowText}>
                  <strong>{product.title}</strong>
                  <span>
                    {formatMoney(product.priceAmount, product.currencyCode)} ·{" "}
                    {product.status}
                  </span>
                </span>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  style={{ marginLeft: "auto" }}
                  onClick={() => {
                    shopify.intents.invoke?.("edit:shopify/Product", {
                      value: product.id,
                    });
                  }}
                >
                  Edit in Admin
                </button>
              </div>
            </li>
          ))}
        </ul>
      </article>
    </>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);