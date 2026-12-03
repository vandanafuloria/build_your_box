export const BYB_BOX_META_TYPE = "$app:byb_box";
export const DEFAULT_DRAFT_HANDLE = "current-draft";

const LIST_BOXES = `#graphql
  query BybListBoxes($type: String!) {
    metaobjects(type: $type, first: 50) {
      nodes {
        id
        handle
        updatedAt
        fields {
          key
          value
        }
      }
    }
  }`;

const GET_BOX = `#graphql
  query BybGetBox($type: String!, $handle: String!) {
    metaobjectByHandle(handle: { type: $type, handle: $handle }) {
      id
      handle
      fields {
        key
        value
      }
    }
  }`;

const UPSERT_BOX = `#graphql
  mutation BybUpsertBox($handle: MetaobjectHandleInput!, $values: JSON!) {
    metaobjectUpsert(handle: $handle, values: $values) {
      metaobject {
        id
        handle
        fields {
          key
          value
        }
      }
      userErrors {
        field
        message
      }
    }
  }`;

export function fieldsToObject(fields) {
  const out = {};
  for (const f of fields ?? []) {
    if (f.key === "addon_product_ids") {
      try {
        out[f.key] = JSON.parse(f.value || "[]");
      } catch {
        out[f.key] = [];
      }
    } else if (f.key === "max_items") {
      out[f.key] = Number.parseInt(f.value, 10) || 5;
    } else {
      out[f.key] = f.value ?? "";
    }
  }
  return out;
}

export function boxToForm(fields) {
  const data = fieldsToObject(fields);
  return {
    boxName: data.box_name || "",
    heading: data.heading || "Build Your Box",
    description: data.description || "",
    maxItems: data.max_items || 5,
    status: data.status || "draft",
    hamperProductId: data.hamper_product_id || "",
    addonProductIds: Array.isArray(data.addon_product_ids)
      ? data.addon_product_ids
      : [],
  };
}

export async function listBoxes(admin) {
  const response = await admin.graphql(LIST_BOXES, {
    variables: { type: BYB_BOX_META_TYPE },
  });
  const { data } = await response.json();
  const nodes = data?.metaobjects?.nodes ?? [];
  return nodes.map((node) => ({
    id: node.id,
    handle: node.handle,
    updatedAt: node.updatedAt,
    ...boxToForm(node.fields),
  }));
}

export async function getBoxByHandle(admin, handle = DEFAULT_DRAFT_HANDLE) {
  const response = await admin.graphql(GET_BOX, {
    variables: { type: BYB_BOX_META_TYPE, handle },
  });
  const { data } = await response.json();
  const node = data?.metaobjectByHandle;
  if (!node) return null;
  return {
    id: node.id,
    handle: node.handle,
    ...boxToForm(node.fields),
  };
}

export function slugifyHandle(name) {
  const base = (name || "box")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return base.slice(0, 48) || "box";
}

export async function getActiveBoxForStorefront(admin) {
  const boxes = await listBoxes(admin);
  const published = boxes.filter(
    (b) => b.status === "published" && b.handle !== DEFAULT_DRAFT_HANDLE,
  );
  if (published.length) {
    published.sort(
      (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
    );
    return published[0];
  }
  return getBoxByHandle(admin, DEFAULT_DRAFT_HANDLE);
}

export async function saveBox(admin, { handle, status, ...form }) {
  const saveHandle = handle || DEFAULT_DRAFT_HANDLE;
  const values = {
    box_name: form.boxName || "",
    heading: form.heading || "",
    description: form.description || "",
    max_items: form.maxItems ?? 5,
    status: status || "draft",
    hamper_product_id: form.hamperProductId || "",
    addon_product_ids: form.addonProductIds ?? [],
  };

  const response = await admin.graphql(UPSERT_BOX, {
    variables: {
      handle: { type: BYB_BOX_META_TYPE, handle: saveHandle },
      values,
    },
  });
  const { data, errors } = await response.json();
  if (errors?.length) {
    throw new Error(errors.map((e) => e.message).join(", "));
  }
  const result = data?.metaobjectUpsert;
  if (result?.userErrors?.length) {
    throw new Error(result.userErrors.map((e) => e.message).join(", "));
  }
  if (!result?.metaobject) {
    throw new Error(
      "Metaobject was not saved. Run shopify app dev (or deploy) so byb_box definitions sync to this store.",
    );
  }
  return result.metaobject;
}