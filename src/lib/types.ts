export type Role =
  | "managing_partner"
  | "partner"
  | "advocate"
  | "associate"
  | "paralegal"
  | "accountant"
  | "client";

export const ROLE_LABEL: Record<Role, string> = {
  managing_partner: "Managing Partner",
  partner: "Partner",
  advocate: "Advocate",
  associate: "Associate",
  paralegal: "Paralegal / Clerk",
  accountant: "Accountant",
  client: "Client",
};

/** Every staff role, most senior first. */
export const STAFF_ROLES: Role[] = [
  "managing_partner",
  "partner",
  "advocate",
  "associate",
  "paralegal",
  "accountant",
];

export type Permission =
  | "matters.view"
  | "matters.edit"
  | "clients.view"
  | "clients.edit"
  | "diary.view"
  | "tasks.view"
  | "time.view"
  | "time.log"
  | "billing.view"
  | "billing.edit"
  | "trust.view"
  | "trust.edit"
  | "documents.view"
  | "leads.view"
  | "reports.view"
  | "team.manage"
  | "settings.manage";

const ALL: Permission[] = [
  "matters.view", "matters.edit", "clients.view", "clients.edit", "diary.view",
  "tasks.view", "time.view", "time.log", "billing.view", "billing.edit",
  "trust.view", "trust.edit", "documents.view", "leads.view", "reports.view",
  "team.manage", "settings.manage",
];

export const PERMISSIONS: Record<Role, Permission[]> = {
  managing_partner: ALL,
  partner: ALL.filter((p) => p !== "settings.manage"),
  advocate: [
    "matters.view", "matters.edit", "clients.view", "clients.edit", "diary.view",
    "tasks.view", "time.view", "time.log", "billing.view", "documents.view",
    "leads.view", "reports.view",
  ],
  associate: [
    "matters.view", "matters.edit", "clients.view", "diary.view", "tasks.view",
    "time.view", "time.log", "documents.view", "leads.view",
  ],
  paralegal: [
    "matters.view", "clients.view", "diary.view", "tasks.view", "time.view",
    "time.log", "documents.view", "leads.view",
  ],
  accountant: [
    "matters.view", "clients.view", "time.view", "billing.view", "billing.edit",
    "trust.view", "trust.edit", "reports.view",
  ],
  client: [],
};

export function can(role: Role, perm: Permission) {
  return PERMISSIONS[role]?.includes(perm) ?? false;
}

export type SessionUser = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  title: string | null;
  initials: string | null;
  colour: string | null;
  client_id: string | null;
};
