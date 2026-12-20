import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, type FieldSpec } from "@/components/action-form";
import { Card } from "@/components/card";
import { db } from "@/db/client";
import type { Address, Order } from "@/db/schema";
import { deleteAccount, deleteAddress, saveAddress } from "@/features/accounts/actions";
import { account as text } from "@/features/accounts/messages";
import { accountAddresses, accountOrders } from "@/features/accounts/queries";
import { SignOutButton } from "@/features/accounts/sign-out-button";
import { order as orderText } from "@/features/orders/messages";
import { orderToken } from "@/features/orders/token";
import { countryName, EU_COUNTRIES } from "@/lib/eu";
import { formatEuros } from "@/lib/money";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: text.title, robots: { index: false } };

const addressFields: FieldSpec[] = [
  { name: "recipient", label: text.recipient },
  { name: "street", label: text.street },
  { name: "city", label: text.city },
  { name: "postalCode", label: text.postalCode },
  {
    name: "country",
    label: text.country,
    type: "select",
    options: EU_COUNTRIES.map((code) => ({ value: code, label: countryName(code) })).sort((a, b) =>
      a.label.localeCompare(b.label),
    ),
  },
];

function Orders({ orders }: { orders: Order[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">{text.orders}</h2>
      {orders.length === 0 && <p>{text.noOrders}</p>}
      <ul className="divide-y divide-line">
        {orders.map((order) => (
          <li key={order.id}>
            <Link
              href={`/orders/${order.id}?token=${orderToken(order.id)}`}
              className="flex min-h-11 flex-wrap justify-between gap-2 py-2 hover:text-primary"
            >
              <span className="font-medium">{order.number}</span>
              <span className="text-muted">{orderText.statuses[order.status]}</span>
              <span>{formatEuros(order.totalCents)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Addresses({ addresses }: { addresses: Address[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{text.addresses}</h2>
      {addresses.map((address) => (
        <Card key={address.id}>
          <p>
            {address.recipient}, {address.street}, {address.postalCode} {address.city},{" "}
            {countryName(address.country)}
          </p>
          <ActionForm
            action={deleteAddress}
            fields={[{ name: "id", label: "", type: "hidden", value: address.id }]}
            submit={text.removeAddress}
            variant="secondary"
          />
        </Card>
      ))}
      <ActionForm action={saveAddress} fields={addressFields} submit={text.addAddress} />
    </section>
  );
}

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  const [orders, addresses] = await Promise.all([
    accountOrders(db(), user),
    accountAddresses(db(), user.id),
  ]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{text.title}</h1>
        <SignOutButton />
      </header>
      <Orders orders={orders} />
      <Addresses addresses={addresses} />
      <section className="flex flex-col gap-3 border-t border-line pt-4">
        <h2 className="text-xl font-semibold">{text.deleteTitle}</h2>
        <p>{text.deleteHelp}</p>
        <ActionForm
          action={deleteAccount}
          fields={[{ name: "confirm", label: text.confirmDelete, type: "checkbox" }]}
          submit={text.deleteTitle}
          variant="danger"
        />
      </section>
    </div>
  );
}
