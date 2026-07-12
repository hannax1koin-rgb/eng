import React from "react";

export default function EmptyState({ title = "لا توجد بيانات", description, icon: Icon, action, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      {Icon && (
        <div className="mb-4 text-gray-300">
          <Icon />
        </div>
      )}
      <h3 className="text-lg font-bold text-gray-600 mb-2">{title}</h3>
      {description && <p className="text-sm text-gray-400 max-w-md">{description}</p>}
      {action && onAction && (
        <button
          onClick={onAction}
          className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700 transition-colors"
        >
          {action}
        </button>
      )}
    </div>
  );
}