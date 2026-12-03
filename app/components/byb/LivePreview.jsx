import { useState } from "react";
import styles from "../../styles/byb-admin.module.css";
import { formatMoney } from "../../utils/money";

export function LivePreview({
  heading,
  description,
  maxItems = 5,
  products = [],
  currencyCode = "USD",
}) {
  const [view, setView] = useState("desktop");
  const displayProducts =
    products.length > 0
      ? products
      : [
          {
            id: "placeholder",
            title: "Add products in step 3",
            priceAmount: "0",
            currencyCode,
            imageUrl: null,
          },
        ];

  return (
    <div className={`${styles.panel} ${styles.previewPanel}`}>
      <div className={styles.previewHeader}>
        <h2>Live Preview</h2>
        <div className={styles.viewToggle} role="group" aria-label="Preview size">
          <button
            type="button"
            className={view === "desktop" ? styles.viewToggleActive : ""}
            onClick={() => setView("desktop")}
          >
            Desktop
          </button>
          <button
            type="button"
            className={view === "mobile" ? styles.viewToggleActive : ""}
            onClick={() => setView("mobile")}
          >
            Mobile
          </button>
        </div>
      </div>
      <div className={styles.previewFrame}>
        <div
          className={`${styles.previewDevice} ${
            view === "mobile" ? styles.previewDeviceMobile : ""
          }`}
        >
          <div className={styles.previewHero}>
            <div className={styles.previewHeroText}>
              <h3>{heading || "Build Your Box"}</h3>
              <p>
                {description ||
                  "Choose your favourite products and create a personalized gift box."}
              </p>
            </div>
          </div>
          <Stepper />
          <div className={styles.previewBody}>
            <p className={styles.previewSectionTitle}>Choose Your Products</p>
            <p className={styles.previewCounter}>0 / {maxItems} items selected</p>
            <div className={styles.productGrid}>
              {displayProducts.slice(0, 4).map((product) => (
                <article key={product.id} className={styles.productCard}>
                  <div
                    className={styles.productImage}
                    style={
                      product.imageUrl
                        ? {
                            backgroundImage: `url(${product.imageUrl})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }
                        : undefined
                    }
                  />
                  <div className={styles.productCardBody}>
                    <p className={styles.productName}>{product.title}</p>
                    <p className={styles.productPrice}>
                      {formatMoney(
                        product.priceAmount,
                        product.currencyCode || currencyCode,
                      )}
                    </p>
                    <button type="button" className={styles.addBtn}>
                      + Add
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <footer className={styles.previewFooter}>
            <span>Your Box: 0 items selected</span>
            <strong>Total: {formatMoney(0, currencyCode)}</strong>
            <button type="button" className={styles.btnPrimary} disabled>
              Add to Cart
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}

function Stepper() {
  const steps = ["Select Products", "Review Box", "Add to Cart"];
  return (
    <div className={styles.stepper}>
      {steps.map((label, index) => (
        <div
          key={label}
          className={`${styles.stepperItem} ${
            index === 0 ? styles.stepperItemActive : ""
          }`}
        >
          <span className={styles.stepperNum}>{index + 1}</span>
          <br />
          {label}
        </div>
      ))}
    </div>
  );
}