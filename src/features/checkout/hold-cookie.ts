import { cookies } from "next/headers";
import { isSignedBy, sign } from "@/lib/sign";

// Strictly necessary cookie: remembers this shopper's unpaid stock hold.
const NAME = "k4c_hold";
const MAX_AGE_SECONDS = 35 * 60;

export type HoldCookie = {
  read(): Promise<string | null>;
  write(orderId: string): Promise<void>;
  clear(): Promise<void>;
};

export const holdCookie: HoldCookie = {
  async read() {
    const [orderId, signature] = (await cookies()).get(NAME)?.value.split(".") ?? [];
    return orderId && signature && isSignedBy("hold", orderId, signature) ? orderId : null;
  },
  async write(orderId) {
    (await cookies()).set(NAME, `${orderId}.${sign("hold", orderId)}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: MAX_AGE_SECONDS,
      path: "/",
    });
  },
  async clear() {
    (await cookies()).delete(NAME);
  },
};
