export const order = {
  title: (number: string) => `Order ${number}`,
  statuses: {
    pending: "Waiting for payment",
    paid: "Paid. We are preparing it.",
    shipped: "Shipped",
    expired: "Not paid",
    withdrawal_requested: "Withdrawal requested",
    refunded: "Refunded",
  },
  subtotal: "Subtotal",
  shipping: "Shipping",
  vat: "VAT included",
  total: "Total",
  address: "Shipping to",
  tracking: "Tracking reference",
  invoice: "View invoice",
  by: (artisan: string) => `by ${artisan}`,
};

export const success = {
  title: "Thank you",
  paid: "Your payment is confirmed. We sent the details to your email.",
  waiting: "We are confirming your payment. This page updates by itself.",
  slow: "Confirmation is taking longer than usual. You will receive an email once it arrives.",
  orderNumber: "Order number",
  toShop: "Back to the shop",
};

export const confirmationEmail = {
  subject: (number: string) => `Your key4chain order ${number}`,
  intro: "Thank you for your order. Each piece is made by hand by a Mexican artisan.",
  total: (amount: string) => `Total paid: ${amount} (VAT included)`,
  link: "Order status and invoice:",
};

export const withdrawalEmail = {
  subject: (number: string) => `We received your withdrawal for order ${number}`,
  body: "We have received your withdrawal request for these pieces:",
  link: "Order status:",
};

export const withdrawal = {
  title: "Return pieces",
  help: "You can withdraw from the purchase until 14 days after delivery. Choose what to return.",
  quantity: (name: string) => `${name}: how many`,
  reason: "Reason (optional)",
  review: "Continue",
  nothing: "Choose at least one piece.",
  confirmTitle: "Confirm your withdrawal",
  confirm: "Confirm withdrawal",
  back: "Go back",
  sending: "Sending",
  done: "Your withdrawal is recorded. We sent a confirmation to your email.",
  doneNoEmail: "Your withdrawal is recorded. The confirmation email could not be sent.",
  failed: "This could not be recorded. Reload the page and try again.",
};
