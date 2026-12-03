import { fetchProducts } from "./catalog.server";
import { DEFAULT_PLACEMENT } from "../constants/placement";

export { DEFAULT_PLACEMENT };

export const PLACEMENT_METAFIELD = {
  namespace: "$app",
  key: "byb_placement",
};

export const STOREFRONT_METAFIELD = {
  namespace: "$app",
  key: "byb_storefront",
};

const SHOP_ID = `#graphql
  query BybShopId {
    shop {
      id
    }
  }
`;

const GET_SHOP_METAFIELD = `#graphql
  query BybShopMetafields($namespace: String!) {
    shop {
      placement: metafield(namespace: $namespace, key: "byb_placement") {
        jsonValue
      }
      storefront: metafield(namespace: $namespace, key: "byb_storefront") {
        jsonValue
      }
    }
  }
`;

const METAFIELDS_SET = `#graphql
  mutation BybMetafieldsSet($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields {
        id
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export function normalizeTemplateSuffixes(placement) {
  if (Array.isArray(placement?.template_suffixes) && placement.template_suffixes.length) {
    return placement.template_suffixes.map((s) => String(s).trim()).filter(Boolean);
  }
  if (placement?.template_suffix) {
    return String(placement.template_suffix)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return DEFAULT_PLACEMENT.template_suffixes;
}

export async function getShopId(admin) {
  const response = await admin.graphql(SHOP_ID);
  const { data } = await response.json();
  return data?.shop?.id;
}

export async function getPlacement(admin) {
  const response = await admin.graphql(GET_SHOP_METAFIELD, {
    variables: { namespace: "$app" },
  });
  const { data } = await response.json();
  const raw = data?.shop?.placement?.jsonValue;
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PLACEMENT };
  }
  const merged = {
    ...DEFAULT_PLACEMENT,
    ...raw,
    product_handles: raw.product_handles ?? [],
    exclude_handles: raw.exclude_handles ?? [],
    collection_handles: raw.collection_handles ?? [],
    include_default_template:
      raw.include_default_template !== undefined
        ? raw.include_default_template
        : true,
  };
  merged.template_suffixes = normalizeTemplateSuffixes(merged);
  return merged;
}

export async function savePlacement(admin, placement) {
  const shopId = await getShopId(admin);
  const template_suffixes = normalizeTemplateSuffixes(placement);
  const normalized = {
    mode: placement.mode ?? DEFAULT_PLACEMENT.mode,
    template_suffix: template_suffixes[0] ?? "",
    template_suffixes,
    product_handles: placement.product_handles ?? [],
    exclude_handles: placement.exclude_handles ?? [],
    collection_handles: placement.collection_handles ?? [],
    include_default_template: placement.include_default_template !== false,
  };

  const response = await admin.graphql(METAFIELDS_SET, {
    variables: {
      metafields: [
        {
          ownerId: shopId,
          namespace: PLACEMENT_METAFIELD.namespace,
          key: PLACEMENT_METAFIELD.key,
          type: "json",
          value: JSON.stringify(normalized),
        },
      ],
    },
  });
  const { data } = await response.json();
  const errors = data?.metafieldsSet?.userErrors;
  if (errors?.length) {
    throw new Error(errors.map((e) => e.message).join(", "));
  }
  return normalized;
}

function gidToNumericId(gid) {
  if (!gid || typeof gid !== "string") return null;
  const part = gid.split("/").pop();
  const n = Number.parseInt(part, 10);
  return Number.isNaN(n) ? null : n;
}

export function buildStorefrontPayload(form, products = []) {
  const productById = new Map(products.map((p) => [p.id, p]));
  const selected = (form.addonProductIds ?? [])
    .map((id) => productById.get(id))
    .filter(Boolean);

  return {
    box_name: form.boxName ?? "",
    heading: form.heading ?? "Build Your Box",
    description: form.description ?? "",
    max_items: form.maxItems ?? 5,
    status: form.status ?? "draft",
    hamper: form.hamperProductId
      ? productById.get(form.hamperProductId) && {
          product_id: gidToNumericId(form.hamperProductId),
          variant_id: gidToNumericId(
            productById.get(form.hamperProductId)?.variantId,
          ),
          handle: productById.get(form.hamperProductId)?.handle,
          title: productById.get(form.hamperProductId)?.title,
        }
      : null,
    addons: selected.map((p) => ({
      product_id: gidToNumericId(p.id),
      variant_id: gidToNumericId(p.variantId),
      handle: p.handle,
      title: p.title,
      image_url: p.imageUrl,
      price_amount: p.priceAmount,
      currency_code: p.currencyCode,
    })),
    updated_at: new Date().toISOString(),
  };
}

/**
 * Push active box + resolved add-ons to shop metafield for theme Liquid/JS.
 */
export async function syncStorefrontConfig(admin, form, products = []) {
  const shopId = await getShopId(admin);
  const payload = buildStorefrontPayload(form, products);

  const response = await admin.graphql(METAFIELDS_SET, {
    variables: {
      metafields: [
        {
          ownerId: shopId,
          namespace: STOREFRONT_METAFIELD.namespace,
          key: STOREFRONT_METAFIELD.key,
          type: "json",
          value: JSON.stringify(payload),
        },
      ],
    },
  });
  const { data } = await response.json();
  const errors = data?.metafieldsSet?.userErrors;
  if (errors?.length) {
    throw new Error(errors.map((e) => e.message).join(", "));
  }
  return payload;
}

export async function loadProductsForSync(admin) {
  const { products } = await fetchProducts(admin, { first: 100 });
  return products;
}