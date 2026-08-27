import * as icons from "lucide-react";
import type { LucideProps } from "lucide-react";

/** Renders a lucide icon by name so content files can stay plain data. */
export default function Icon({ name, ...rest }: { name: string } & LucideProps) {
  const Cmp =
    (icons as unknown as Record<string, React.ComponentType<LucideProps>>)[name] ?? icons.Scale;
  return <Cmp {...rest} />;
}
