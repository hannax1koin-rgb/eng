const hasText = (value) => value !== undefined && value !== null && String(value).trim() !== "";

const firstValue = (...values) => {
  const found = values.find(hasText);
  return found === undefined || found === null ? "" : found;
};

const firstBoolean = (...values) => {
  for (const value of values) {
    if (typeof value === "boolean") return value;
  }
  return undefined;
};

const keepExistingId = (member) => {
  const id = member?._id;
  if (!id || id.toString().startsWith("new_")) return {};
  return { _id: id };
};

export const normalizeCommitteeMember = (member = {}) => {
  const rank = firstValue(member.rank, member.title, member.jobTitle, member.position);
  const name = firstValue(member.name, member.memberName);
  const position = firstValue(member.position, member.job, member.jobTitle);
  const active = firstBoolean(member.isActive, member.works, member.isWorking);
  const signed = firstBoolean(member.isSigned, member.signature);

  return {
    rank,
    name,
    position,
    active: active ?? true,
    signed: signed ?? false,
  };
};

const committeeKey = (member) => {
  const normalized = normalizeCommitteeMember(member);
  return [normalized.name, normalized.rank, normalized.position]
    .map((part) => String(part || "").trim().toLowerCase())
    .join("|");
};

const buildLookup = (members = []) =>
  new Map(
    members
      .filter(Boolean)
      .map((member) => [committeeKey(member), member]),
  );

export const getSharedCommitteeMembers = (...lists) =>
  lists.find((list) => Array.isArray(list) && list.length > 0) || [];

export const toOpeningCommitteeMembers = (members = [], statusSource = members) => {
  const lookup = buildLookup(statusSource);

  return members.map((member) => {
    const source = lookup.get(committeeKey(member)) || member;
    const normalized = normalizeCommitteeMember(member);
    const status = normalizeCommitteeMember(source);

    return {
      ...keepExistingId(source),
      rank: normalized.rank,
      name: normalized.name,
      position: normalized.position,
      works: status.active,
      isActive: status.active,
    };
  });
};

export const toDecisionCommitteeMembers = (members = [], statusSource = members) => {
  const lookup = buildLookup(statusSource);

  return members.map((member) => {
    const source = lookup.get(committeeKey(member)) || member;
    const normalized = normalizeCommitteeMember(member);
    const status = normalizeCommitteeMember(source);

    return {
      ...keepExistingId(source),
      rank: normalized.rank,
      name: normalized.name,
      position: normalized.position,
      isSigned: status.signed,
      signature: status.signed,
    };
  });
};

export const toContractsOpeningCommitteeMembers = (members = [], statusSource = members) => {
  const lookup = buildLookup(statusSource);

  return members.map((member) => {
    const source = lookup.get(committeeKey(member)) || member;
    const normalized = normalizeCommitteeMember(member);
    const status = normalizeCommitteeMember(source);
    const job = firstValue(source.job, normalized.position);

    return {
      ...keepExistingId(source),
      title: firstValue(source.title, normalized.rank),
      rank: normalized.rank,
      name: normalized.name,
      job,
      position: normalized.position,
      isActive: status.active,
    };
  });
};

export const toContractsDecisionCommitteeMembers = (members = [], statusSource = members) => {
  const lookup = buildLookup(statusSource);

  return members.map((member) => {
    const source = lookup.get(committeeKey(member)) || member;
    const normalized = normalizeCommitteeMember(member);
    const status = normalizeCommitteeMember(source);
    const job = firstValue(source.job, normalized.position);

    return {
      ...keepExistingId(source),
      title: firstValue(source.title, normalized.rank),
      rank: normalized.rank,
      memberName: normalized.name,
      name: normalized.name,
      job,
      position: normalized.position,
      signature: status.signed,
      isSigned: status.signed,
    };
  });
};

export const toContractsFinancialCommitteeMembers = (members = [], statusSource = members) => {
  const lookup = buildLookup(statusSource);

  return members.map((member) => {
    const source = lookup.get(committeeKey(member)) || member;
    const normalized = normalizeCommitteeMember(member);
    const status = normalizeCommitteeMember(source);
    const job = firstValue(source.job, normalized.position);

    return {
      ...keepExistingId(source),
      rank: normalized.rank,
      name: normalized.name,
      job,
      position: normalized.position || job,
      isWorking: status.active,
      isActive: status.active,
      isSigned: status.signed,
      signature: status.signed,
    };
  });
};

export const syncTechnicalProcedureCommittee = (procedures = {}, fallbackMembers = []) => {
  const openingMembers = procedures.technicalOpening?.committeeMembers || [];
  const decisionMembers = procedures.technicalDecision?.committeeMembers || [];
  const sharedMembers = getSharedCommitteeMembers(openingMembers, decisionMembers, fallbackMembers);

  if (!sharedMembers.length) return procedures;

  return {
    ...procedures,
    technicalOpening: {
      ...(procedures.technicalOpening || {}),
      committeeMembers: toOpeningCommitteeMembers(sharedMembers, openingMembers),
    },
    technicalDecision: {
      ...(procedures.technicalDecision || {}),
      committeeMembers: toDecisionCommitteeMembers(sharedMembers, decisionMembers),
    },
  };
};

export const syncFinancialProcedureCommittee = (procedures = {}, fallbackMembers = []) => {
  const openingMembers = procedures.financialOpening?.committeeMembers || [];
  const decisionMembers = procedures.financialDecision?.committeeMembers || [];
  const sharedMembers = getSharedCommitteeMembers(openingMembers, decisionMembers, fallbackMembers);

  if (!sharedMembers.length) return procedures;

  return {
    ...procedures,
    financialOpening: {
      ...(procedures.financialOpening || {}),
      committeeMembers: toOpeningCommitteeMembers(sharedMembers, openingMembers),
    },
    financialDecision: {
      ...(procedures.financialDecision || {}),
      committeeMembers: toDecisionCommitteeMembers(sharedMembers, decisionMembers),
    },
  };
};

export const syncAllProcedureCommittees = (procedures = {}, fallbackMembers = []) =>
  syncFinancialProcedureCommittee(
    syncTechnicalProcedureCommittee(procedures, fallbackMembers),
    fallbackMembers,
  );
