/**
 * Store catalog via Admin GraphQL (per installed shop session).
 */

const PRODUCTS_QUERY = `#graphql
  query BybProducts($first: Int!, $query: String, $after: String) {
    products(first: $first, query: $query, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        title
        handle
        status
        featuredImage {
          url
          altText
        }
        priceRangeV2 {
          minVariantPrice {
            amount
            currencyCode
          }
        }
        variants(first: 1) {
          nodes {
            id
            availableForSale
          }
        }
      }
    }
  }`;

const COLLECTIONS_QUERY = `#graphql
  query BybCollections($first: Int!) {
    collections(first: $first) {
      nodes {
        id
        title
        handle
        productsCount {
          count
        }
      }
    }
  }`;

const SHOP_QUERY = `#graphql
  query BybShop {
    shop {
      name
      myshopifyDomain
      url
      currencyCode
    }
    productsCount {
      count
    }
  }`;

export async function fetchShopContext(admin) {
  try {
    const response = await admin.graphql(SHOP_QUERY);
    const { data, errors } = await response.json();
    if (errors?.length) {
      console.error("[byb] shop query errors", errors);
    }
    return {
      name: data?.shop?.name ?? "Store",
      myshopifyDomain: data?.shop?.myshopifyDomain ?? "",
      url: data?.shop?.url ?? "",
      currencyCode: data?.shop?.currencyCode ?? "USD",
      productsCount: data?.productsCount?.count ?? 0,
    };
  } catch (error) {
    console.error("[byb] fetchShopContext failed", error);
    return {
      name: "Store",
      myshopifyDomain: "",
      url: "",
      currencyCode: "USD",
      productsCount: 0,
    };
  }
}

export async function fetchCollections(admin, { first = 50 } = {}) {
  const response = await admin.graphql(COLLECTIONS_QUERY, {
    variables: { first },
  });
  const { data } = await response.json();
  return (data?.collections?.nodes ?? []).map((c) => ({
    id: c.id,
    title: c.title,
    handle: c.handle,
    productsCount: c.productsCount?.count ?? 0,
  }));
}

export async function fetchProducts(admin, { first = 50, query = "", after } = {}) {
  const response = await admin.graphql(PRODUCTS_QUERY, {
    variables: { first, query: query || null, after: after || null },
  });
  const { data } = await response.json();

  const nodes = data?.products?.nodes ?? [];
  return {
    products: nodes.map(normalizeProduct),
    pageInfo: data?.products?.pageInfo ?? { hasNextPage: false, endCursor: null },
  };
}

export function normalizeProduct(node) {
  const price = node.priceRangeV2?.minVariantPrice;
  return {
    id: node.id,
    title: node.title,
    handle: node.handle,
    status: node.status,
    imageUrl: node.featuredImage?.url ?? null,
    imageAlt: node.featuredImage?.altText ?? node.title,
    priceAmount: price?.amount ?? "0",
    currencyCode: price?.currencyCode ?? "USD",
    variantId: node.variants?.nodes?.[0]?.id ?? null,
    availableForSale: node.variants?.nodes?.[0]?.availableForSale ?? false,
  };
}

export { formatMoney } from "../utils/money";