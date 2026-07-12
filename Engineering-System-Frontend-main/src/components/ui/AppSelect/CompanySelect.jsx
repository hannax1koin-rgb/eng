import React from "react";
import AppSelect from "./AppSelect";
import { getCompaniesOptions, createCompany } from "../../../api/companyAPI";

export default function CompanySelect({ value, onChange, label = "الشركة", ...props }) {
  const loadOptionsFn = async (search) => {
    try {
      const results = await getCompaniesOptions({ search, limit: 20 });
      // The API returns options directly formatted as { value: _id, label: name }
      return { options: results, hasMore: false };
    } catch (err) {
      console.error("Error loading companies:", err);
      return { options: [], hasMore: false };
    }
  };

  const createOptionsFn = async (inputValue) => {
    const formData = new FormData();
    formData.append("companyName", inputValue);
    const res = await createCompany(formData);
    const doc = res?.data || res;
    return { value: doc._id, label: doc.companyName };
  };

  return (
    <AppSelect
      label={label}
      loadOptionsFn={loadOptionsFn}
      createOptionsFn={createOptionsFn}
      value={value}
      onChange={onChange}
      isCreatable={true}
      {...props}
    />
  );
}
