import React from "react";
import Modal from "../../ui/Modal/Modal";
import StepAuthenticationRequestForm from "./StepAuthenticationRequestForm";

export default function StepAuthenticationRequestModal({
  isOpen,
  onClose,
  requestId,
  step,
  currentStatus,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={step === "next" ? "رفع الطلب للمرحلة التالية" : "إعادة الطلب للاستيفاء"}
      size="xl"
      closeOnOverlayClick={false}
    >
      <StepAuthenticationRequestForm
        requestId={requestId}
        step={step}
        currentStatus={currentStatus}
        onClose={onClose}
      />
    </Modal>
  );
}