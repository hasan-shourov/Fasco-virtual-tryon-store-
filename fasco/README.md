# FASCO - E-Commerce Fashion Store

A fully functional e-commerce fashion website built with **React (Vite)** and **Tailwind CSS**. The design follows a modern, elegant, black-and-white fashion store aesthetic at 1920px desktop width, with full responsive behavior.

## Tech Stack
- **React 19** + **Vite 8**
- **Tailwind CSS 4** (CSS-based theme configuration)
- **React Router 7** for routing
- **lucide-react** icons

## Design Tokens
- **Fonts:** Volkhov (headings/hero), Jost (body), Poppins (labels/buttons), Digital Numbers (countdown)
- **Colors:** Primary black `#000000`, white `#FFFFFF`, dark gray `#484848`, medium gray `#8A8A8A`/`#666666`, light gray `#F8F8F8`/`#F1F1F1`, red accent `#DA3F3F`/`#EF2D2D`, soft pink `#FFD1DC`, light blue `#8DB4D2`, soft red bg `#FDEFEE`
- **Layout:** Max-width 1920px, centered content, clean minimalist aesthetic

## Pages
| Route | Page |
|---|---|
| `/` | Homepage (hero, brand logos, new arrivals, deal of the month, testimonials, slider, instagram, newsletter) |
| `/shop` | Shop page with sidebar filters, sorting, view toggles, pagination |
| `/shop?collection=discount_deals` | Shop pre-filtered to Deals (used by the Deals nav link) |
| `/shop?collection=new_arrivals` | Shop pre-filtered to New Arrivals (used by the New Arrivals nav link) |
| `/product/:id` | Product detail (gallery, size/color, quantity, countdown, stock, related, try-on) |
| `/cart` | Shopping cart table with quantity controls and gift wrap |
| `/checkout` | Multi-section checkout (contact, delivery, payment) + order summary |
| `/signin` | Sign In |
| `/signup` | Sign Up |
| `/forgot-password` | Firebase-hosted password reset email |
| `/verify-email` | Resend verification email / continue after verifying |
| `/thank-you` | Order confirmation with confetti backdrop |
| `/wishlist` | Hearted products |
| `/faq`, `/contact`, `/privacy-policy`, `/terms` | Footer info pages |
| `/careers`, `/blog`, `/invoicing`, `/contract` | Footer company pages |

## Features
- Product catalog with images, prices, sale prices, stock status, badges
- Sidebar filtering (size, color, price, brand, collection, tags) + sorting
- Product detail with thumbnail gallery, selectors, live viewer count, stock progress bar
- AI virtual try-on from product cards and product detail; verified Firebase account required
- Cart management (add/remove, quantity +/-, gift wrapping, subtotal)
- Slide-over mini cart from the right with overlay
- Checkout flow with discount code and price calculations
- Firebase auth (email/password, Google sign-in, email verification, password reset)
- Newsletter subscription, real-time countdown timers, pagination, category tabs
- Testimonial carousel (auto-advancing, arrow/dot navigation), brand logos auto-sliding marquee
- Night mode: light/dark toggle in the navbar with local storage persistence
- Prices displayed in Bangladeshi Taka (`৳`, rate USD 120) across the whole store
- Mobile filter drawer (slides in from the right) on the shop page
- Payment method logos (Visa, Mastercard, PayPal, Google Pay) in the footer and checkout
- Scroll-to-top, breadcrumbs, search overlay, wishlist

## Getting Started
```bash
npm install
npm run dev      # start dev server
npm run build    # production build
npm run lint     # run oxlint
npm run preview  # preview production build
```

## Authentication
1. Copy `.env.example` to `.env` and fill in the Firebase Web app config. These values are public by design; server credentials never go here.
2. Enable Email/Password and Google providers in Firebase Authentication.
3. Start the sibling API with `cd ../fasco-backend && npm install && npm run dev`.
4. Sign up to receive a real Firebase verification email, then use `/verify-email` to resend or continue after clicking the link.

## Virtual Try-On
1. Add `YOUCAM_API_KEY` to `fasco-backend/.env`. The key is server-only and must never be added to Vite env files.
2. Shoppers can open Try On from any product card or the product detail page. No product-level try-on setup is required.
3. Guests sign in first and return to the same product; unverified users see a verification link.
4. The backend uploads the shopper photo to YouCam, polls the V4 task, and returns a temporary result URL. Photos are not stored.

## Project Structure
```text
src/
  components/
    auth/       # AuthLayout (split form/image layout)
    cart/       # MiniCart drawer
    common/     # BrandIcons, loading/error states
    home/       # Homepage section components
    layout/     # Navbar, Footer, banners, breadcrumbs, search
    product/    # ProductCard
    shop/       # ShopSidebar, Pagination
    tryon/      # TryOnLauncher, TryOnModal
  context/      # Cart, Wishlist, Theme, Products, Firebase Auth
  data/         # Product/catalog data
  lib/          # Firebase SDK, API, try-on and price helpers
  pages/        # Route-level pages
  App.jsx       # Router setup
  main.jsx      # Entry point
  index.css     # Tailwind theme + global styles
```
