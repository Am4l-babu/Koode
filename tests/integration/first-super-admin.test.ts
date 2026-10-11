/**
 * The first super admin is created from the command line, never by the demo
 * seed: once one exists, the command refuses, and the printed password works.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { db, makeFixtures } from "../helpers/fixtures";
import { createFirstSuperAdmin } from "@/services/admin";
import { generatePassword, verifyPassword } from "@/lib/auth/password";
import { passwordSchema } from "@/lib/validation/common";

beforeAll(async () => {
  await makeFixtures();
});

describe("generatePassword", () => {
  it("meets the password rules and is different every time", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const p = generatePassword();
      expect(p).toMatch(/^[A-Za-z2-9]{6}(-[A-Za-z2-9]{6}){3}$/);
      expect(passwordSchema.safeParse(p).success).toBe(true);
      seen.add(p);
    }
    expect(seen.size).toBe(50);
  });
});

describe("createFirstSuperAdmin", () => {
  it("refuses while a super admin exists", async () => {
    await expect(createFirstSuperAdmin({ email: "owner@koode.test", fullName: "Platform Owner" })).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await db.user.count({ where: { email: "owner@koode.test" } })).toBe(0);
  });

  it("creates one on a database without a super admin, with a working one-time password", async () => {
    await db.user.updateMany({ where: { role: "SUPER_ADMIN" }, data: { role: "ADMIN" } });

    const created = await createFirstSuperAdmin({ email: "  Owner@Koode.test ", fullName: "Platform Owner" });
    expect(created.email).toBe("owner@koode.test");

    const user = await db.user.findUniqueOrThrow({ where: { email: "owner@koode.test" }, include: { private: true } });
    expect(user.role).toBe("SUPER_ADMIN");
    expect(user.publicId).toBe(created.publicId);
    expect(user.emailVerifiedAt).not.toBeNull();
    expect(await verifyPassword(user.passwordHash, created.password)).toBe(true);
    // The name is stored encrypted, like every other account.
    expect(user.private?.fullNameEnc).not.toContain("Platform Owner");

    const log = await db.auditLog.findFirst({ where: { action: "ADMIN_CREATED", targetId: created.publicId } });
    expect(log).toMatchObject({ actorLabel: "System", actorId: null });
  });

  it("refuses a second time", async () => {
    await expect(createFirstSuperAdmin({ email: "second@koode.test", fullName: "Second Owner" })).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await db.user.count({ where: { role: "SUPER_ADMIN" } })).toBe(1);
  });

  it("validates the email and name", async () => {
    await db.user.updateMany({ where: { role: "SUPER_ADMIN" }, data: { role: "ADMIN" } });
    await expect(createFirstSuperAdmin({ email: "not-an-email", fullName: "Platform Owner" })).rejects.toThrow();
    await expect(createFirstSuperAdmin({ email: "owner2@koode.test", fullName: "X" })).rejects.toThrow();
    await expect(createFirstSuperAdmin({ email: "super@admin.test", fullName: "Taken Email" })).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await db.user.count({ where: { role: "SUPER_ADMIN" } })).toBe(0);
  });
});
