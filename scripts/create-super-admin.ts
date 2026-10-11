/**
 * Create the first super admin on a fresh production database — the safe
 * alternative to running the demo seed.
 *
 *   npm run admin:create -- --email you@example.org --name "Your Name"
 *
 * Refuses once a super admin exists (create further administrators in
 * Admin → Users). Prints a random password once: store it in a password
 * manager. "Forgot password" on the login page sets a new one once email
 * sending is configured.
 */
import { parseArgs } from "node:util";
import { createFirstSuperAdmin } from "@/services/admin";
import { AppError } from "@/lib/errors";
import { db } from "@/lib/db";

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" } } });

async function main() {
  if (!values.email || !values.name) {
    console.error('Usage: npm run admin:create -- --email you@example.org --name "Your Name"');
    return 2;
  }
  try {
    const admin = await createFirstSuperAdmin({ email: values.email, fullName: values.name });
    console.log(`Super admin #${admin.publicId} created for ${admin.email}.`);
    console.log("");
    console.log(`  Password: ${admin.password}`);
    console.log("");
    console.log("This password is shown only once. Store it in a password manager, then log in at /login.");
    return 0;
  } catch (e) {
    if (e instanceof AppError) {
      console.error(e.message);
      return 1;
    }
    if (e && typeof e === "object" && "issues" in e) {
      console.error((e as { issues: { message: string }[] }).issues.map((i) => i.message).join(" "));
      return 2;
    }
    throw e;
  }
}

main()
  .then((code) => (process.exitCode = code))
  .finally(() => db.$disconnect());
