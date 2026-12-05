import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccess } from "@/lib/auth";
import { SignUpForm } from "./SignUpForm";

export default async function SignUpPage() {
  if ((await getAccess()) === "ok") redirect("/");
  return (
    <main className="auth">
      <div className="glass auth-card">
        <h1>Create your account</h1>
        <p>You will set up an authenticator app after your first login.</p>
        <SignUpForm />
        <p>
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </div>
    </main>
  );
}
