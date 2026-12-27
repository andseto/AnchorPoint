import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccess } from "@/lib/auth";
import { SignUpForm } from "./SignUpForm";

export default async function SignUpPage() {
  if ((await getAccess()) === "ok") redirect("/");
  return (
    <main className="auth">
      <div className="auth-card">
        <h1>Create your account</h1>
        <p>Pick a password you don&apos;t use anywhere else.</p>
        <SignUpForm />
        <p>
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </div>
    </main>
  );
}
