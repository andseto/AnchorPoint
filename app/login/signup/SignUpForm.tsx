"use client";

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { signUp } from "../actions";

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, {});
  return (
    <form action={action}>
      <Input label="Email" name="email" type="email" autoComplete="username" required />
      <Input label="Password (12+ characters)" name="password" type="password" autoComplete="new-password" minLength={12} required />
      {state.error && <div className="error" role="alert">{state.error}</div>}
      {state.notice && <div className="notice" role="status">{state.notice}</div>}
      <Button disabled={pending}>{pending ? "Creating…" : "Create account"}</Button>
    </form>
  );
}
