import React from "react";
import Modal from "../../ui/Modal/Modal";
import ProjectFinancialTransferModalForm from "./ProjectFinancialTransferModalForm";

export default function ProjectFinancialTransferModal({
  projectID,
  isOpen,
  onClose,
  mode = "create", // "create" | "update"
  initialData = null,
}) {
  const isUpdateMode = mode === "update";
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isUpdateMode ? "تعديل التحويل المالي" : "إنشاء تحويل مالي جديد"}
      size="xl"
      closeOnOverlayClick={false}
    >
      <ProjectFinancialTransferModalForm
        projectID={projectID}
        mode={mode}
        initialData={initialData}
        onClose={onClose}
      />
    </Modal>
  );
}