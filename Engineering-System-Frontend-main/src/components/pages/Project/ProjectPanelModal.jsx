import React from "react";
import Modal from "../../ui/Modal/Modal";
import ProjectPanelModalForm from "./ProjectPanelModalForm";

export default function ProjectPanelModal({
  projectID,
  isOpen,
  onClose,
  mode = "create", // "create" (v1) or "update" (v2)
  initialData = null,
}) {
  const isUpdateMode = mode === "update";
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isUpdateMode ? "إضافة نسخة ثانية للوحة" : "إضافة لوحة جديدة"}
      size="xl"
      closeOnOverlayClick={false}
    >
      <ProjectPanelModalForm
        projectID={projectID}
        mode={mode}
        initialData={initialData}
        onClose={onClose}
      />
    </Modal>
  );
}