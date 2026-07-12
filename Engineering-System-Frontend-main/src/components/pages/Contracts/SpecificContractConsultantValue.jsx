
import React from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getContract } from "../../../api/contractAPI";
import ConsultantValueModal from "./ConsultantValueModal";
import ThreeDot from "../../ui/ThreeDot/ThreeDot";
import { useNavigate } from "react-router-dom";

export default function SpecificContractConsultantValue() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: contract, isLoading, isError, error } = useQuery({
    queryKey: ["contract", id],
    queryFn: () => getContract(id),
    enabled: !!id, // Only run the query if id is available
  });

  const handleSuccess = () => {
    // After successful update, navigate back to the contracts page or specific contract details
    navigate(`/contracts/read/${id}`); 
  };

  const handleClose = () => {
    navigate(`/contracts/read/${id}`);
  };

  if (isLoading) {
    return (
      <div className="h-64 flex justify-center items-center">
        <ThreeDot
          variant="brick-stack"
          color="var(--color-primary-600)"
          size="small"
          text="جاري تحميل بيانات العقد..."
          textColor="var(--color-primary-600)"
        />
      </div>
    );
  }

  if (isError) {
    return <div className="text-red-500">Error loading contract: {error.message}</div>;
  }

  if (!contract) {
    return <div className="text-gray-500">Contract not found.</div>;
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">قيمة الاستشاري للعقد: {contract.name}</h1>
      <ConsultantValueModal
        isOpen={true} // Always open when this page is accessed
        onClose={handleClose}
        contract={contract}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
