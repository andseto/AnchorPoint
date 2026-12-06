"use client";

import { useFormStatus } from "react-dom";

export function Button({ variant = "primary", children, disabled, ...props }: Omit<React.ComponentProps<"button">, "className"> & { variant?: "primary" | "quiet" }) {
  const { pending } = useFormStatus(); // true while the surrounding server form is submitting
  return (
    <button {...props} disabled={disabled || pending} className={`btn btn-${variant}`}>
      {pending && <i className="spin" aria-hidden />}
      {children}
    </button>
  );
}
