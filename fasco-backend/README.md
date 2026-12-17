# FASCO API

Express API for FASCO authentication, product management, and server-side YouCam virtual try-on.

## Setup

```bash
npm install
cp .env.example .env
```

Set these values in `.env`:

- `MONGODB_URI` - MongoDB Atlas connection string. This is server-only; do not put it in the Vite app.
- `MONGODB_DB` - development/test database name, for example `fasco_dev`.
- `FIREBASE_PROJECT_ID` - the Firebase project ID used to verify ID tokens. This must match `VITE_FIREBASE_PROJECT_ID` in the Vite app.
- `YOUCAM_API_KEY` - server-only YouCam API key. Never expose it to Vite or the browser.
- `YOUCAM_BASE_URL` - defaults to `https://yce-api-01.makeupar.com`.
- `TRY_ON_RATE_LIMIT` - new try-on jobs per verified user per window. Defaults to `5`.
- `TRY_ON_RATE_WINDOW_MS` - rate-limit window in milliseconds. Defaults to `600000` (10 minutes).
- `YOUCAM_POLL_INTERVAL_MS` - minimum interval between provider status polls. Defaults to `10000`.
- `PAYSTATION_MERCHANT_ID` / `PAYSTATION_PASSWORD` - PayStation sandbox merchant credentials. Server-only.
- `PAYSTATION_BASE_URL` - defaults to `https://sandbox.paystation.com.bd`. Live charging is disabled unless `PAYSTATION_ALLOW_LIVE=true`.
- `PUBLIC_BASE_URL` - public HTTPS origin of this API. Used to build PayStation return/IPN URLs (use an ngrok or Cloudflare tunnel for local sandbox testing).
- `PAYSTATION_CALLBACK_URL` - optional explicit browser-return URL. Defaults to `<PUBLIC_BASE_URL>/api/checkout/paystation/return`.
- `CLIENT_ORIGIN` / `CLIENT_RETURN_URL` - where a validated payment returns the shopper. Defaults to the first `CLIENT_ORIGIN` + `/thank-you`.
- `ORDER_RECONCILE_INTERVAL_MS` - minimum interval between server-side payment-status checks. Defaults to `8000`.
- Service account credentials are optional for ID-token verification. Use `GOOGLE_APPLICATION_CREDENTIALS` or `FIREBASE_SERVICE_ACCOUNT_JSON` only if you need privileged Firebase Admin operations.

In MongoDB Atlas, create a database user, allow your current IP (or `0.0.0.0/0` for a short demo), and use the driver connection string from **Connect > Drivers**.

## Commands

```bash
npm run dev              # start with reload
npm start                # start normally
npm test                 # mocked middleware, validation, product, try-on, pricing and checkout tests
npm run seed             # import the catalog once (idempotent)
npm run test:youcam      # one real YouCam upload + V4 task; consumes credits
```

`npm run seed` upserts by the public numeric `id` using `$setOnInsert` only. Running it repeatedly inserts nothing, does not overwrite admin edits, and does not restore archived/deleted products.

`npm run test:youcam` uses a docs sample photo and garment reference, uploads through the YouCam File API, creates one `full_body` V4 task, and polls until it finishes. It prints the temporary result URL for verification. Do not run it repeatedly.

## Product storage

Products are stored in MongoDB in USD. The storefront converts USD to BDT for display in `fasco/src/lib/price.js`. The API never converts prices except at checkout, where `src/lib/pricing.js` reproduces the same USD -> BDT conversion once so the authoritative charged amount matches the displayed amount.

Products keep the existing numeric public `id`, so `/product/:id` links stay valid. Deletes set `isArchived: true`; archived products are hidden from public endpoints but remain in the database for historical orders.

No per-product try-on configuration is required. Every product uses its storefront `image` as the YouCam garment reference. Optional `tryOnImage` and `tryOnColorImages` overrides remain accepted through the API for existing data, but the admin upload form does not ask for them.

## Virtual try-on

Try-on generation requires a verified Firebase email. Product management remains public.

The shopper photo is uploaded to YouCam's File API and is never stored by this backend. The job stores only the provider task ID and, after success, the temporary result URL. Jobs expire after 24 hours through a MongoDB TTL index. YouCam result URLs expire after about 2 hours.

If an item has no `garmentCategory`, the API sends `auto`. If the provider rejects a storefront image as an unsuitable garment reference, the user sees a normal try-on error and can try another item or photo.

## Hosted checkout (PayStation sandbox)

Checkout requires a signed-in user with a verified email. The Vite app asks this API to price the cart, then redirects the shopper to PayStation's hosted page for bKash (MFS) or cards. Card details are never posted to this API or stored by FASCO.

Pricing is authoritative on the server: FASCO10 is 10% off the subtotal, gift wrap is ৳1,200, and shipping is ৳4,800, free once the subtotal reaches ৳18,000. The same rules live in `fasco/src/lib/price.js` for display.

Order lifecycle: `pending` -> `processing` -> `paid` (or `failed`/`cancelled`, and later `refunded`). Orders are stored in MongoDB by `paymentAttemptId` and `invoiceNumber` (both unique).

Payment confirmation never trusts the browser redirect. After the shopper returns, and again if PayStation sends an IPN, the API calls PayStation's **Transaction Status API** server-side and only then marks an order `paid`. The IPN route is idempotent: duplicate or late notifications cannot double-credit or downgrade a paid order. A browser return can only report a cancellation/failure, never a success.

Set the PayStation dashboard IPN URL to:

```text
<PUBLIC_BASE_URL>/api/checkout/paystation/ipn
```

Sandbox end-to-end testing needs a public HTTPS URL for the API. For local development, expose port `3001` with a tunnel and set `PUBLIC_BASE_URL` to that tunnel origin. `PAYSTATION_ALLOW_LIVE` must stay unset/false in development; the client refuses the live host unless it is explicitly enabled.

Payment failures return `400` for invalid input, `409` for cart/price changes or a used attempt, `202` while a payment is starting, `502` when the gateway cannot be reached, and `503` when status is still processing.

## Endpoints

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | public | API, Firebase Admin, MongoDB and YouCam configuration status |
| GET | `/api/products` | public | Paginated active products. Supports `search`, `category`, `collection`, `brand`, `tag`, `size`, `color`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`, `all`. |
| GET | `/api/products/:id` | public | Active product detail by public numeric ID |
| GET | `/api/products/admin/all` | public | All products, including archived |
| POST | `/api/products` | public | Create a product |
| PUT | `/api/products/:id` | public | Update a product |
| DELETE | `/api/products/:id` | public | Archive a product |
| POST | `/api/try-ons` | verified email | Multipart `photo`, `productId`, optional `color` and `requestId` |
| GET | `/api/try-ons/:id` | job owner | Job status/result; polls YouCam at most every `YOUCAM_POLL_INTERVAL_MS` |
| POST | `/api/checkout/quote` | verified email | Authoritative BDT quote for cart items, discount code and gift wrap |
| POST | `/api/checkout/pay` | verified email | Creates one pending order and returns the PayStation hosted `paymentUrl` |
| GET | `/api/checkout/paystation/return` | public | Browser return target; reconciles server-side, then redirects to the app |
| POST | `/api/checkout/paystation/ipn` | public | PayStation IPN; validates via Transaction Status API and is idempotent |
| GET | `/api/orders/:paymentAttemptId` | order owner | Order status for the thank-you page; reconciles active orders |
| GET | `/api/me` | signed in | Decoded Firebase user claims |
| GET | `/api/verified` | verified email | Test endpoint for verified email access |

Try-on errors use `400` for invalid input, `429` for rate limits, `502`/`503` for provider failures, and `404` when another user requests a job.

Product management endpoints do not verify a Firebase token or admin claim.

Admin UI: `/admin/products` in the Vite app. The Admin tab is shown only to signed-in users, but the page and product API do not perform an admin-role check.
