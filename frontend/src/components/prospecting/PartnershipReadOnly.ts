import { createContext, useContext } from 'react';

export const PartnershipReadOnlyContext = createContext(false);
export const usePartnershipReadOnly = () => useContext(PartnershipReadOnlyContext);
