import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccess } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if ((await getAccess()) === "ok") redirect("/");
  return (
    <main className="auth">
      <div className="glass auth-card">
        <h1>Welcome back</h1>
        <p>Log in to your dashboard.</p>
        <LoginForm />
        <p>
          New here? <Link href="/login/signup">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
