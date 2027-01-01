import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

function validateStrongPassword(password: string): string | null {
  if (password.length < 12) {
    return "Password must be at least 12 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one digit.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include at least one special character.";
  }
  return null;
}

async function main() {
  const existingAdmins = await prisma.user.count({
    where: { role: UserRole.ADMIN },
  });

  if (existingAdmins > 0) {
    console.log(
      `An administrator account already exists (${existingAdmins} active). Setup is locked to prevent unauthorized overwrite.`
    );
    return;
  }

  let email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  let fullName = process.env.ADMIN_FULL_NAME?.trim() ?? "";
  let password = process.env.ADMIN_PASSWORD ?? "";

  if (!email || !fullName || !password) {
    if (!input.isTTY) {
      throw new Error(
        "No ADMIN_EMAIL, ADMIN_FULL_NAME, and ADMIN_PASSWORD environment variables provided in non-interactive mode."
      );
    }

    const rl = readline.createInterface({ input, output });
    try {
      fullName = fullName || (await rl.question("Admin Full Name: ")).trim();
      email = email || (await rl.question("Admin Email Address: ")).trim().toLowerCase();
      password = password || (await rl.question("Admin Password (min 12 chars, upper/lower/digit/symbol): "));
    } finally {
      rl.close();
    }
  }

  if (!fullName || fullName.length < 2) {
    throw new Error("Admin full name must be at least 2 characters.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Invalid admin email address.");
  }

  const passwordError = validateStrongPassword(password);
  if (passwordError) {
    throw new Error(passwordError);
  }

  const existingUserWithEmail = await prisma.user.findUnique({ where: { email } });
  if (existingUserWithEmail) {
    throw new Error("A user with this email already exists. Use a dedicated admin email.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.create({
    data: {
      fullName,
      email,
      passwordHash,
      role: UserRole.ADMIN,
      emailVerifiedAt: new Date(),
      isActive: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      actorRole: UserRole.ADMIN,
      action: "ADMIN_INITIAL_SETUP",
      entityType: "User",
      entityId: admin.id,
      details: { email: admin.email, method: "CLI" },
    },
  });

  console.log(`Initial admin account created securely for ${admin.email}.`);
}

main()
  .catch((error) => {
    console.error("Admin setup failed:", error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
