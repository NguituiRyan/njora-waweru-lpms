import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import Shell from "@/components/app/Shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Practice Management", template: "%s · NW&A Practice Management" },
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return (
    <Shell
      user={{
        full_name: user.full_name,
        role: user.role,
        title: user.title,
        colour: user.colour,
        email: user.email,
      }}
    >
      {children}
    </Shell>
  );
}
