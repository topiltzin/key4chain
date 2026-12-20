// DRAFT texts. The owner must complete them and a legal advisor must review them before launch.
export const draftNotice =
  "DRAFT: this text has not been legally reviewed and the business details are still missing.";

type Section = { heading: string; paragraphs: string[] };

export const legalPages: Record<string, { title: string; sections: Section[] }> = {
  shipping: {
    title: "Shipping",
    sections: [
      {
        heading: "Where we ship",
        paragraphs: ["We ship within the European Union only, and prices are in euros."],
      },
      {
        heading: "Cost",
        paragraphs: ["One flat fee applies to every EU country. It is shown before you pay."],
      },
      {
        heading: "Damaged pieces",
        paragraphs: [
          "If a piece arrives damaged, contact us with your order number and a photo so we can " +
            "put it right.",
        ],
      },
    ],
  },
  returns: {
    title: "Returns",
    sections: [
      {
        heading: "14 days to change your mind",
        paragraphs: [
          "You can withdraw from your purchase until 14 days after delivery, for all or some of " +
            "the pieces.",
          "Open the link in your order email, choose the pieces and confirm. We email you an " +
            "acknowledgment.",
        ],
      },
      {
        heading: "Refunds",
        paragraphs: [
          "We refund the returned pieces to the card you paid with. When the whole order is " +
            "withdrawn, we also refund the shipping fee.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy",
    sections: [
      {
        heading: "What we keep",
        paragraphs: [
          "Your email, shipping address and order details. If you create an account, also your " +
            "name, password (stored only as a hash) and saved addresses.",
          "Card details go to Stripe and never reach this store.",
          "While pieces are held for your payment we keep a scrambled form of your network " +
            "address, to stop one person from blocking the stock.",
        ],
      },
      {
        heading: "Who processes it",
        paragraphs: [
          "Stripe (payments), Neon (database), Vercel (website), Cloudflare (images) and Resend " +
            "(email).",
        ],
      },
      {
        heading: "Cookies",
        paragraphs: [
          "Only cookies the store needs to work: signing in and holding your pieces while you " +
            "pay. Your cart is kept in your browser. There is no tracking or analytics.",
        ],
      },
      {
        heading: "Your rights",
        paragraphs: [
          "You can ask for a copy of your data or for its deletion. Some order records must be " +
            "kept by law. You can also complain to your data protection authority.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms of sale",
    sections: [
      {
        heading: "Handmade pieces",
        paragraphs: [
          "Every piece is made by hand, so colour and pattern differ slightly from the photo.",
        ],
      },
      {
        heading: "Prices and payment",
        paragraphs: ["Prices are in euros and include VAT. Payment is by card through Stripe."],
      },
      {
        heading: "Your legal rights",
        paragraphs: [
          "Your statutory guarantee and consumer rights are not limited by these terms.",
        ],
      },
    ],
  },
};
