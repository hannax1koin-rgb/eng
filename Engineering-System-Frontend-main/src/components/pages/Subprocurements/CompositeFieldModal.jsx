import React from "react";
import Modal from "../../ui/Modal/Modal";
import ProcurementNameInput from "../../ui/Input/InputforProc";
import Button from "../../ui/Button/Button";

export default function CompositeFieldModal({
  isOpen,
  onClose,
  procurement,
  title,
  label,
  value,
  onValueChange,
  onSubmit,
  isPending,
  showName = false,
}) {
  if (!isOpen || !procurement) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="space-y-4">
        <ProcurementNameInput label={label} value={value} onChange={onValueChange} />

        {showName && (
          <div>
            <label className="block text-sm font-medium text-body mb-1">الاسم</label>
            <div className="px-3 py-2.5 w-full text-sm text-heading bg-gray-50 rounded-lg border">
              {procurement.name || "-"}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            إلغاء
          </Button>
          <Button onClick={onSubmit} disabled={isPending || !value.trim()}>
            {isPending ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
