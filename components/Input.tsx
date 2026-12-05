export function Input({ label, ...props }: Omit<React.ComponentProps<"input">, "className"> & { label: string }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input {...props} className="input" />
    </label>
  );
}
