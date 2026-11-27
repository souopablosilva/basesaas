import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc, memberAc, ownerAc } from "better-auth/plugins/organization/access";

const statement = {
  ...defaultStatements,
  note: ["create", "read", "update", "delete"],
  billing: ["manage"],
} as const;

export const ac = createAccessControl(statement);

export const member = ac.newRole({
  ...memberAc.statements,
  note: ["create", "read", "update", "delete"],
});

export const admin = ac.newRole({
  ...adminAc.statements,
  note: ["create", "read", "update", "delete"],
  billing: ["manage"],
});

export const owner = ac.newRole({
  ...ownerAc.statements,
  note: ["create", "read", "update", "delete"],
  billing: ["manage"],
});

export const finance = ac.newRole({
  ...memberAc.statements,
  note: ["create", "read", "update", "delete"],
  billing: ["manage"],
});

export function canManageOrg(role: string | null | undefined) {
  return role === "owner" || role === "admin";
}

export function canManageBilling(role: string | null | undefined) {
  return role === "owner" || role === "admin" || role === "finance";
}

export function roleLabel(role: string | null | undefined) {
  if (role === "owner") return "Proprietário";
  if (role === "admin") return "Admin";
  if (role === "finance") return "Financeiro";
  return "Membro";
}

export const ASSIGNABLE_ROLES = [
  { id: "member", label: "Membro" },
  { id: "finance", label: "Financeiro" },
  { id: "admin", label: "Admin" },
] as const;
