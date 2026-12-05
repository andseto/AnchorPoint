import { NavBar } from "@/components/NavBar";
import { requireUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="shell">
      <NavBar />
      <main>
        <div className="stack">{children}</div>
      </main>
    </div>
  );
}
