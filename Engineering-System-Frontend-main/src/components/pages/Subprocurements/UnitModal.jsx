import React, { useState, useEffect } from "react";
import Modal from "../../ui/Modal/Modal";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import { FaLayerGroup } from "react-icons/fa";

const UnitModal = ({ isOpen, onClose, procurement, onUpdateUnits, isPending }) => {
    const [mainUnit, setMainUnit] = useState("");
    const [subUnit, setSubUnit] = useState("");

    useEffect(() => {
        if (isOpen && procurement) {
            setMainUnit(procurement.mainUnit?.toString() || "");
            setSubUnit(procurement.subUnit?.toString() || "");
        } else if (!isOpen) {
            setMainUnit("");
            setSubUnit("");
        }
    }, [isOpen, procurement]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!mainUnit || !subUnit) return;
        onUpdateUnits({ mainUnit, subUnit });
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="إضافة التمام الرئيسي والفرعي" size="md">
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                    label="التمام الرئيسي"
                    type="text"
                    value={mainUnit}
                    onChange={(e) => setMainUnit(e.target.value)}
                    required
                    placeholder="أدخل التمام الرئيسي"
                />
                <Input
                    label="التمام الفرعي"
                    type="text"
                    value={subUnit}
                    onChange={(e) => setSubUnit(e.target.value)}
                    required
                    placeholder="أدخل التمام الفرعي"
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