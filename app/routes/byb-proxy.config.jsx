import { authenticate } from "../shopify.server";
import { getActiveBoxForStorefront } from "../services/byb-box.server";
import { fetchProducts } from "../services/catalog.server";
import { buildStorefrontPayload } from "../services/placement.server";
import { getDesign } from "../services/design.server";

/**
 * Storefront: GET /apps/build-your-box/config
 */
export const loader = async ({ request }) => {
  const context = await authenticate.public.appProxy(request);

  if (!("admin" in context) || !context.admin) {
    return Response.json(
      { addons: [], error: "App not installed on this store." },
      { status: 401 },
    );
  }

  const { admin } = context;
  const [{ products }, active, design] = await Promise.all([
    fetchProducts(admin, { first: 100 }),
    getActiveBoxForStorefront(admin),
    getDesign(admin),
  ]);

  if (!active?.addonProductIds?.length) {
    return Response.json({
      addons: [],
      heading: "Build Your Box",
      max_items: 5,
      error: "No published box with add-ons. Open the app and Publish again.",
    });
  }

  const payload = { ...buildStorefrontPayload(active, products), design };
  return Response.json(payload, {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};