export function Button({ variant = "primary", ...props }: Omit<React.ComponentProps<"button">, "className"> & { variant?: "primary" | "quiet" }) {
  return <button {...props} className={`btn btn-${variant}`} />;
}
