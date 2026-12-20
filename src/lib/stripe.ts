import Stripe from "stripe";
import { env } from "./env";

let shared: Stripe | undefined;

export function stripe(): Stripe {
  shared ??= new Stripe(env("stripe").STRIPE_SECRET_KEY);
  return shared;
}
