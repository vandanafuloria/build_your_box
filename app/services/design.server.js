import { normalizeDesign } from "../constants/design";
import { getShopId } from "./placement.server";

export { normalizeDesign };

export const DESIGN_METAFIELD = {
  namespace: "$app",
  key: "byb_design",
};

const GET_DESIGN = `#graphql
  query BybShopDesign($namespace: String!) {
    shop {
      design: metafield(namespace: $namespace, key: "byb_design") {
        jsonValue
      }
    }
  }
`;

const METAFIELDS_SET = `#graphql
  mutation BybDesignSet($metafields: [MetafieldsSetInput!]!) {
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

export async function getDesign(admin) {
  const response = await admin.graphql(GET_DESIGN, {
    variables: { namespace: "$app" },
  });
  const { data } = await response.json();
  return normalizeDesign(data?.shop?.design?.jsonValue);
}

export async function saveDesign(admin, design) {
  const shopId = await getShopId(admin);
  const normalized = {
    ...normalizeDesign(design),
    updated_at: new Date().toISOString(),
  };

  const response = await admin.graphql(METAFIELDS_SET, {
    variables: {
      metafields: [
        {
          ownerId: shopId,
          namespace: DESIGN_METAFIELD.namespace,
          key: DESIGN_METAFIELD.key,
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