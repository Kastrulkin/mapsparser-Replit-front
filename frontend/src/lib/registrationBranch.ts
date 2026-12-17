export type BranchAddress = { name: string; address: string; city: string };

export type RegistrationBranch = BranchAddress & {
  country: string | null;
  token: string;
};

export function branchAddressLabel({ city, address }: Pick<BranchAddress, 'city' | 'address'>) {
  const locality = city.trim();
  const streetAddress = address.trim();
  const parts = streetAddress.split(',').map(part => part.trim());
  const sameCity = (part: string) => part.toLowerCase() === locality.toLowerCase();
  if (locality && sameCity(parts[parts.length - 1])) {
    return [locality, ...parts.slice(0, -1).filter(part => !sameCity(part))].filter(Boolean).join(', ');
  }
  if (parts.some(sameCity)) return streetAddress;
  return [locality, streetAddress].filter(Boolean).join(', ');
}
