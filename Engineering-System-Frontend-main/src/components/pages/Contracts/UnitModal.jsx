import React, { useState, useEffect } from "react";
import Modal from "../../ui/Modal/Modal";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import { FaLayerGroup } from "react-icons/fa";

const UnitModal = ({ isOpen, onClose, onUpdateUnits, contract, isPending }) => {
  const [mainUnit, setMainUnit] = useState("");
  const [subUnit, setSubUnit] = useState("");

  const boq = contract?.billOfQuantities || {};
  const mainCompletion = boq.mainCompletion || contract?.mainCompletion || false;
  const subCompletion = boq.subCompletion || contract?.subCompletion || false;
  const completionPct = boq.completionPercentage || contract?.completionPercentage || 0;

  useEffect(() => {
    if (isOpen && contract) {
      setMainUnit(contract.mainUnit || "");
      setSubUnit(contract.subUnit || "");
    } else if (!isOpen) {
      setMainUnit("");
      setSubUnit("");
    }
  }, [isOpen, contract]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!mainUnit || !subUnit) return;
    onUpdateUnits({ mainUnit, subUnit });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة التمام الرئيسي والفرعي" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center">
            <p className="text-xs text-emerald-600 font-semibold">التمام الرئيسي</p>
            <p className={`text-lg font-extrabold ${mainCompletion ? "text-emerald-700" : "text-gray-400"}`}>
              {mainCompletion ? "✓ تم" : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-center">
            <p className="text-xs text-blue-600 font-semibold">التمام الفرعي</p>
            <p className={`text-lg font-extrabold ${subCompletion ? "text-blue-700" : "text-gray-400"}`}>
              {subCompletion ? "✓ تم" : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-violet-50 border border-violet-200 p-3 text-center">
            <p className="text-xs text-violet-600 font-semibold">نسبة الإنجاز</p>
            <p className="text-lg font-extrabold text-violet-700">{completionPct}%</p>
          </div>
        </div>

        <Input
          label="التمام الرئيسي (نص)"
          type="text"
          value={mainUnit}
          onChange={(e) => setMainUnit(e.target.value)}
          required
        />
        <Input
          label="التمام الفرعي (نص)"
          type="text"
          value={subUnit}
          onChange={(e) => setSubUnit(e.target.value)}
          required
        />
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={onClose} type="button">
            إلغاء
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={isPending || !mainUnit || !subUnit}
            icon={<FaLayerGroup />}
          >
            {isPending ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default UnitModal;