import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/dal";
import { AuthForm } from "@/components/auth/auth-form";

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <AuthForm mode="register" />
    </main>
  );
}
