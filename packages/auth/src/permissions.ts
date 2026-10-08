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
