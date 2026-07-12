import { useEffect } from 'react';

/**
 * Custom hook to persist form data to localStorage
 * @param {string} formKey - Unique key for localStorage
 * @param {function} watch - watch function from react-hook-form
 * @param {function} setValue - setValue function from react-hook-form
 * @param {string} mode - "create", "update", or "read"
 */
const useFormPersistence = (formKey, watch, setValue, mode) => {
  // Load data on mount
  useEffect(() => {
    if (mode !== 'create') return;

    const savedData = localStorage.getItem(formKey);
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        Object.keys(parsedData).forEach(key => {
          // We don't want to restore file inputs or some specific fields
          if (key !== 'files' && parsedData[key] !== undefined && parsedData[key] !== null) {
            setValue(key, parsedData[key]);
          }
        });
      } catch (error) {
        console.error('Error parsing saved form data:', error);
      }
    }
  }, [formKey, setValue, mode]);

  // Save data on changes
  useEffect(() => {
    if (mode !== 'create') return;

    const subscription = watch((value) => {
      // Don't save files in localStorage (they can't be serialized easily)
      const { files, ...dataToSave } = value;
      localStorage.setItem(formKey, JSON.stringify(dataToSave));
    });
    return () => subscription.unsubscribe();
  }, [formKey, watch, mode]);

  const clearStorage = () => {
    localStorage.removeItem(formKey);
  };

  return { clearStorage };
};

export default useFormPersistence;
