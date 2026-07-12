import React from "react";
import Modal from "../../ui/Modal/Modal";
import ProcurementNameInput from "../../ui/Input/InputforProc";
import Button from "../../ui/Button/Button";

export default function PurchaseOrderNumberModal({
  isOpen,
  onClose,
  procurement,
  purchaseOrderNumber,
  onPurchaseOrderNumberChange,
  onSubmit,
  isPending,
}) {
  if (!isOpen || !procurement) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="رقم أمر التوريد" size="md">
      <div className="space-y-4">
        <ProcurementNameInput
          label="رقم أمر التوريد"
          value={purchaseOrderNumber}
          onChange={onPurchaseOrderNumberChange}
        />

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            إلغاء
          </Button>
          <Button
            onClick={() => onSubmit({ purchaseOrderNumber })}
            disabled={isPending || !purchaseOrderNumber.trim()}
          >
            {isPending ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
