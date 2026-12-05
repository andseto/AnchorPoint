import { redirect } from "next/navigation";
import { signOut } from "@/app/login/actions";
import { Button } from "@/components/Button";
import { getAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CodeForm, EnrollForm } from "./MfaForms";

export default async function MfaPage() {
  const access = await getAccess();
  if (access === "denied") redirect("/login");
  if (access === "ok") redirect("/");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw new Error("Could not load sign-in factors");
  const factor = data.totp[0]; // verified factors only
  return (
    <main className="auth">
      <div className="glass auth-card">
        <h1>Two-step verification</h1>
        {factor ? (
          <>
            <p>Enter the code from your authenticator app.</p>
            <CodeForm factorId={factor.id} />
          </>
        ) : (
          <EnrollForm />
        )}
        <form action={signOut}>
          <Button variant="quiet">Cancel</Button>
        </form>
      </div>
    </main>
  );
}
