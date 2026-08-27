import type { Permission } from "./types";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  perm: Permission | null;
  group: string;
};

export const NAV: NavItem[] = [
  { href: "/app", label: "Dashboard", icon: "LayoutDashboard", perm: null, group: "Practice" },
  { href: "/app/matters", label: "Matters", icon: "Briefcase", perm: "matters.view", group: "Practice" },
  { href: "/app/clients", label: "Clients", icon: "Users", perm: "clients.view", group: "Practice" },
  { href: "/app/diary", label: "Court Diary", icon: "Gavel", perm: "diary.view", group: "Practice" },
  { href: "/app/tasks", label: "Tasks", icon: "CircleCheck", perm: "tasks.view", group: "Practice" },
  { href: "/app/documents", label: "Documents", icon: "FileText", perm: "documents.view", group: "Practice" },

  { href: "/app/time", label: "Time & Disbursements", icon: "Clock", perm: "time.view", group: "Finance" },
  { href: "/app/billing", label: "Billing", icon: "ReceiptText", perm: "billing.view", group: "Finance" },
  { href: "/app/trust", label: "Client Account", icon: "Landmark", perm: "trust.view", group: "Finance" },
  { href: "/app/reports", label: "Reports", icon: "ChartColumn", perm: "reports.view", group: "Finance" },

  { href: "/app/leads", label: "Enquiries", icon: "Inbox", perm: "leads.view", group: "Firm" },
  { href: "/app/messages", label: "Messages", icon: "MessageSquare", perm: "clients.view", group: "Firm" },
  { href: "/app/team", label: "Team", icon: "IdCard", perm: "team.manage", group: "Firm" },
  { href: "/app/settings", label: "Settings", icon: "Settings", perm: "settings.manage", group: "Firm" },
];

export const NAV_GROUPS = ["Practice", "Finance", "Firm"];
