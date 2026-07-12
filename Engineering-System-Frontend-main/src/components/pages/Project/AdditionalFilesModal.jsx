import React from "react";
import ContractPermissionsForm from "./ContractPermissionsForm";
import Modal from "../../ui/Modal/Modal";
import PresentationFileForm from "./PresentationFileForm";
import AerialPhotographyFileForm from "./AerialPhotographyFileForm";
import NetworkBudgetFileForm from "./NetworkBudgetFileForm";
import SiteHandoverFileForm from "./SiteHandoverFileForm";
import SecurityApprovalFileForm from "./SecurityApprovalFileForm";
import EstimatedCostFileForm from "./EstimatedCostFileForm";

export default function AdditionalFilesModal({
  projectID,
  isOpen,
  onClose,
  modalFor = "presentationFile", //"presentationFile" |"aerialPhotographyFile" | "networkBudgetFile" | "siteHandoverFile" | "securityApprovalFile" | "estimatedCostFile"
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        modalFor === "presentationFile" 
          ? "ملف العرض" 
          : modalFor === "aerialPhotographyFile"
          ? "ملف التصوير الجوي"
          : modalFor === "networkBudgetFile"
          ? "ملف الميزانية الشبكة"
          : modalFor === "siteHandoverFile"
          ? "ملف استلام الموقع"
          : modalFor === "securityApprovalFile"
          ? "ملف تصديق الامانة"
          : "ملف التكلفة التقديرية"
      }
      size="xl"
      closeOnOverlayClick={false}
    >
      {modalFor === "presentationFile" && (
        <PresentationFileForm onClose={onClose} projectID={projectID} />
      )}
      {modalFor === "aerialPhotographyFile" && (
        <AerialPhotographyFileForm onClose={onClose} projectID={projectID} />
      )}
      {modalFor === "networkBudgetFile" && (
        <NetworkBudgetFileForm onClose={onClose} projectID={projectID} />
      )}
      {modalFor === "siteHandoverFile" && (
        <SiteHandoverFileForm onClose={onClose} projectID={projectID} />
      )}
      {modalFor === "securityApprovalFile" && (
        <SecurityApprovalFileForm onClose={onClose} projectID={projectID} />
      )}
      {modalFor === "estimatedCostFile" && (
        <EstimatedCostFileForm onClose={onClose} projectID={projectID} />
      )}
    </Modal>
  );
}
