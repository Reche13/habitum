import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { NoDatabase } from "@/components/habits/page-states";
import { DeleteAccount, ProfileForm, ThemeChoice } from "@/components/settings/settings-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { requireProfile } from "@/lib/auth/dal";
import { routes } from "@/lib/routes";

export const metadata = {
  title: "Settings · Habitum",
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Row({ id, label, text, children }: { id?: string; label: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5">
      <div className="min-w-0 flex-1 basis-52">
        <p id={id} className="text-[15px] leading-5 font-medium">{label}</p>
        {text ? <p className="mt-1 text-[13px] leading-5 break-words text-muted-foreground">{text}</p> : null}
      </div>
      {children}
    </div>
  );
}

const card = "divide-y rounded-[20px] border bg-card";

async function Content() {
  const profile = await requireProfile();
  const { getSettings } = await import("@/lib/settings/data");
  const { email, canDelete, ...settings } = await getSettings(profile);

  return (
    <div className="flex flex-col gap-8">
      <Section id="profile-heading" title="Profile">
        <ProfileForm {...settings} />
      </Section>
      <Section id="appearance-heading" title="Appearance">
        <div className={card}>
          <Row id="theme-label" label="Theme" text="Remembered on this device.">
            <ThemeChoice />
          </Row>
        </div>
      </Section>
      <Section id="account-heading" title="Account">
        <div className={card}>
          <Row label="Signed in" text={email}>
            <SignOutButton outlined />
          </Row>
          <Row
            label="Close your account"
            text={canDelete ? "Permanently removes your account and all your history." : "Account deletion isn't available right now."}
          >
            {canDelete ? <DeleteAccount /> : null}
          </Row>
        </div>
      </Section>
    </div>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading your settings" className="flex flex-col gap-8">
      {["h-80", "h-24", "h-44"].map((h) => (
        <div key={h} className="flex flex-col gap-3">
          <Skeleton className="h-7 w-28" />
          <Skeleton className={`${h} rounded-[20px]`} />
        </div>
      ))}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell narrow title="Settings" description="Your name, timezone and account." current={routes.settings}>
      {process.env.DATABASE_URL ? (
        <Suspense fallback={<Loading />}>
          <Content />
        </Suspense>
      ) : (
        <NoDatabase />
      )}
    </AppShell>
  );
}
