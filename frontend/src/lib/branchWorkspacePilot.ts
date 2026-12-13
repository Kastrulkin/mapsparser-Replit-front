export function isBranchWorkspacePilot(businessId?: string | null) {
  const pilotId = import.meta.env.VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID;
  return Boolean(pilotId && businessId === pilotId);
}
