import React, { useState, useEffect } from "react";
import Modal from "../../ui/Modal/Modal";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import FormField from "../../ui/FormField/FormField";
import UiPermissionTree from "./UiPermissionTree";
import { createPermissionGroup, updatePermissionGroup } from "../../../api/permissionGroupsAPI";
import { toast } from "react-hot-toast";
import { getFlatUiPermissionItems, getUiPermissionItemById } from "../../../utils/uiPermissionRegistry";

const deriveLegacyPermissions = (grants) => {
  const itemById = getUiPermissionItemById();
  if (!itemById) return [];
  const flatItems = getFlatUiPermissionItems() || [];

  const kebabToCamel = (str) => str.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const ACTION_MAP = { view: "read", create: "create", update: "update", delete: "delete" };
  const PATH_PREFIX_OVERRIDES = { "/subprocurements": "procurements" };
  const PATH_PERMISSION_OVERRIDES = {
    "/boq-workflow": {
      view: ["billOfQuantitie:read", "boqBranch:read"],
      update: ["billOfQuantitie:update"],
    },
    "/boq-branch": {
      view: ["boqBranch:read"],
      create: ["boqBranch:create"],
      update: ["boqBranch:update"],
      delete: ["boqBranch:delete"],
    },
  };
  const result = [];
  const hasAncestor = (item, ancestorId) => {
    let current = item;
    while (current?.parentId) {
      if (current.parentId === ancestorId) return true;
      current = itemById[current.parentId];
    }
    return false;
  };

  const getItemsForGrantKey = (key) => {
    const item = itemById[key];
    if (!item) return [];
    if (item.path) return [item];
    return flatItems.filter((candidate) =>
      candidate.type === "page" && candidate.path && hasAncestor(candidate, key)
    );
  };

  for (const [key, actions] of Object.entries(grants)) {
    const grantItems = getItemsForGrantKey(key);

    for (const item of grantItems) {
      const slug = item.path.replace(/^\//, "").split("/")[0];
      if (!slug) continue;
      const prefix = PATH_PREFIX_OVERRIDES[item.path] || kebabToCamel(slug);

      for (const [action, value] of Object.entries(actions)) {
        if (value !== true) continue;
        const overridePermissions = PATH_PERMISSION_OVERRIDES[item.path]?.[action];
        if (overridePermissions) {
          result.push(...overridePermissions);
          continue;
        }
        const legacyAction = ACTION_MAP[action];
        if (!legacyAction) continue;
        result.push(`${prefix}:${legacyAction}`);
      }
    }
  }

  return [...new Set(result)];
};

export default function PermissionGroupModal({ isOpen, onClose, groupToEdit, onSuccess }) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    grants: {},
  });
  const [extraPermissions, setExtraPermissions] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (groupToEdit) {
      setFormData({
        name: groupToEdit.name || "",
        description: groupToEdit.description || "",
        grants: groupToEdit.uiPermissions?.grants || {},
      });
      // Pre-fill extra permissions from existing group (excluding those derivable from grants)
      const existingPerms = groupToEdit.permissions || [];
      const derivable = new Set(deriveLegacyPermissions(groupToEdit.uiPermissions?.grants || {}));
      const extra = existingPerms.filter((p) => !derivable.has(p));
      setExtraPermissions(extra.join(", "));
    } else {
      setFormData({ name: "", description: "", grants: {} });
      setExtraPermissions("");
    }
  }, [groupToEdit, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleGrantsChange = (newGrantsOrUpdater) => {
    setFormData((prev) => ({
      ...prev,
      grants: typeof newGrantsOrUpdater === 'function' ? newGrantsOrUpdater(prev.grants) : newGrantsOrUpdater,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const derivedPermissions = deriveLegacyPermissions(formData.grants);
      const manualPerms = extraPermissions
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const allPermissions = [...new Set([...derivedPermissions, ...manualPerms])];
      const payload = {
        name: formData.name,
        description: formData.description,
        permissions: allPermissions,
        uiPermissions: {
            version: 1,
            grants: formData.grants,
        }
      };

      if (groupToEdit) {
        await updatePermissionGroup(groupToEdit._id, payload);
        toast.success("تم التعديل بنجاح");
      } else {
        await createPermissionGroup(payload);
        toast.success("تم الإنشاء بنجاح");
      }
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "حدث خطأ أثناء الحفظ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={groupToEdit ? "تعديل مجموعة صلاحيات" : "إنشاء مجموعة صلاحيات"} size="5xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="اسم المجموعة" required>
            <Input
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="مثال: مديري النظام، محاسبين..."
            />
          </FormField>
          <FormField label="الوصف">
            <Input
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="وصف مختصر لدور هذه المجموعة"
            />
          </FormField>
        </div>

        <div className="mt-4">
          <UiPermissionTree grants={formData.grants} onChange={handleGrantsChange} />
        </div>

        <div className="mt-4">
          <FormField label="صلاحيات إضافية (يدوية)">
            <textarea
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              rows={2}
              placeholder="management-projects:read, management-companies:read"
              value={extraPermissions}
              onChange={(e) => setExtraPermissions(e.target.value)}
              dir="ltr"
            />
          </FormField>
        </div>

        <div className="flex justify-end space-x-2 space-x-reverse pt-4 border-t border-gray-200">
          <Button variant="secondary" onClick={onClose} type="button" disabled={loading}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" isLoading={loading}>
            حفظ
          </Button>
        </div>
      </form>
    </Modal>
  );
}
