import type { Order, OrderItem } from "@/db/schema";
import { countryName } from "@/lib/eu";
import { formatEuros } from "@/lib/money";
import { order as text } from "./messages";

function Totals({ order }: { order: Order }) {
  const rows: [string, number][] = [
    [text.subtotal, order.subtotalCents],
    [text.shipping, order.shippingCents],
    [text.vat, order.vatCents],
    [text.total, order.totalCents],
  ];
  return (
    <dl>
      {rows.map(([label, cents]) => (
        <div key={label} className="flex justify-between">
          <dt>{label}</dt>
          <dd>{formatEuros(cents)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function OrderSummary({ order, items }: { order: Order; items: OrderItem[] }) {
  const address = order.shippingAddress;
  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 py-2">
            <span>
              {item.quantity} x {item.productName}{" "}
              <span className="text-muted">{text.by(item.artisanName)}</span>
            </span>
            <span>{formatEuros(item.unitPriceCents * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <Totals order={order} />
      {address && (
        <p>
          <span className="block text-sm text-muted">{text.address}</span>
          {[address.name, address.line1, address.line2, `${address.postalCode} ${address.city}`]
            .filter(Boolean)
            .join(", ")}
          , {countryName(address.country)}
        </p>
      )}
    </div>
  );
}
