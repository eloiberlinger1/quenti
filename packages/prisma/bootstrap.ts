// Runs before the server each time that the container starts (see Dockerfile):
// waits for the database, applies schema.prisma, and creates the default user.
import { PrismaClient } from "@prisma/client";
import { spawnSync } from "child_process";
import { createRequire } from "module";

import { generatePassword, hashPassword } from "../auth/password";

const USERNAME = "eloi";
// Never emailed, the column is just required and unique
const EMAIL = "eloi@local";

const DATABASE_TIMEOUT = 60 * 1000;

const prisma = new PrismaClient({ log: [] });

const log = (message: string) => console.log(`[bootstrap] ${message}`);

const waitForDatabase = async () => {
  const deadline = Date.now() + DATABASE_TIMEOUT;
  for (;;) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return;
    } catch (error) {
      if (Date.now() > deadline) throw error;
      log("Waiting for the database...");
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
};

const pushSchema = () => {
  const cli = createRequire(import.meta.url).resolve("prisma/build/index.js");
  // Prisma refuses changes that would lose data, unless told otherwise
  const { status } = spawnSync(
    process.execPath,
    [cli, "db", "push", "--skip-generate", "--schema", "schema.prisma"],
    { cwd: new URL(".", import.meta.url), stdio: "inherit" },
  );
  if (status !== 0) throw new Error("Couldn't apply the database schema");
};

const ensureUser = async () => {
  const include = { password: { select: { userId: true } } };
  const existing =
    (await prisma.user.findUnique({ where: { email: EMAIL }, include })) ??
    (await prisma.user.findUnique({ where: { username: USERNAME }, include }));

  if (existing?.password) {
    log(`User "${existing.username}" already exists, leaving it as is.`);
    return;
  }

  const override = process.env.DEFAULT_USER_PASSWORD;
  const password = override || generatePassword();
  const hash = await hashPassword(password);

  if (existing) {
    await prisma.userPassword.create({ data: { userId: existing.id, hash } });
  } else {
    const origin = process.env.NEXTAUTH_URL
      ? new URL(process.env.NEXTAUTH_URL).origin
      : "";
    await prisma.user.create({
      data: {
        username: USERNAME,
        name: USERNAME,
        email: EMAIL,
        image: `${origin}/avatars/default/0.png`,
        completedOnboarding: true,
        password: { create: { hash } },
      },
    });
  }

  console.log(
    [
      "",
      "==================== QUENTI LOGIN ====================",
      `  Username: ${existing?.username ?? USERNAME}`,
      `  Password: ${override ? "(from DEFAULT_USER_PASSWORD)" : password}`,
      "",
      "  Save this now, it won't be shown again.",
      "======================================================",
      "",
    ].join("\n"),
  );
};

const main = async () => {
  await waitForDatabase();
  pushSchema();
  await ensureUser();
};

main()
  .catch((error) => {
    console.error("[bootstrap] Failed:", error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
