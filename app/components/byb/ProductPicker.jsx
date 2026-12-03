import { useState } from "react";
import styles from "../../styles/byb-admin.module.css";
import { formatMoney } from "../../utils/money";

export function ProductPicker({
  products,
  selectedIds,
  onChange,
  maxSelectable = 50,
}) {
  const [filter, setFilter] = useState("");
  const lowered = filter.trim().toLowerCase();
  const visible = products.filter(
    (p) =>
      !lowered ||
      p.title.toLowerCase().includes(lowered) ||
      p.handle.toLowerCase().includes(lowered),
  );

  const toggle = (id) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
      return;
    }
    if (selectedIds.length >= maxSelectable) return;
    onChange([...selectedIds, id]);
  };

  return (
    <div className={styles.productPicker}>
      <input
        className={styles.input}
        placeholder="Search products in this store…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        autoComplete="off"
      />
      <p className={styles.pickerMeta}>
        {selectedIds.length} selected · {products.length} products loaded from
        this store
      </p>
      <ul className={styles.productList}>
        {visible.map((product) => {
          const checked = selectedIds.includes(product.id);
          return (
            <li key={product.id}>
              <label className={styles.productRow}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(product.id)}
                />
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
                    {!product.availableForSale ? " · unavailable" : ""}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {products.length === 0 ? (
        <p className={styles.placeholderSection}>
          No products found. Add products in Shopify Admin → Products, then
          refresh this page.
        </p>
      ) : null}
    </div>
  );
}