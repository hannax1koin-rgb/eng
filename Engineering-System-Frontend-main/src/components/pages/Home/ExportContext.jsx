import React, { createContext, useContext, useState } from "react";

const ExportContext = createContext();

export const useExport = () => {
  const context = useContext(ExportContext);
  if (!context) {
    throw new Error("useExport must be used within an ExportProvider");
  }
  return context;
};

export const ExportProvider = ({ children }) => {
  const [tabData, setTabData] = useState({});
  const [tabColumns, setTabColumns] = useState({});

  const registerTabData = (tabValue, data, columns) => {
    const latestData = Array.isArray(data) ? [...data] : [];
    const latestColumns = Array.isArray(columns) ? [...columns] : [];

    setTabData(prev => ({
      ...prev,
      [tabValue]: latestData
    }));
    setTabColumns(prev => ({
      ...prev,
      [tabValue]: latestColumns
    }));
  };

  const unregisterTabData = (tabValue) => {
    setTabData(prev => {
      const newTabData = { ...prev };
      delete newTabData[tabValue];
      return newTabData;
    });
    setTabColumns(prev => {
      const newTabColumns = { ...prev };
      delete newTabColumns[tabValue];
      return newTabColumns;
    });
  };

  const getTabData = (tabValue) => tabData[tabValue] || [];
  const getTabColumns = (tabValue) => tabColumns[tabValue] || [];

  return (
    <ExportContext.Provider value={{
      registerTabData,
      unregisterTabData,
      getTabData,
      getTabColumns
    }}>
      {children}
    </ExportContext.Provider>
  );
};
