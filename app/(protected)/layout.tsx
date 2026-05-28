import { requireSession } from "@/lib/auth/dal";
import { ProtectedNav } from "@/components/protected-nav";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  return (
    <>
      <ProtectedNav email={session.email} />
      {children}
    </>
  );
}
