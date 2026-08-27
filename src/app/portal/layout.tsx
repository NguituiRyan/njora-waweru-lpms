import type { Metadata } from "next";
import { requireClient } from "@/lib/auth";
import PortalShell from "@/components/portal/PortalShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Client Portal", template: "%s · NW&A Client Portal" },
};

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireClient();
  return (
    <PortalShell user={{ full_name: user.full_name, colour: user.colour, email: user.email }}>
      {children}
    </PortalShell>
  );
}
