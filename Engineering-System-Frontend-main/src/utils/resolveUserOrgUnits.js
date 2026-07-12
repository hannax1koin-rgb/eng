/**
 * Resolve main/sub organizational units from a user's assigned unit.
 * Hierarchy: MAIN_UNIT (إدارة الأشغال) → SUB_UNIT (اللواء) → DEPARTMENT (ك 581)
 */
export const resolveUserOrgUnits = (flatUnits, userUnitId) => {
  if (!userUnitId || !flatUnits?.length) {
    return { mainUnit: null, subUnit: null, departmentUnit: null };
  }

  const findUnit = (id) => flatUnits.find((unit) => unit.value === id);
  const userUnit = findUnit(userUnitId);
  if (!userUnit) {
    return { mainUnit: null, subUnit: null, departmentUnit: null };
  }

  const toOption = (unit) => (unit ? { value: unit.value, label: unit.label } : null);

  if (!userUnit.parentId) {
    return {
      mainUnit: toOption(userUnit),
      subUnit: null,
      departmentUnit: null,
    };
  }

  const parent = findUnit(userUnit.parentId);
  if (!parent) {
    return { mainUnit: null, subUnit: toOption(userUnit), departmentUnit: null };
  }

  if (!parent.parentId) {
    return {
      mainUnit: toOption(parent),
      subUnit: toOption(userUnit),
      departmentUnit: userUnit.type === "DEPARTMENT" ? toOption(userUnit) : null,
    };
  }

  const grandparent = findUnit(parent.parentId);
  return {
    mainUnit: toOption(grandparent || parent),
    subUnit: toOption(parent),
    departmentUnit: toOption(userUnit),
  };
};

export const flattenOrgUnits = (unitsTree) => {
  const result = [];

  const flatten = (items, parentId = null, depth = 0) => {
    items.forEach((item) => {
      const type =
        depth === 0 ? "MAIN_UNIT" : depth === 1 ? "SUB_UNIT" : "DEPARTMENT";

      result.push({
        value: item._id,
        label: item.name,
        parentId,
        type,
      });

      if (item.children?.length) {
        flatten(item.children, item._id, depth + 1);
      }
    });
  };

  if (Array.isArray(unitsTree)) flatten(unitsTree);
  return result;
};
