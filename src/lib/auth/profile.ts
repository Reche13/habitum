type AuthProfile = {
  id: string;
  email?: string | null;
  name?: string | null;
};

export async function ensureProfile(profile: AuthProfile) {
  if (!process.env.DATABASE_URL) {
    return;
  }

  const { prisma } = await import("@/lib/prisma");

  await prisma.user.upsert({
    where: { id: profile.id },
    // The name is only copied on creation. After that it's edited in Settings.
    update: {
      email: profile.email ?? null,
    },
    create: {
      id: profile.id,
      email: profile.email ?? null,
      name: profile.name ?? null,
    },
  });
}
