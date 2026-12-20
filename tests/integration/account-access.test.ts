import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { describe, expect, test, vi } from "vitest";
import { db } from "@/db/client";
import { addresses, orders, user } from "@/db/schema";
import { deleteAddress } from "@/features/accounts/actions";
import { deleteUserData } from "@/features/accounts/delete-account";
import { accountOrders, isOwner } from "@/features/accounts/queries";
import { auth } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { currentUser } from "@/lib/session";

vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }));
vi.mock("@/lib/session", () => ({ currentUser: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

// Signs up through Better Auth itself, so the schema and settings are exercised too.
async function register(extra: Record<string, string> = {}) {
  const email = `${randomUUID()}@example.com`;
  await auth().api.signUpEmail({
    body: { name: "Buyer", email, password: "a-long-password", ...extra },
  });
  const [row] = await db().select().from(user).where(eq(user.email, email));
  return row;
}

async function guestOrder(email: string | null, userId?: string) {
  const [row] = await db()
    .insert(orders)
    .values({
      number: randomUUID(),
      email,
      userId,
      status: "paid",
      subtotalCents: 100,
      shippingCents: 0,
      totalCents: 100,
    })
    .returning();
  return row;
}

describe("accounts", () => {
  test("a new account is an unverified customer and gets a verification email", async () => {
    const created = await register({ role: "admin" }).catch(() => register());

    expect(created).toMatchObject({ role: "customer", emailVerified: false });
    expect(vi.mocked(sendEmail).mock.lastCall?.[0]).toMatchObject({ to: created.email });
  });

  test("only the link sent to the mailbox makes an account usable", async () => {
    const intruder = await register();
    const signIn = (password: string) =>
      auth().api.signInEmail({ body: { email: intruder.email, password } });
    await expect(signIn("a-long-password")).rejects.toThrow();
    const links = vi
      .mocked(sendEmail)
      .mock.calls.map(([mail]) => mail)
      .filter((mail) => mail.to === intruder.email)
      .map((mail) => mail.text);
    // No message offers to confirm the account while keeping the chosen password.
    expect(links.join()).not.toContain("verify-email");
    const token = links.at(-1)!.match(/reset-password\/([^?\s]+)/)![1];

    await auth().api.resetPassword({ body: { token, newPassword: "the-owners-password" } });

    await expect(signIn("a-long-password")).rejects.toThrow();
    await expect(signIn("the-owners-password")).resolves.toBeDefined();
  });

  test("an unverified email sees no guest orders; a verified one does", async () => {
    const buyer = await register();
    const guest = await guestOrder(buyer.email);
    await guestOrder("someone-else@example.com");

    expect(await accountOrders(db(), buyer)).toEqual([]);
    expect(isOwner(guest, buyer)).toBe(false);

    const verified = { ...buyer, emailVerified: true };
    expect((await accountOrders(db(), verified)).map((order) => order.id)).toEqual([guest.id]);
    expect(isOwner(guest, verified)).toBe(true);
  });

  test("cannot delete another person's address", async () => {
    const owner = await register();
    const other = await register();
    const [address] = await db()
      .insert(addresses)
      .values({
        userId: owner.id,
        recipient: "A",
        street: "B",
        city: "C",
        postalCode: "1",
        country: "FR",
      })
      .returning();
    vi.mocked(currentUser).mockResolvedValue(other as Awaited<ReturnType<typeof currentUser>>);
    const form = new FormData();
    form.set("id", address.id);

    await deleteAddress({}, form);

    expect(await db().select().from(addresses).where(eq(addresses.id, address.id))).toHaveLength(1);
  });

  test("deleting an account keeps order records without the user", async () => {
    const buyer = await register();
    const order = await guestOrder(buyer.email, buyer.id);

    await deleteUserData(db(), buyer.id);

    expect(await db().select().from(user).where(eq(user.id, buyer.id))).toHaveLength(0);
    const [kept] = await db().select().from(orders).where(eq(orders.id, order.id));
    expect(kept).toMatchObject({ userId: null, email: buyer.email });
  });
});
