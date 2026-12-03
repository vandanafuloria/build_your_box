import { useId, useState } from "react";
import styles from "../../styles/byb-admin.module.css";

export function AccordionSection({
  step,
  title,
  subtitle,
  defaultOpen = false,
  children,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const triggerId = useId();

  return (
    <div className={styles.accordion}>
      <button
        id={triggerId}
        type="button"
        className={styles.accordionTrigger}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={styles.stepNum}>{step}</span>
        <span className={styles.accordionTitleBlock}>
          {title}
          {subtitle ? (
            <span className={styles.accordionSubtitle}>{subtitle}</span>
          ) : null}
        </span>
        <span
          className={`${styles.accordionChevron} ${open ? styles.accordionChevronOpen : ""}`}
          aria-hidden
        >
          ▼
        </span>
      </button>
      {open ? (
        <div
          id={panelId}
          role="region"
          aria-labelledby={triggerId}
          className={styles.accordionBody}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}