export function isBranchWorkspacePilot(businessId?: string | null) {
  const pilotId = import.meta.env.VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID;
  return Boolean(pilotId && businessId === pilotId);
}

export function isJourneyShell() {
  return Boolean(import.meta.env.VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID)
    && import.meta.env.VITE_LOCALOS_JOURNEY_SHELL === 'true';
}

export function isExistingBranchRegistration(params: URLSearchParams) {
  return isJourneyShell() && params.get('tab') === 'register'
    && isBranchWorkspacePilot(params.get('business_id')) && !params.has('registration_pilot')
    && !params.has('audit_slug') && !params.has('journey_token');
}
