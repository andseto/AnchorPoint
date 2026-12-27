import { signOut } from "@/app/login/actions";
import { Button } from "@/components/Button";
import { GymBoard } from "@/components/GymBoard";
import { PlanDetails } from "@/components/PlanDetails";
import { requireUser } from "@/lib/auth";
import { readEdits, readLog, todayIn } from "@/lib/gym";
import { createClient } from "@/lib/supabase/server";

export default async function GymPage() {
  await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return (
    <GymBoard saved={readLog(data.user?.user_metadata?.gym2027)} savedEdits={readEdits(data.user?.user_metadata?.gymEdits)} serverToday={todayIn("America/Phoenix")}>
      <PlanDetails />
      <footer className="band foot">
        <form action={signOut}><Button variant="quiet">Log out</Button></form>
      </footer>
    </GymBoard>
  );
}
