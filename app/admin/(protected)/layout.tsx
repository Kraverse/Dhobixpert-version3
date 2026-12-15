import type { ReactNode } from "react";
import { requireAdminPage } from "@/lib/session";

/** Every page under /admin (except /admin/login) runs this server-side check first. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdminPage();
  return children;
}
