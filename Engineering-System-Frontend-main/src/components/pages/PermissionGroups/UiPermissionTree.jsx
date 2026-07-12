import React, { useState, useMemo } from "react";
import { uiPermissionRegistry, UI_PERMISSION_ACTIONS } from "../../../utils/uiPermissionRegistry";
import { normalizeUiPermissionRegistryForDisplay } from "../../../utils/uiPermissionDisplay";
import { FaChevronDown, FaChevronLeft } from "react-icons/fa";

const ACTION_LABELS = {
  view: "عرض",
  create: "إنشاء",
  update: "تعديل",
  delete: "حذف",
  print: "طباعة",
  export: "تصدير",
  approve: "اعتماد",
  enable: "تفعيل",
  readonly: "قراءة فقط",
  hide: "إخفاء",
};

const collectActionCascade = (node, action, checked, updates = {}) => {
  const updatedGrant = {
    ...(updates[node.id] || {}),
    [action]: checked,
  };

  if (checked && action !== "view" && node.actions?.includes("view")) {
    updatedGrant.view = true;
  }

  updates[node.id] = updatedGrant;
  (node.children || []).forEach((child) =>
    collectActionCascade(child, action, checked, updates)
  );

  return updates;
};

const TreeNode = ({ node, grants, onGrantChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleOpen = () => setIsOpen((prev) => !prev);

  const handleActionChange = (action, checked) => {
    const currentGrant = grants[node.id] || {};
    const updatedGrant = { ...currentGrant, [action]: checked };

    // If granting any action, auto-grant "view"
    if (checked && action !== "view") {
       updatedGrant["view"] = true;
    }

    onGrantChange({
      ...collectActionCascade(node, action, checked),
      [node.id]: updatedGrant,
    });
  };

  const hasChildren = node.children && node.children.length > 0;
  
  // Render actions for this node
  const renderActions = () => {
    return node.actions.map((action) => {
      const isChecked = !!(grants[node.id] && grants[node.id][action]);
      return (
        <label key={action} className="flex items-center space-x-2 space-x-reverse ml-4 text-sm whitespace-nowrap">
          <input
            type="checkbox"
            className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            checked={isChecked}
            onChange={(e) => handleActionChange(action, e.target.checked)}
          />
          <span className="text-gray-700">{ACTION_LABELS[action] || action}</span>
        </label>
      );
    });
  };

  return (
    <div className="mr-4 mt-2 border-r-2 border-gray-100 pr-4">
      <div className="flex items-center py-1">
        {hasChildren ? (
          <button
            type="button"
            onClick={toggleOpen}
            className="text-gray-500 hover:text-gray-700 focus:outline-none w-5 h-5 flex items-center justify-center ml-2"
          >
            {isOpen ? <FaChevronDown size={12} /> : <FaChevronLeft size={12} />}
          </button>
        ) : (
          <span className="w-7"></span> // placeholder for alignment
        )}
        <span className="font-medium text-gray-800 ml-4 min-w-[200px]">{node.label}</span>
        
        <div className="flex flex-wrap gap-2 flex-1">
          {renderActions()}
        </div>
      </div>

      {isOpen && hasChildren && (
        <div className="mt-1">
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} grants={grants} onGrantChange={onGrantChange} />
          ))}
        </div>
      )}
    </div>
  );
};

export default function UiPermissionTree({ grants = {}, onChange }) {
  const displayRegistry = useMemo(
    () => normalizeUiPermissionRegistryForDisplay(uiPermissionRegistry),
    []
  );

  const handleGrantChange = (updates) => {
    onChange((prevGrants) => {
      const nextGrants = { ...prevGrants };

      Object.entries(updates).forEach(([nodeId, grantUpdate]) => {
        nextGrants[nodeId] = {
          ...(nextGrants[nodeId] || {}),
          ...grantUpdate,
        };
      });

      return nextGrants;
    });
  };

  const handleSelectAllView = () => {
    onChange((prevGrants) => {
      const newGrants = { ...prevGrants };
      const grantAllView = (nodes) => {
          nodes.forEach(node => {
              if (node.actions.includes("view")) {
                  newGrants[node.id] = { ...(newGrants[node.id] || {}), view: true };
              }
              if (node.children) grantAllView(node.children);
          });
      };
      grantAllView(uiPermissionRegistry);
      return newGrants;
    });
  };

  const handleClearAll = () => {
    onChange({});
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
      <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <h3 className="font-semibold text-gray-700">شجرة صلاحيات الواجهة (UI Permissions)</h3>
        <div className="flex space-x-2 space-x-reverse">
            <button
                type="button"
                onClick={handleSelectAllView}
                className="px-3 py-1 bg-blue-50 text-blue-600 rounded text-sm hover:bg-blue-100"
            >
                منح عرض للكل
            </button>
            <button
                type="button"
                onClick={handleClearAll}
                className="px-3 py-1 bg-red-50 text-red-600 rounded text-sm hover:bg-red-100"
            >
                مسح الكل
            </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {displayRegistry.map((rootNode) => (
          <TreeNode
            key={rootNode.id}
            node={rootNode}
            grants={grants}
            onGrantChange={handleGrantChange}
          />
        ))}
      </div>
    </div>
  );
}
