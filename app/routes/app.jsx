import { useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";
import { authenticate } from "../shopify.server";
import { BybAppShell } from "../components/byb/BybAppShell";
import { fetchShopContext } from "../services/catalog.server";

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const shop = await fetchShopContext(admin);

  // eslint-disable-next-line no-undef
  return { apiKey: process.env.SHOPIFY_API_KEY || "", shop };
};

export default function App() {
  const { apiKey, shop } = useLoaderData();

  return (
    <AppProvider apiKey={apiKey}>
      <s-app-nav>
        <s-link href="/app">Overview</s-link>
        <s-link href="/app/create-box">Create Box</s-link>
        <s-link href="/app/boxes">All Boxes</s-link>
        <s-link href="/app/products">Products</s-link>
        <s-link href="/app/design">Design &amp; Preview</s-link>
        <s-link href="/app/settings">Settings</s-link>
      </s-app-nav>
      <BybAppShell shop={shop} />
    </AppProvider>
  );
}

// Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
