export function canManageOrg(role: string | null | undefined) {
  return role === "owner" || role === "admin";
}

export function roleLabel(role: string | null | undefined) {
  if (role === "owner") return "Proprietário";
  if (role === "admin") return "Admin";
  return "Membro";
}
