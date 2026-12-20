"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { authClient } from "./auth-client";
import { authText as text } from "./messages";

export function SignOutButton() {
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <Button variant="secondary" onClick={signOut}>
      {text.signOut}
    </Button>
  );
}
