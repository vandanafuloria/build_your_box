import { Outlet, useLocation, useNavigate } from "react-router";
import styles from "../../styles/byb-admin.module.css";

const NAV_ITEMS = [
  { to: "/app", label: "Overview", end: true },
  { to: "/app/create-box", label: "Create Box", end: false },
  { to: "/app/boxes", label: "All Boxes", end: false },
  { to: "/app/products", label: "Products", end: false },
  { to: "/app/design", label: "Design & Preview", end: false },
  { to: "/app/settings", label: "Settings", end: false },
];

function NavIcon({ name }) {
  const paths = {
    overview:
      "M4 6h16v2H4V6zm0 5h16v2H4v-2zm0 5h10v2H4v-2z",
    box: "M4 8l8-4 8 4v10l-8 4-8-4V8zm8 2.2L6 12v6.3l6 3 6-3V12l-6-1.8z",
    grid: "M5 5h6v6H5V5zm8 0h6v6h-6V5zM5 13h6v6H5v-6zm8 0h6v6h-6v-6z",
    tag: "M7 7h4l8 8-4 4-8-8V7zm3 0a1 1 0 100 2 1 1 0 000-2z",
    design:
      "M4 5h16v3H4V5zm2 5h12v2H6v-2zm2 4h8v2H8v-2z",
    settings:
      "M12 8a4 4 0 110 8 4 4 0 010-8zm8-2h-2v2h2V6zm0 4h-2v2h2v-2zm-4 8h2v-2h-2v2zm-8 0h2v-2H8v2z",
  };
  return (
    <svg
      className={styles.navIcon}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d={paths[name] || paths.overview} />
    </svg>
  );
}

const NAV_ICONS = {
  Overview: "overview",
  "Create Box": "box",
  "All Boxes": "grid",
  Products: "tag",
  "Design & Preview": "design",
  Settings: "settings",
};

function isNavActive(pathname, to, end) {
  if (end) {
    return pathname === to || pathname === `${to}/`;
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function BybAppShell({ shop }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <div className={`bybShell ${styles.shell}`}>
      <aside className={styles.sidebar}>
        <p className={styles.brandTitle}>Build Your Box</p>
        <p className={styles.brandSub}>by Shoyo June Technologies</p>
        {shop ? (
          <p className={styles.storeChip} title={shop.myshopifyDomain}>
            Store: {shop.name}
          </p>
        ) : null}
        <nav className={styles.nav} aria-label="Build Your Box">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(pathname, item.to, item.end);
            return (
              <button
                key={item.to}
                type="button"
                className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                onClick={() => navigate(item.to)}
              >
                <NavIcon name={NAV_ICONS[item.label]} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className={styles.helpCard}>
          <span aria-hidden style={{ fontSize: 22 }}>
            🎁
          </span>
          <h3>Need help?</h3>
          <p>Check our setup guide for step-by-step instructions.</p>
          <button
            type="button"
            className={styles.helpLink}
            onClick={() => navigate("/app/settings")}
          >
            View Guide →
          </button>
        </div>
      </aside>
      <main className={styles.main}>
        <Outlet context={{ shop }} />
      </main>
    </div>
  );
}