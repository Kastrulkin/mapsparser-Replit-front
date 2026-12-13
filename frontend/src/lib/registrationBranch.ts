export type BranchAddress = { name: string; address: string; city: string };

export type RegistrationBranch = BranchAddress & {
  country: string | null;
  token: string;
};

export function branchAddressLabel({ city, address }: Pick<BranchAddress, 'city' | 'address'>) {
  const locality = city.trim();
  const streetAddress = address.trim();
  const firstPart = streetAddress.split(',', 1)[0].trim();
  if (firstPart.toLowerCase() === locality.toLowerCase()) return streetAddress;
  return [locality, streetAddress].filter(Boolean).join(', ');
}
