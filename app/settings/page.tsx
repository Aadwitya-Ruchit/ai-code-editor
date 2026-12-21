import { auth } from "@/auth";
import { db } from "@/lib/db";
import { SettingsPanel } from "@/modules/settings/components/settings-panel";
import { redirect } from "next/navigation";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth/sign-in");
  }

  // Only select non-sensitive provider metadata; never select OAuth tokens
  const connectedProviders = await db.account.findMany({
    where: { userId: session.user.id },
    select: {
      provider: true,
      type: true,
    },
  });

  return (
    <div className="flex flex-col justify-start items-center min-h-screen mx-auto max-w-4xl px-4 py-10">
      <div className="w-full mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account, appearance, and editor preferences.
        </p>
      </div>

      <SettingsPanel
        user={{
          name: session.user.name,
          email: session.user.email,
          image: session.user.image,
          role: session.user.role,
        }}
        connectedProviders={connectedProviders}
      />
    </div>
  );
}
