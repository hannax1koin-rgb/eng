import React, { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import toast from "react-hot-toast";
import { FiChevronDown, FiChevronLeft, FiRefreshCcw, FiSave, FiSearch, FiShield, FiX } from "react-icons/fi";
import { getUser, getUsers } from "../../../api/userAPI";
import {
  getUserUiPermissions,
  updateUserUiPermissions,
} from "../../../api/uiPermissionsAPI";
import { fetchPermissionGroups, assignPermissionGroupsToUser } from "../../../api/permissionGroupsAPI";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Loading from "../../common/Loading/Loading";
import PageTitle from "../../ui/PageTitle/PageTitle";
import {
  UI_PERMISSION_ACTIONS,
  loadPermissionData,
} from "../../../utils/uiPermissionRegistry";
import { normalizeUiPermissionRegistryForDisplay } from "../../../utils/uiPermissionDisplay";

const ACTION_LABELS = {
  view: "عرض",
  create: "إضافة",
  update: "تعديل",
  delete: "حذف",
  print: "طباعة",
  export: "تصدير",
  approve: "اعتماد",
  enable: "تفعيل",
  readonly: "قراءة فقط",
  hide: "إخفاء",
};

const TYPE_LABELS = {
  section: "منظومة",
  group: "مجموعة",
  page: "صفحة",
  route: "مسار",
  tab: "تبويب",
  field: "حقل",
  label: "نص",
  button: "زر",
  table: "جدول",
};

const getNodeGrant = (grants, id) => grants?.[id] || {};

const getEffectiveAction = (grants, node, action, inheritedValue = false) => {
  const ownValue = getNodeGrant(grants, node.id)[action];
  return typeof ownValue === "boolean" ? ownValue : inheritedValue;
};

const filterTree = (nodes, search) => {
  const query = search.trim().toLowerCase();
  if (!query) return nodes;

  return nodes
    .map((node) => {
      const children = filterTree(node.children || [], query);
      const matches = `${node.label} ${node.id} ${node.path || ""}`.toLowerCase().includes(query);
      if (!matches && children.length === 0) return null;
      return { ...node, children };
    })
    .filter(Boolean);
};

const collectNodeIds = (nodes, ids = []) => {
  nodes.forEach((node) => {
    ids.push(node.id);
    if (node.children?.length) collectNodeIds(node.children, ids);
  });
  return ids;
};

const collectActionCascade = (node, action, checked, updates = {}) => {
  updates[node.id] = {
    ...(updates[node.id] || {}),
    [action]: checked,
  };

  (node.children || []).forEach((child) =>
    collectActionCascade(child, action, checked, updates)
  );

  return updates;
};

const isDefaultExpanded = (node, depth) => {
  const id = String(node.id || "");
  return (
    depth < 1 ||
    id === "page:/boq-workflow" ||
    id === "group:/boq-workflow:stage-work-pages" ||
    id.startsWith("route:/boq-workflow/steps/")
  );
};

function PermissionNode({
  node,
  grants,
  inherited = {},
  expanded,
  onToggleExpand,
  onToggleAction,
  depth = 0,
}) {
  const isExpanded = expanded[node.id] ?? isDefaultExpanded(node, depth);
  const hasChildren = node.children?.length > 0;
  const ownGrant = getNodeGrant(grants, node.id);
  const effective = UI_PERMISSION_ACTIONS.reduce((acc, action) => {
    acc[action] = getEffectiveAction(grants, node, action, inherited[action] || false);
    return acc;
  }, {});

  return (
    <div className="border-b border-gray-100 last:border-b-0">
      <div
        className="grid items-center gap-3 px-3 py-2"
        style={{ gridTemplateColumns: "minmax(260px, 1fr) repeat(10, minmax(58px, 72px))" }}
      >
        <div className="flex min-w-0 items-center gap-2" style={{ paddingRight: `${depth * 16}px` }}>
          {hasChildren ? (
            <button
              type="button"
              onClick={() => onToggleExpand(node.id)}
              className="rounded-md p-1 text-gray-600 hover:bg-gray-100"
              aria-label={isExpanded ? "طي" : "فتح"}
            >
              {isExpanded ? <FiChevronDown /> : <FiChevronLeft />}
            </button>
          ) : (
            <span className="w-6" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium text-gray-800">{node.label}</span>
              <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                {TYPE_LABELS[node.type] || node.type}
              </span>
            </div>
            <div className="truncate text-xs text-gray-500">{node.id}</div>
          </div>
        </div>

        {UI_PERMISSION_ACTIONS.map((action) => {
          const hasOverride = typeof ownGrant[action] === "boolean";
          return (
            <label
              key={action}
              className={`flex h-8 items-center justify-center rounded border text-xs ${
                hasOverride ? "border-primary-300 bg-primary-50" : "border-gray-200 bg-white"
              }`}
              title={hasOverride ? "قيمة مخصصة" : "موروثة من الأب"}
            >
              <input
                type="checkbox"
                checked={!!effective[action]}
                onChange={(event) => onToggleAction(node, action, event.target.checked)}
                className="h-4 w-4 accent-primary-600"
              />
            </label>
          );
        })}
      </div>

      {hasChildren && isExpanded && (
        <div>
          {node.children.map((child) => (
            <PermissionNode
              key={child.id}
              node={child}
              grants={grants}
              inherited={effective}
              expanded={expanded}
              onToggleExpand={onToggleExpand}
              onToggleAction={onToggleAction}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function UserPermissions() {
  const { id: routeUserId } = useParams();
  const [selectedUserId, setSelectedUserId] = useState(routeUserId || "");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState({});
  const [draftGrants, setDraftGrants] = useState(null);
  const [displayPermissionRegistry, setDisplayPermissionRegistry] = useState(null);
  // Permission groups assignment state
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);
  const [groupsInitialized, setGroupsInitialized] = useState(false);

  const registryPromiseRef = useRef(null);
  useEffect(() => {
    if (registryPromiseRef.current) return;
    registryPromiseRef.current = loadPermissionData().then((mod) => {
      setDisplayPermissionRegistry(normalizeUiPermissionRegistryForDisplay(mod.uiPermissionRegistry));
    });
  }, []);

  const usersQuery = useQuery({
    queryKey: ["ui-permissions-users"],
    queryFn: () => getUsers({ page: 1, limit: 1000, isDeleted: false }),
  });

  const singleUserQuery = useQuery({
    queryKey: ["user", routeUserId],
    queryFn: () => getUser({ id: routeUserId }),
    enabled: !!routeUserId,
  });

  // All available permission groups
  const groupsQuery = useQuery({
    queryKey: ["permission-groups-all"],
    queryFn: () => fetchPermissionGroups({ limit: 1000 }),
  });
  const allGroups = groupsQuery.data?.data || [];

  const selectedUser = useMemo(() => {
    if (routeUserId && singleUserQuery.data?.data) {
      return singleUserQuery.data.data;
    }
    const users = usersQuery.data?.data || usersQuery.data?.users || [];
    return users.find((user) => user._id === selectedUserId);
  }, [routeUserId, singleUserQuery.data, selectedUserId, usersQuery.data]);

  // Sync selected groups from user data when user loads
  useEffect(() => {
    if (!selectedUser || groupsInitialized) return;
    const ids = (selectedUser.permissionGroups || []).map((g) => g._id || g);
    setSelectedGroupIds(ids);
    setGroupsInitialized(true);
  }, [selectedUser, groupsInitialized]);

  // Reset groups state when user changes
  useEffect(() => {
    setGroupsInitialized(false);
    setSelectedGroupIds([]);
  }, [selectedUserId]);

  const assignGroupsMutation = useMutation({
    mutationFn: () => assignPermissionGroupsToUser({ userId: selectedUserId, groupIds: selectedGroupIds }),
    onSuccess: () => {
      toast.success("تم حفظ مجموعات الصلاحيات بنجاح");
      singleUserQuery.refetch();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "تعذر حفظ مجموعات الصلاحيات");
    },
  });

  const toggleGroup = (id) => {
    setSelectedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const permissionsQuery = useQuery({
    queryKey: ["ui-permissions", selectedUserId],
    queryFn: () => getUserUiPermissions(selectedUserId),
    enabled: !!selectedUserId,
  });
  const activeGrants = draftGrants || permissionsQuery.data?.grants || {};

  const saveMutation = useMutation({
    mutationFn: () =>
      updateUserUiPermissions({
        id: selectedUserId,
        uiPermissions: { version: 1, grants: activeGrants },
      }),
    onSuccess: () => {
      toast.success("تم حفظ صلاحيات المستخدم بنجاح");
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "تعذر حفظ الصلاحيات");
    },
  });

  const users = usersQuery.data?.data || usersQuery.data?.users || [];
  const filteredTree = useMemo(() => {
    if (!displayPermissionRegistry) return [];
    return filterTree(displayPermissionRegistry, search);
  }, [displayPermissionRegistry, search]);

  const toggleAction = (node, action, checked) => {
    setDraftGrants((current) => {
      const baseGrants = current || activeGrants;
      const updates = collectActionCascade(node, action, checked);
      const nextGrants = { ...baseGrants };

      Object.entries(updates).forEach(([nodeId, grantUpdate]) => {
        nextGrants[nodeId] = {
          ...(nextGrants[nodeId] || {}),
          ...grantUpdate,
        };
      });

      return nextGrants;
    });
  };

  const resetDraft = () => {
    setDraftGrants(null);
    toast.success("تم تجاهل التغييرات غير المحفوظة");
  };

  const expandAll = () => {
    const ids = collectNodeIds(filteredTree);
    setExpanded(ids.reduce((acc, id) => ({ ...acc, [id]: true }), {}));
  };

  const collapseAll = () => {
    setExpanded({});
  };

  return (
    <section className="space-y-5 py-6" dir="rtl">
      <PageTitle
        title={`صلاحيات المستخدم${selectedUser ? ` - ${selectedUser.fullNameArabic || selectedUser.fullNameEnglish || selectedUser.username}` : ""}`}
        subTitle="إدارة صلاحيات الواجهة على مستوى المنظومة والصفحة والتبويب والحقل والزر"
      />

      {/* ─── Permission Groups Assignment Panel ─── */}
      {selectedUserId && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <FiShield className="text-primary-600" size={18} />
            <h3 className="font-semibold text-gray-800 text-sm">مجموعات الصلاحيات المعيّنة</h3>
          </div>

          {groupsQuery.isLoading ? (
            <p className="text-sm text-gray-400">جاري تحميل المجموعات...</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2 mb-4">
                {allGroups.map((group) => {
                  const isSelected = selectedGroupIds.includes(group._id);
                  return (
                    <button
                      key={group._id}
                      type="button"
                      onClick={() => toggleGroup(group._id)}
                      className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                        isSelected
                          ? "bg-primary-600 text-white border-primary-600 shadow-sm"
                          : "bg-white text-gray-600 border-gray-300 hover:border-primary-400 hover:text-primary-600"
                      }`}
                    >
                      {group.name}
                      {isSelected && <FiX size={12} className="pointer-events-none" />}
                    </button>
                  );
                })}
                {allGroups.length === 0 && (
                  <p className="text-xs text-gray-400 italic">لا توجد مجموعات صلاحيات متاحة. أنشئ مجموعات من صفحة مجموعات الصلاحيات أولاً.</p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  {selectedGroupIds.length === 0
                    ? "لم يتم تحديد أي مجموعة"
                    : `${selectedGroupIds.length} مجموعة محددة`}
                </p>
                <Button
                  icon={<FiSave className="pointer-events-none" />}
                  onClick={() => assignGroupsMutation.mutate()}
                  loading={assignGroupsMutation.isPending}
                  disabled={assignGroupsMutation.isPending}
                >
                  حفظ المجموعات
                </Button>
              </div>
            </>
          )}
        </Card>
      )}

      {!routeUserId && (
        <Card className="p-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(280px,420px)_1fr]">
            <label className="space-y-2">
              <span className="text-sm font-medium text-gray-700">اختر المستخدم</span>
              <select
                value={selectedUserId}
                onChange={(event) => {
                  setSelectedUserId(event.target.value);
                  setDraftGrants(null);
                  setExpanded({});
                }}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                disabled={usersQuery.isLoading}
              >
                <option value="">اختر مستخدم...</option>
                {users.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.fullNameArabic || user.fullNameEnglish || user.username}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-3 md:grid-cols-[1fr_auto]">
              <label className="space-y-2">
                <span className="text-sm font-medium text-gray-700">بحث داخل الشجرة</span>
                <div className="relative">
                  <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="ابحث باسم الصفحة أو المفتاح..."
                    className="w-full rounded-md border border-gray-300 bg-white py-2 pr-9 pl-3 text-sm focus:border-primary-500 focus:outline-none"
                  />
                </div>
              </label>

              <div className="flex items-end gap-2">
                <Button variant="outline" onClick={expandAll}>فتح الكل</Button>
                <Button variant="outline" onClick={collapseAll}>طي الكل</Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {usersQuery.isError && !routeUserId && (
        <Card className="p-4 text-red-600">تعذر تحميل قائمة المستخدمين</Card>
      )}

      {!displayPermissionRegistry && (
        <Card className="p-8 text-center">جاري تحميل شجرة الصلاحيات...</Card>
      )}

      {displayPermissionRegistry && !selectedUserId && (
        <Card className="p-8 text-center text-gray-500">
          اختر مستخدما لعرض شجرة الصلاحيات التفصيلية.
        </Card>
      )}

      {displayPermissionRegistry && selectedUserId && permissionsQuery.isLoading && <Loading />}

      {displayPermissionRegistry && selectedUserId && permissionsQuery.isError && (
        <Card className="p-4 text-red-600">تعذر تحميل صلاحيات هذا المستخدم</Card>
      )}

      {displayPermissionRegistry && selectedUserId && !permissionsQuery.isLoading && !permissionsQuery.isError && (
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
            <div>
              <h2 className="font-bold text-gray-800">
                {selectedUser?.fullNameArabic || selectedUser?.fullNameEnglish || selectedUser?.username}
              </h2>
              <p className="text-xs text-gray-500">
                المربعات ذات الخلفية الملونة هي قيم مخصصة، والباقي يرث من المستوى الأعلى.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" icon={<FiRefreshCcw />} onClick={resetDraft}>
                تجاهل
              </Button>
              <Button
                icon={<FiSave />}
                onClick={() => saveMutation.mutate()}
                loading={saveMutation.isPending}
              >
                حفظ الصلاحيات
              </Button>
            </div>
          </div>

          <div className="overflow-auto">
            <div className="min-w-[980px]">
              <div
                className="sticky top-0 z-10 grid gap-3 border-b border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600"
                style={{ gridTemplateColumns: "minmax(260px, 1fr) repeat(10, minmax(58px, 72px))" }}
              >
                <div>العنصر</div>
                {UI_PERMISSION_ACTIONS.map((action) => (
                  <div key={action} className="text-center">{ACTION_LABELS[action]}</div>
                ))}
              </div>
              {filteredTree.map((node) => (
                <PermissionNode
                  key={node.id}
                  node={node}
                  grants={activeGrants}
                  expanded={expanded}
                  onToggleExpand={(id) => setExpanded((current) => ({ ...current, [id]: !current[id] }))}
                  onToggleAction={toggleAction}
                />
              ))}
            </div>
          </div>
        </Card>
      )}
    </section>
  );
}
