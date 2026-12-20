# Contract: Pages

| Path | Shows | Access |
|------|-------|--------|
| `/` | Featured pieces and makers, how buying helps | Public |
| `/shop` | Catalog; `category`, `artisan`, `q`, `sort` in the URL | Public |
| `/products/[slug]` | Photos, price, details, safety information, maker's story | Public |
| `/artisans`, `/artisans/[slug]` | Profiles and each maker's pieces | Public |
| `/talavera` | History, process, certified versus inspired | Public |
| `/community` | How artisans are paid and supported | Public |
| `/cart` | Items, shipping fee, total | Public |
| `/checkout/success` | Order number for a `session_id` | Public |
| `/orders/[id]?token=` | Order status, invoice, withdrawal | Valid token or owner |
| `/sign-in`, `/sign-up`, `/reset-password` | Authentication | Public |
| `/account` | Orders, addresses, delete account | Signed in |
| `/admin/**` | Products, artisans, orders, withdrawals | Admin role |
| `/legal/[page]`, `/contact` | Shipping, returns, privacy, terms, contact | Public |

## Rules for every page

- Designed for phones first; tap targets at least 44 by 44 pixels.
- Loading, empty and error states each offer a next step.
- Forms keep input and show errors next to the field.
- Unauthorized access to an order or admin page reveals nothing about whether it exists.
