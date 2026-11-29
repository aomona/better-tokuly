import { Globe } from "lucide-react";
import type { AdminSection } from "#/seams/admin";

/** The staff's page of other servers (federation) in the console. */
export default {
  id: "federation",
  order: 115,
  to: "/admin/federation",
  icon: Globe,
  needs: "moderator",
  label: "admin:nav.federation",
} satisfies AdminSection;
