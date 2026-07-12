import React from "react";
import Modal from "../../ui/Modal/Modal";
import StepBOQBranchForm from "./StepBOQBranchForm";

export default function StepBOQBranchModal({
  billID,
  isOpen,
  onClose,
  step = "next", // "next" | "prev"
  initialData = null,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={step === "next" ? "رفع المقايسة" : "استيفاء المقايسة"}
      size="xl"
      closeOnOverlayClick={false}
    >
      <StepBOQBranchForm
        onClose={onClose}
        billID={billID}
        step={step}
        initialData={initialData}
      />
    </Modal>
  );
}
