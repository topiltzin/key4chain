# Feature Specification: key4chain Artisan E-Shop

**Feature Branch**: `001-artisan-eshop`

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "We are building an e-shop for handcraft keychains that supports
Mexican artisans. It will be deployed on Vercel, use Stripe for checkout and Neon for the
database. Focus on Puebla Talavera (https://www.pueblaentalavera.com/la-talavera-de-puebla) and
on artisans helping the community, with the same approach to giving back as
https://someonesomewhere.mx/en/pages/artisans. A modern store with best-practice UX and
usability. Customers can create an account or check out without one. Products: keychains,
earrings and Talavera pieces. Focus on the human part of the story."

## Clarifications

### Session 2026-12-19

- Q: Where are product images stored? → A: In Cloudflare R2.
- Q: May Vercel store any data or files? → A: No. Nothing is stored on Vercel.
- Q: May Vercel run the server code if it stores nothing? → A: Yes. One app on Vercel; data in
  Neon and images in R2.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Buy a piece without an account (Priority: P1)

A visitor browses keychains, earrings and Talavera pieces, opens a product, adds it to the
cart, and pays as a guest. They get a confirmation on screen and by email.

**Why this priority**: Without a sale there is no income for artisans.

**Independent Test**: With a few published products, a first-time visitor on a phone completes
a purchase and receives the confirmation.

**Acceptance Scenarios**:

1. **Given** a visitor on the catalog, **When** they filter by category, **Then** only products
   in that category appear, with photo, name, price, availability and artisan.
2. **Given** items in the cart, **When** the visitor checks out as a guest, **Then** they see
   item, shipping and total costs before paying and are never required to register.
3. **Given** a successful payment, **When** the visitor returns to the store, **Then** an order
   number is shown, a confirmation email is sent and stock is reduced.
4. **Given** a declined or abandoned payment, **When** the visitor returns, **Then** the cart is
   intact, no order is confirmed and they can retry.

---

### User Story 2 - Meet the person behind the piece (Priority: P2)

A visitor reads who made a piece, where and how, learns what Talavera is, and understands how
their purchase helps that artisan and community.

**Why this priority**: The human story is what sets the store apart from a generic shop.

**Independent Test**: From any product, a visitor reaches the maker's profile and from there
the maker's other pieces.

**Acceptance Scenarios**:

1. **Given** a product page, **When** the visitor views it, **Then** the maker's name, photo,
   town and a short personal story appear without leaving the page.
2. **Given** an artisan profile, **When** the visitor reads it, **Then** they see the person's
   story in their own words, their craft, their community and links to their products.
3. **Given** the Talavera page, **When** the visitor reads it, **Then** they learn its history,
   the making process and how certified Talavera differs from Talavera-inspired work.
4. **Given** the community page, **When** the visitor reads it, **Then** they see how artisans
   are paid and supported, with only figures the store can substantiate.

---

### User Story 3 - Create an account to follow orders (Priority: P3)

A customer registers, signs in, sees past orders and saves shipping addresses.

**Why this priority**: It improves repeat purchases, but selling works without it.

**Independent Test**: A customer registers, places an order, signs out, signs in again and
finds the order.

**Acceptance Scenarios**:

1. **Given** a completed guest order, **When** the customer creates an account and verifies the
   same email, **Then** that order appears in their history.
2. **Given** a signed-in customer, **When** they check out, **Then** saved details are
   pre-filled and editable.
3. **Given** a customer who forgot their password or access, **When** they request recovery,
   **Then** they regain access by email.
4. **Given** a signed-in customer, **When** they ask to delete their account, **Then** their
   profile data is removed and only legally required order records remain.

---

### User Story 4 - Run the store (Priority: P4)

The store owner adds products and artisan stories, updates stock and marks orders as shipped.

**Why this priority**: Needed for daily operation; the first launch can be seeded by hand.

**Independent Test**: The owner publishes a new product with its artisan and ships an order.

**Acceptance Scenarios**:

1. **Given** the owner, **When** they publish a product with photos, price, stock and artisan,
   **Then** it appears in the catalog.
2. **Given** a paid order, **When** the owner marks it shipped with a tracking reference,
   **Then** the customer is notified.

### Edge Cases

- Two shoppers try to buy the last one-of-a-kind piece: only one can complete; the other is
  told it is sold out and is not charged, or is refunded automatically.
- Price or stock changes while an item sits in the cart: the shopper sees the change before
  paying.
- The buyer closes the browser right after paying: the order is still recorded and confirmed.
- The payment notification arrives twice: only one order is created.
- An artisan stops working with the store: their products are unpublished; past orders keep
  the product details.
- A piece arrives broken (ceramic is fragile): the buyer finds the damage and return process.
- A shipping address is outside the EU (including the UK, Switzerland and Norway): the buyer
  is told before payment and cannot complete the order.
- A buyer withdraws from an order: the refund is recorded and stock is restored only once the
  piece is returned in saleable condition.

## Requirements *(mandatory)*

### Functional Requirements

**Catalog and cart**

- **FR-001**: The store MUST offer keychains, earrings and Talavera pieces, browsable by
  category and by artisan, with search and sorting by price and newness.
- **FR-002**: Each product MUST show several photos, price, size, materials, care
  instructions, availability, maker and a note that handmade pieces vary.
- **FR-003**: Visitors MUST be able to add, change and remove cart items, and the cart MUST
  persist on the same device between visits.

**Checkout and orders**

- **FR-004**: Visitors MUST be able to check out without an account.
- **FR-005**: The total, including shipping and VAT, MUST be shown before payment.
- **FR-006**: Card details MUST be handled only by the payment provider, never stored by the
  store.
- **FR-007**: The store MUST record each paid order exactly once, reduce stock and send a
  confirmation email.
- **FR-008**: The store MUST NOT sell more units than are in stock.
- **FR-009**: Guests MUST be able to check an order's status through a secure link in their
  email.

**Accounts**

- **FR-010**: Customers MUST be able to create an account, sign in, sign out and recover
  access.
- **FR-011**: Signed-in customers MUST see only their own orders and addresses.
- **FR-012**: Customers MUST be able to delete their account and data, subject to legal
  record keeping.

**Human story and trust**

- **FR-013**: Each product MUST be linked to an artisan or workshop with a profile: name,
  photo, town, craft and story.
- **FR-014**: The store MUST include a Talavera story page and a community impact page.
- **FR-015**: Artisan names, photos and quotes MUST be real and published with the person's
  consent. The store
  works with partner artisans who have agreed to this; each consent MUST be recorded, and
  withdrawing it MUST remove the person's story and images.
- **FR-016**: A product MUST be called certified Talavera only when it comes from a certified
  workshop (Denomination of Origin). Other ceramics MUST be labeled "Talavera-inspired" or
  "hand-painted ceramic".
- **FR-017**: Products worn on the skin or usable with food MUST disclose materials and glaze
  safety, including lead content; food use MUST NOT be claimed without proof.
- **FR-018**: Impact figures MUST come from the store's own verifiable records. Text and
  images from the reference sites MUST NOT be copied.
- **FR-019**: The store MUST publish shipping, returns, privacy and terms pages plus a contact
  channel.

**Usability and accessibility**

- **FR-020**: The store MUST be designed for phones first and work on tablets and desktops.
- **FR-021**: It MUST meet WCAG 2.2 AA: readable contrast, keyboard use, image descriptions,
  labeled fields, and tap targets of at least 44 by 44 pixels.
- **FR-022**: Every action MUST give visible feedback; form errors MUST appear next to the
  field, say how to fix it and keep what the user typed.
- **FR-023**: Motion MUST respect the user's reduced-motion setting.

**Store management**

- **FR-024**: Only authorized staff MUST be able to manage products, artisans, stock and
  orders. The owner or a
  small team MUST be able to do all of this from a simple admin screen, without technical
  help.

**Market**

- **FR-025**: The store MUST sell only to shipping addresses inside the European Union, with
  all prices in euros. The interface and content are in English at launch and MUST allow
  adding other languages later.
- **FR-026**: Displayed prices MUST include VAT, at the rate required for the delivery
  country, and orders MUST provide a VAT receipt.
- **FR-027**: Buyers MUST be informed of the 14-day right of withdrawal and be able to
  exercise it through an online function, including as guests.
- **FR-028**: Personal data MUST be handled according to GDPR, including consent before any
  non-essential cookies, and requests to access or delete data (guests included).
- **FR-029**: Product pages MUST show the product safety information EU law requires,
  including the manufacturer and the responsible business in the EU.

### Key Entities

- **Product**: name, category, description, photos, price, stock, materials, certification
  status; made by one artisan or workshop.
- **Artisan / Workshop**: name, photo, town, craft, story, consent record; makes many products.
- **Customer**: optional account with email and saved addresses; has many orders.
- **Order**: buyer contact, shipping address, items with price at purchase, totals, payment
  status, fulfillment status; may belong to no account.
- **Cart**: the items and quantities a visitor intends to buy.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor on a phone can go from product page to paid order in under
  3 minutes.
- **SC-002**: At least 90% of test users complete a guest purchase on the first attempt.
- **SC-003**: Main pages show their content within 2.5 seconds on a typical mobile connection.
- **SC-004**: From any product, the maker's story is visible on the page and the full profile
  is one tap away.
- **SC-005**: 100% of published products name their maker and state materials and
  certification status.
- **SC-006**: No paid order is lost or duplicated, and no item is sold beyond stock.
- **SC-007**: Accessibility checks on browsing and checkout report no critical issues.
- **SC-008**: In testing, 8 of 10 visitors can say who made the piece they viewed and how
  buying it helps.

## Assumptions

- The user has decided the platforms: Vercel for hosting, Stripe for checkout and Neon for the
  database. These are constraints for planning.
- Images are stored in Cloudflare R2, and no data or files are stored on Vercel. Vercel runs the
  app, including its server code; its temporary page cache and request logs are acceptable.
- One store sells on behalf of the artisans; this is not a marketplace where artisans open
  their own shops or are paid automatically.
- Stock is already in the EU and ships from there. Import from Mexico, customs and
  warehousing are handled outside the store.
- English is the launch language; no specific language was requested.
- The EU obligations in FR-026 to FR-029, and lead-release limits for ceramics that touch
  food, must be confirmed with a legal or tax advisor before launch.
- The catalog is small at launch (under 200 products) with limited stock.
- Out of scope for the first version: reviews, wishlists, discount codes, subscriptions,
  wholesale and native mobile apps.
- Product photos, artisan material and policy texts are supplied by the store owner.
- The visual direction is a modern, warm, photography-led store inspired by Talavera craft.
  It will be defined during planning with the `design-taste-frontend` and `ui-ux-pro-max`
  skills.
- Background on Talavera comes from the pueblaentalavera.com page, a commercial seller's site.
  It cites the standard NOM-132-SCFI-1998 and UNESCO heritage listing in 2019. These claims
  should be checked against official sources before publishing.
