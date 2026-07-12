import React, { useState } from "react";
import ReactDOM from "react-dom";
import { BsEye, BsTrash2 } from "react-icons/bs";
import { BiEdit } from "react-icons/bi";
import { NavLink } from "react-router";
import Can from "../Can/Can";

export default function ActionButtons({
  row,
  viewUrl,
  editUrl,
  onDelete,
  permissionPrefix = "",
  unitId,
  extraActions = [],
  extraInlineButtons = [],
  showDropdown = true,
}) {
  const [dropdown, setDropdown] = useState(null);

  const handleDropdownClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dropdownWidth = 256;
    let left = rect.left + rect.width / 2 - dropdownWidth / 2;
    const viewportWidth = window.innerWidth;
    if (left < 0) left = 0;
    if (left + dropdownWidth > viewportWidth) left = viewportWidth - dropdownWidth;
    setDropdown({
      rowId: row._id,
      rowData: row,
      position: { top: rect.bottom + window.scrollY, left: left + window.scrollX },
    });
  };

  const btnClass = (color) =>
    `p-2 rounded-md hover:bg-${color}/10 text-${color} transition-colors`;

  const viewAction = viewUrl ? (
    <Can action={`${permissionPrefix}:read`} unitId={unitId}>
      <NavLink to={viewUrl}>
        <button className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title="عرض">
          <BsEye className="w-4 h-4" />
        </button>
      </NavLink>
    </Can>
  ) : null;

  const editAction = editUrl ? (
    <Can action={`${permissionPrefix}:update`} unitId={unitId}>
      <NavLink to={editUrl}>
        <button className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors" title="تعديل">
          <BiEdit className="w-4 h-4" />
        </button>
      </NavLink>
    </Can>
  ) : null;

  const deleteAction = onDelete ? (
    <Can action={`${permissionPrefix}:delete`} unitId={unitId}>
      <button
        onClick={() => onDelete(row._id)}
        className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors"
        title="حذف"
      >
        <BsTrash2 className="w-4 h-4" />
      </button>
    </Can>
  ) : null;

  const dropdownAction = showDropdown && extraActions.length > 0 ? (
    <Can action={`${permissionPrefix}:update`} unitId={unitId}>
      <button
        className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border"
        title="إجراءات إضافية"
        onClick={handleDropdownClick}
      >
        <svg stroke="currentColor" fill="none" strokeWidth="1.5" viewBox="0 0 24 24"
             className="w-4 h-4" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5M12 17.25h8.25" />
        </svg>
      </button>
    </Can>
  ) : null;

  const allButtons = [viewAction, editAction, dropdownAction, ...extraInlineButtons, deleteAction].filter(Boolean);

  return (
    <>
      <div className="flex items-center justify-center gap-1">
        {allButtons.map((btn, i) => (
          <React.Fragment key={i}>{btn}</React.Fragment>
        ))}
      </div>

      {dropdown && ReactDOM.createPortal(
        <div
          className="fixed z-[9999]"
          style={{ top: dropdown.position.top, left: dropdown.position.left }}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="w-48 rounded-md border bg-white shadow-md p-1 flex flex-col gap-1"
               onClick={() => setDropdown(null)}>
            {extraActions.map((action, i) => (
              <button
                key={i}
                onClick={() => { action.onClick?.(row); setDropdown(null); }}
                disabled={action.disabled}
                className={`w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] focus:outline-none ${
                  action.disabled
                    ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
                    : `hover:bg-${action.color || "blue"}-50`
                }`}
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
