# Sugar Cloud Bakery

React + Vite storefront and baker dashboard, backed by Supabase (Postgres, Auth, Row Level Security).

## Features

- **Routing**: React Router with protected routes (`/my-orders`, `/admin`) and lazy-loaded pages.
- **Components**: parent → child props (Storefront passes data down to Menu, Cards, Cart), `useState`, events, conditional rendering, `.map()` lists.
- **Forms & validation**: checkout wizard, custom cake builder, admin pastry form, login/sign-up. All validators live in `src/lib/validators.js`.
- **Search & filter**: live search and category filters on the menu.
- **API calls**: `fetch`-based async calls with GET, POST, PATCH (update) and DELETE, timeouts and error mapping (`src/lib/http.js`).
- **CRUD**: admin creates, reads, updates and deletes pastries and orders. Customers read and cancel their own orders.
- **Authentication**: Supabase Auth (hashed passwords, JWT sessions, automatic token refresh).
- **Security**: Row Level Security on every table, encrypted client storage (AES-GCM), strict CSP and security headers (`vercel.json`), input validation on the client and constraints in the database.

## Project structure

```
src/
  config/      env + app constants (single source of truth)
  lib/         http client, encrypted storage, validators, formatting
  services/    API layer: authService, pastryService, orderService, mappers
  context/     AuthContext, CartContext (providers only)
  hooks/       useAuth, useCart, useFetch, useToast
  components/
    common/    Field, Modal, Toast, Reveal, ProtectedRoute, ConfigError
    layout/    Navbar, Footer
    shop/      Hero, Menu, PastryCard, BoxBuilder, CartSidebar, CheckoutModal…
    admin/     StatsRow, PastryForm, PastryTable, KitchenBoard
  pages/       Storefront, CustomOrder, MyOrders, Login, AdminDashboard
supabase/
  schema.sql   tables, RLS policies, triggers
  seed.sql     sample menu
```

## Setup (about 10 minutes)

### 1. Create the Supabase project
1. Go to supabase.com → **New project**. Save the database password somewhere safe.
2. **Project Settings → API**: copy the **Project URL** and the **publishable / anon key**.
   Use only that anon key. Never use the `service_role` key in this project.

### 2. Create the database
1. In Supabase open **SQL Editor → New query**.
2. Paste the contents of `supabase/schema.sql` and run it.
3. Paste `supabase/seed.sql` and run it to load sample pastries.
4. **Authentication → Providers → Email**: keep it enabled. Turn "Confirm email" on or off as you prefer.

### 3. Configure environment variables
Locally, copy `.env.example` to `.env` and fill in:
```
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-anon-key
```
On Vercel: **Settings → Environment Variables** → add the same two names, then redeploy.

### 4. Run it
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
```

### 5. Create the admin account
1. Sign up in the app with your email.
2. In the SQL Editor run:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'your-email@example.com');
   ```
3. Log out and back in. The **Admin** link appears.

## Security notes

- **Row Level Security is the real protection.** Everything the browser sends can be modified, so the database checks every request: anon users can read the menu and place orders, only admins change the menu or order status, and customers see only their own orders.
- **Route guards in the UI are for convenience only.** They just hide pages; RLS blocks the data.
- **Encryption:** the session and cart are encrypted in the browser with AES-GCM 256. The key cannot be exported and lives in IndexedDB. It protects against casual inspection of localStorage, not against an attacker who controls the page.
- **Known limitation:** order totals are calculated in the browser. For a real payment flow, compute prices on the server (for example with a Supabase Edge Function or a Postgres function) before storing the order.
- **Passwords** are hashed by Supabase Auth and never stored or logged by this app.
- **Headers:** `vercel.json` sets a Content-Security-Policy, HSTS, `X-Frame-Options: DENY` and other headers.
