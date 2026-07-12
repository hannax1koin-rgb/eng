// Generated data lives in uiPermissionRegistry.data.js; this wrapper adds
// hand-maintained route aliases that are real app routes but missing from the
// generated source.
import {
  UI_PERMISSION_ACTIONS,
  flatUiPermissionItems as generatedFlatUiPermissionItems,
  uiPermissionItemById as generatedUiPermissionItemById,
  uiPermissionRegistry as generatedUiPermissionRegistry,
} from "./uiPermissionRegistry.data.js";

export { UI_PERMISSION_ACTIONS };

const createExtraNode = ({ id, type, label, path, children = [], ...rest }) => ({
  id,
  type,
  label,
  path,
  actions: UI_PERMISSION_ACTIONS,
  children,
  sidebarPath: type === "page" ? path : undefined,
  section: undefined,
  parent: null,
  sourceTitle: label,
  ...rest,
});

const createTabNode = ({ path, tabId, label, children = [] }) =>
  createExtraNode({
    id: `tab:${path}:${tabId}`,
    type: "tab",
    label,
    path,
    tabId,
    children,
  });

const MOVED_GENERATED_NODE_IDS = new Set(["page:/bulk-import"]);

const detailTabs = (path) => [
  createTabNode({ path, tabId: "reviewStatus", label: "موقف المراجعة" }),
  createTabNode({ path, tabId: "documents", label: "المستندات" }),
  createTabNode({ path, tabId: "disbursement", label: "موقف الصرف" }),
  createTabNode({ path, tabId: "materials", label: "موقف الخامات" }),
  createTabNode({ path, tabId: "variations", label: "مذكرات الخفض والرفع" }),
  createTabNode({ path, tabId: "changeLogs", label: "سجل التغيرات" }),
];

const EXTRA_UI_PERMISSION_NODES_BY_PARENT = {
  "page:/": [
    createTabNode({ path: "/", tabId: "المنصرف", label: "المنصرف" }),
    createTabNode({ path: "/", tabId: "متابعة-الافرع-والاقسام", label: "متابعة الافرع والاقسام" }),
    createTabNode({ path: "/", tabId: "معدلات-الأداء", label: "معدلات الأداء" }),
  ],
  "page:/management-director": [
    createTabNode({ path: "/management-director", tabId: "followup", label: "الصفحة الرئيسية" }),
    createTabNode({ path: "/management-director", tabId: "priorities", label: "الأولويات" }),
    createTabNode({ path: "/management-director", tabId: "payment", label: "بيان الصرف" }),
    createTabNode({ path: "/management-director", tabId: "home", label: "متابعة المهام والمواقف" }),
    createTabNode({ path: "/management-director", tabId: "performance", label: "معدلات الأداء" }),
    createTabNode({ path: "/management-director", tabId: "monitoring", label: "متابعة الأفرع والأقسام" }),
  ],
  "route:/contracts/read/:id": [
    ...detailTabs("/contracts/read/:id"),
  ],
  "route:/bill-of-quantitie/:id": [
    ...detailTabs("/bill-of-quantitie/:id"),
  ],
  "route:/boq-branch/:id": [
    createTabNode({ path: "/boq-branch/:id", tabId: "reviewStatus", label: "موقف المراجعة" }),
    createTabNode({ path: "/boq-branch/:id", tabId: "documents", label: "المستندات" }),
    createTabNode({ path: "/boq-branch/:id", tabId: "changeLogs", label: "سجل التغيرات" }),
  ],
  "section:home": [
    {
      id: "page:/management-director",
      type: "page",
      label: "لوحة التحكم",
      path: "/management-director",
      actions: UI_PERMISSION_ACTIONS,
      children: [],
      sidebarPath: "/management-director",
      section: "الصفحة الرئيسية",
      parent: null,
      sourceTitle: "لوحة التحكم",
    },
  ],
};

const EXTRA_ROOT_UI_PERMISSION_NODES = [
  createExtraNode({
    id: "section:data-entry",
    type: "section",
    label: "إدخال البيانات (الربط)",
    children: [
      createExtraNode({
        id: "page:/bulk-import",
        type: "page",
        label: "استرداد من إكسيل",
        path: "/bulk-import",
      }),
      createExtraNode({
        id: "page:/data-transfer-new",
        type: "page",
        label: "الإرسال والاستقبال",
        path: "/data-transfer-new",
      }),
      createExtraNode({
        id: "page:/pull-from-central",
        type: "page",
        label: "تحديث تمام الصرف",
        path: "/pull-from-central",
      }),
    ],
  }),
];

const normalizeExtraNode = (node) => {
  if (node.id !== "page:/management-director") return node;

  return {
    ...node,
    label: "لوحة التحكم",
    section: "الصفحة الرئيسية",
    sourceTitle: "لوحة التحكم",
  };
};

const omitMovedGeneratedNodes = (nodes) =>
  (nodes || [])
    .filter((node) => !MOVED_GENERATED_NODE_IDS.has(node.id))
    .map((node) => ({
      ...node,
      children: omitMovedGeneratedNodes(node.children),
    }));

const appendExtraNodes = (nodes, { includeRootExtras = false } = {}) => {
  const mappedNodes = nodes.map((node) => {
    const existingChildIds = new Set((node.children || []).map((child) => child.id));
    const extraChildren = (EXTRA_UI_PERMISSION_NODES_BY_PARENT[node.id] || []).filter(
      (child) => !existingChildIds.has(child.id)
    ).map((child) => appendExtraNodes([normalizeExtraNode(child)])[0]);

    return {
      ...node,
      children: [
        ...((node.children || []).length ? appendExtraNodes(node.children) : []),
        ...extraChildren,
      ],
    };
  });

  if (!includeRootExtras) return mappedNodes;

  const existingRootIds = new Set(mappedNodes.map((node) => node.id));
  const rootExtras = EXTRA_ROOT_UI_PERMISSION_NODES
    .filter((node) => !existingRootIds.has(node.id))
    .map((node) => appendExtraNodes([normalizeExtraNode(node)])[0]);

  return [...mappedNodes, ...rootExtras];
};

const flattenExtraNodes = (nodes, parentId = null) =>
  nodes.flatMap((node) => {
    const normalizedNode = normalizeExtraNode(node);
    const current = parentId ? [{ ...normalizedNode, parentId }] : [normalizedNode];
    return [
      ...current,
      ...flattenExtraNodes(normalizedNode.children || [], normalizedNode.id),
    ];
  });

const filteredGeneratedUiPermissionRegistry = omitMovedGeneratedNodes(generatedUiPermissionRegistry);
const filteredGeneratedFlatUiPermissionItems = generatedFlatUiPermissionItems.filter(
  (item) => !MOVED_GENERATED_NODE_IDS.has(item.id) && !MOVED_GENERATED_NODE_IDS.has(item.parentId)
);

export const uiPermissionRegistry = appendExtraNodes(filteredGeneratedUiPermissionRegistry, { includeRootExtras: true });

const existingFlatIds = new Set(filteredGeneratedFlatUiPermissionItems.map((item) => item.id));
const extraFlatUiPermissionItems = [
  ...EXTRA_ROOT_UI_PERMISSION_NODES.flatMap((node) => flattenExtraNodes([node])),
  ...Object.entries(EXTRA_UI_PERMISSION_NODES_BY_PARENT).flatMap(
    ([parentId, nodes]) => flattenExtraNodes(nodes, parentId)
  ),
].filter((item) => !existingFlatIds.has(item.id));

const filteredGeneratedUiPermissionItemById = Object.fromEntries(
  filteredGeneratedFlatUiPermissionItems.map((item) => [item.id, generatedUiPermissionItemById[item.id] || item])
);

export const flatUiPermissionItems = [
  ...filteredGeneratedFlatUiPermissionItems,
  ...extraFlatUiPermissionItems,
];

export const uiPermissionItemById = {
  ...filteredGeneratedUiPermissionItemById,
  ...Object.fromEntries(extraFlatUiPermissionItems.map((item) => [item.id, item])),
};

export const getUiPermissionPageKey = (path) => {
  if (!path) return null;
  const cleanPath = String(path).split('?')[0].split('#')[0];
  return `page:${cleanPath}`;
};

export const getUiPermissionTabKey = (path, tabId) => `tab:${path}:${tabId}`;
export const getUiPermissionFieldKey = (path, fieldId) => `field:${path}:${fieldId}`;
export const getUiPermissionButtonKey = (path, buttonId) => `button:${path}:${buttonId}`;

let _dataPromise = null;
let _data = {
  UI_PERMISSION_ACTIONS,
  uiPermissionRegistry,
  flatUiPermissionItems,
  uiPermissionItemById,
};

export function loadPermissionData() {
  if (!_dataPromise) {
    _dataPromise = Promise.resolve(_data);
  }
  return _dataPromise;
}

export function getUiPermissionRegistry() { return _data?.uiPermissionRegistry || null; }
export function getFlatUiPermissionItems() { return _data?.flatUiPermissionItems || null; }
export function getUiPermissionItemById() { return _data?.uiPermissionItemById || null; }
