import { requireSession } from "@/lib/auth/dal";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return <>{children}</>;
}
