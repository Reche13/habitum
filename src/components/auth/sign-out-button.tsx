import { LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";

export function SignOutButton({ outlined = false }: { outlined?: boolean }) {
  return (
    <form action={signOut}>
      <Button type="submit" variant={outlined ? "outline" : "ghost"} className={outlined ? "h-10" : "px-3"}>
        <LogOutIcon data-icon="inline-start" />
        Sign out
      </Button>
    </form>
  );
}
