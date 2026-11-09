# PROJECT_LEARNING_GUIDE — KhShop Frontend

> **What this document is:** a complete, beginner-friendly technical study guide for the KhShop frontend. Every statement below was verified by reading the actual source code in this repository. Filenames, function names, endpoint paths and code snippets are real. Where something cannot be determined from the frontend source alone (for example how the backend works internally), it is explicitly marked as **unknown / not verifiable from this repository**.
>
> **Analysis date:** 2026-10-27 · **Codebase:** ~195 source files, ~25,000 lines of JS/JSX under `src/`
>
> **No source code was modified** to produce this guide. Only this Markdown file was added.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [Folder Structure](#3-folder-structure)
4. [Application Architecture](#4-application-architecture)
5. [Application Startup Flow](#5-application-startup-flow)
6. [Routing and Layout System](#6-routing-and-layout-system)
7. [Component Architecture](#7-component-architecture)
8. [State Management](#8-state-management)
9. [API Communication](#9-api-communication)
10. [Authentication Flow](#10-authentication-flow)
11. [Detailed Feature-by-Feature Analysis](#11-detailed-feature-by-feature-analysis)
12. [Feature Execution Flow Diagrams](#12-feature-execution-flow-diagrams)
13. [Important Files to Study](#13-important-files-to-study)
14. [Important Code Explanations](#14-important-code-explanations)
15. [Frontend Learning Roadmap](#15-frontend-learning-roadmap)
16. [Glossary of Technical Terms](#16-glossary-of-technical-terms)
17. [Beginner-Friendly Project Summary](#17-beginner-friendly-project-summary)
18. [Questions I Should Be Able to Answer](#18-questions-i-should-be-able-to-answer-after-studying-this-project)
- [Appendix A — Complete API Endpoint List](#appendix-a--complete-api-endpoint-list)
- [Appendix B — Dead / Unused Code](#appendix-b--dead--unused-code-found-in-the-repository)
- [Appendix C — Limits of This Analysis](#appendix-c--limits-of-this-analysis)

---

## 1. Project Overview

**KhShop** is a fashion e-commerce web application (shoes, shirts, pants) with **two applications inside one codebase**:

| Area | URL prefix | Who uses it | Route file |
|---|---|---|---|
| **Customer storefront** | `/` (e.g. `/shop`, `/cart`, `/checkout`) | Shoppers | `src/routes/CustomerRoutes.jsx` |
| **Admin dashboard** | `/admin` (e.g. `/admin/products`) | Staff, Admins, Super Admins | `src/routes/AdminRoutes.jsx` |

Both areas live in one React app: a component called `RouterSwitch` (`src/App.jsx:10-14`) looks at the browser URL and renders one of the two route files.

- **Frontend:** React 18 + Vite + Tailwind CSS + React Router — a Single Page Application ("SPA").
- **Backend:** a Laravel (PHP) REST API. The backend **source code is not part of this repository** — the frontend only knows it as HTTP endpoints starting with `/v1/...`.
- **Persistence:** the browser's `localStorage` (guest cart, guest wishlist, auth token, user profile) and `sessionStorage` (a checkout duplicate-order guard).
- **Language:** plain JavaScript with JSX (React's HTML-like syntax). There is **no TypeScript** (`@types/react` exists only so editor tooling works).

**Important verified fact about mock data:** `src/services/config.js` exports `USE_MOCK` (from env variable `VITE_USE_MOCK`), but **nothing in the entire `src/` tree imports it** (verified by search). The README's claim that `VITE_USE_MOCK=true` switches the app to local mock data is **stale documentation** — the app always calls the live API (except a few static files in `src/data/`, see Appendix B).

---

## 2. Technology Stack

### 2.1 Runtime dependencies (`package.json`)

| Package | Version | What it does in *this* project |
|---|---|---|
| `react` | ^18.3.1 | The UI library: components, `useState`, `useEffect`, context. |
| `react-dom` | ^18.3.1 | Renders React into the browser DOM. Used once, in `src/main.jsx`. |
| `react-router-dom` | ^6.28.0 | Client-side routing: `BrowserRouter`, `Routes`, `Route`, `Navigate`, `Link`, `useParams`, `useNavigate`, `useLocation`, `useSearchParams`, `Outlet`, lazy pages. |
| `axios` | ^1.7.9 | HTTP client used by every API call (`src/utils/createApiClient.js`). |
| `lucide-react` | ^0.468.0 | Icon set (e.g. `ShoppingBag`, `Heart`, `Minus`, `Plus` in `ProductDetails.jsx`). |
| `recharts` | ^3.10.1 | Charts — only used by admin `SalesChart.jsx` and the report pages. |

### 2.2 Development dependencies

| Package | Purpose in this project |
|---|---|
| `vite` ^6.0.5 | Build tool + dev server (`npm run dev` → http://localhost:5173). |
| `@vitejs/plugin-react` | Enables React JSX/fast refresh inside Vite. |
| `tailwindcss` ^3.4.17, `postcss`, `autoprefixer` | Utility-first CSS (`tailwind.config.js`, `postcss.config.js`, `src/index.css`). |
| `eslint` ^9.17.0 + `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals` | Linting (flat config in `eslint.config.js`). `npm run lint`. |
| `@types/react`, `@types/react-dom` | Editor/type hints only — the project is JavaScript, not TypeScript. |

### 2.3 Scripts

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview",
  "lint": "eslint ."
}
```

| Command | Effect |
|---|---|
| `npm run dev` | Starts the Vite dev server (hot reload). |
| `npm run build` | Creates production files in `dist/` (hashed JS/CSS chunks — route-level code splitting is active). |
| `npm run preview` | Serves the built `dist/` folder locally. |
| `npm run lint` | Runs ESLint on the project. |

### 2.4 Package manager

**npm** — proven by `package-lock.json` (no `yarn.lock` / `pnpm-lock.yaml`).

### 2.5 Configuration files

| File | What it configures |
|---|---|
| `vite.config.js` | React plugin + path alias `@ → src`. **Note:** no file in `src/` actually imports with `@/...` (verified) — all imports are relative (`../../../hooks/...`). The alias exists but is unused. |
| `tailwind.config.js` | Scans `./index.html` and `./src/**/*.{js,jsx}`; defines custom colors (`accent` red `#e63946`, an `admin.*` palette with indigo primary `#4338CA` and dark sidebar `#0B1120`), the Inter font stack, 9 keyframe animations (`fade-in`, `slide-in-right`, `slide-up`, `pop`, `mega-in`, …) and delays 150/300/450 ms. |
| `postcss.config.js` | Stock: `tailwindcss` + `autoprefixer`. |
| `eslint.config.js` | Flat config; ignores `dist/`; `react-hooks` recommended rules; `no-unused-vars: error` (ignoring names matching `^[A-Z_]`). |
| `index.html` | The SPA shell: Google Fonts **Inter (300–800)**, `<div id="root">`, module script `/src/main.jsx`. |
| `.env` | Two variables: `VITE_API_URL` (backend base URL) and `VITE_USE_MOCK`. **Values deliberately not shown in this document.** Only `VITE_API_URL` has a runtime effect (axios `baseURL`). `.gitignore` ignores `.env.local` but **not** `.env`, so the base `.env` is committed to git. |
| `.gitignore` | Ignores `node_modules`, `dist`, logs, `*.local`, `.env.local`, `.env.*.local`. |
| `.blocked-spa-paths-backup/` | Four **empty** files (`product`, `Shoes`, `Shop`, `Women`). Interpretation (based on the files themselves and typical SPA deployment): stray files at the web root would block the server's single-page-app fallback (`try_files ... /index.html`), so users visiting `/Shoes` etc. got a 404 instead of the React app. They were moved out of the deploy root into this backup folder. The exact server configuration **cannot be confirmed** from this frontend repository. |

---

## 3. Folder Structure

```
KhShop/
├── index.html                  # SPA shell: fonts, #root, loads /src/main.jsx
├── package.json                # deps + scripts
├── package-lock.json           # exact dependency versions (npm)
├── vite.config.js              # Vite: react plugin + "@" → src alias
├── tailwind.config.js          # custom colors, fonts, animations
├── postcss.config.js           # tailwind + autoprefixer
├── eslint.config.js            # lint rules
├── .env                        # VITE_API_URL, VITE_USE_MOCK (values not shown here)
├── README.md                   # project intro (partly outdated: mock switch)
├── PROJECT_LEARNING_GUIDE.md   # ← this document
│
├── public/                     # static files copied as-is to the site root
│   ├── favicon.ico / favicon.svg / logo.svg
│   └── images/                 # ⚠ EMPTY — see "images gap" note below
│
├── dist/                       # build output (git-ignored): hashed JS/CSS chunks
├── .blocked-spa-paths-backup/  # 4 empty files that blocked SPA URL fallback
│
└── src/                        # all application source code
    ├── main.jsx                # ENTRY POINT: ReactDOM.createRoot().render(<App/>)
    ├── App.jsx                 # ROOT COMPONENT: providers + router switch + 401 handler
    ├── index.css               # Tailwind layers, base styles, reusable component classes
    │
    ├── routes/                 # route tables (URL → page component)
    │   ├── CustomerRoutes.jsx  # storefront routes + ProtectedRoute guards
    │   └── AdminRoutes.jsx     # admin routes + AdminRoute/AdminOnlyRoute guards
    │
    ├── layouts/                # page shells rendered around routes
    │   ├── CustomerLayout.jsx  # announcement bar + header + <Outlet/> + footer + MiniCart
    │   └── AdminLayout.jsx     # sidebar + header + <Outlet/> + logout confirm
    │
    ├── store/                  # React Context providers = GLOBAL STATE
    │   ├── AuthContext.jsx         # customer session (login/logout/user/token)
    │   ├── AdminAuthContext.jsx    # admin session (derives from AuthContext)
    │   ├── CartContext.jsx         # cart (guest in localStorage / auth on server)
    │   ├── WishlistContext.jsx     # wishlist (same dual mode)
    │   └── MenuContext.jsx         # pass-through of navigation menu data
    │
    ├── services/               # API layer: one file per backend resource
    │   ├── api.js              # shared axios client (created by createApiClient)
    │   ├── config.js           # USE_MOCK flag — defined but NEVER imported (dead)
    │   ├── authService.js cartService.js productService.js orderService.js
    │   ├── paymentService.js reviewService.js wishlistService.js addressService.js
    │   ├── homeService.js menuService.js notificationService.js userService.js
    │   ├── categoryService.js     # static data only — not imported anywhere (dead)
    │   └── admin/              # admin-specific services (each has its own axios client)
    │       ├── adminApi.js         # unused (never imported)
    │       ├── dashboardService.js productService.js orderService.js customerService.js
    │       ├── inventoryService.js categoryService.js supplierService.js bannerService.js
    │       ├── reportService.js (incl. PDF export) settingsService.js adminUserService.js
    │       └── adminAccountService.js
    │
    ├── hooks/                  # custom React hooks (reusable state logic)
    │   ├── useProducts.js          # product lists + single product + filter options
    │   ├── useShopFilters.js       # draft vs applied filters + request params
    │   ├── useCheckout.js          # entire checkout/payment logic (286 lines)
    │   ├── useReviews.js           # product reviews CRUD + stats
    │   ├── useOrders.js            # ADMIN order list (calls services/admin/orderService)
    │   ├── useCustomers.js useInventory.js useSuppliers.js
    │   ├── useAdminProducts.js     # ADMIN product list (exports a hook named useProducts!)
    │   ├── useAdminUsers.js useAdminAuth.js useSettings.js useStoreSettings.js
    │   ├── useDebounce.js          # delay a fast-changing value (CustomerReport)
    │   └── useToast.js             # toast notification queue (admin + some customer pages)
    │
    ├── components/             # reusable UI
    │   ├── common/             # Button, Modal, ConfirmModal, Loading, EmptyState,
    │   │                       # Pagination, OtpInput, ProtectedRoute, AuthLayout,
    │   │                       # BackButton, DetailBreadcrumb, SectionHeader
    │   ├── customer/           # storefront UI grouped by feature
    │   │   ├── layout/     Header, Navbar, MobileMenu, MegaMenu*, Footer, AnnouncementBar, ScrollToTop
    │   │   ├── home/       HeroSection, NewArrivals, BestSellers, CategorySection*, FeaturedProducts*, PromoBanner*
    │   │   ├── product/    ProductCard, ProductGrid, ProductFilter, ProductSort, ShopLayout,
    │   │   │               ProductGallery, ProductDetails, ColorSelector, ProductReviews,
    │   │   │               RelatedProducts, Rating*, InfoPage
    │   │   ├── cart/       CartList, CartItem, CartSummary, MiniCart
    │   │   ├── checkout/   CheckoutForm*, ShippingForm*, PaymentMethod*, PaymentModal, OrderSummary
    │   │   ├── wishlist/   WishlistGrid, WishlistItem*
    │   │   └── account/    OrdersSkeleton, OrderStatusBadge
    │   └── admin/             # dashboard UI grouped by area
    │       ├── layout/     AdminHeader, AdminSidebar, MobileSidebar, Breadcrumbs, NotificationBell, navConfig.js, staffNavConfig.js
    │       ├── dashboard/  StatCard, SalesChart, RecentOrders, TopProducts, LowStockProducts
    │       ├── products/   ProductForm, ProductFilters, ProductActions, ProductImageUpload, ProductVariantForm
    │       ├── common/     DataTable, ConfirmModal, StatusBadge, Toast, SearchInput, Skeleton, Card, AdminButton, AdminActionButtons, ExportPdfButton, ImageUpload
    │       └── route/      AdminRoute, AdminOnlyRoute
    │
    ├── pages/                  # one folder per URL area — components routes point at
    │   ├── customer/
    │   │   ├── Home.jsx
    │   │   ├── auth/       Login, Register, ForgotPassword, VerifyEmail, VerifyResetOtp, ResetPassword
    │   │   ├── shop/       Shop, AllProducts, MenuCategory, Category, Search, Sale* (no route)
    │   │   ├── product/    ProductDetail
    │   │   ├── cart/       Cart
    │   │   ├── wishlist/   Wishlist
    │   │   ├── checkout/   Checkout, OrderSuccess
    │   │   ├── account/    Account, AccountLayout, Profile, ChangePassword, Orders, OrderDetail, Addresses
    │   │   ├── info/       About, Contact, Faq*, Returns, Shipping*, SizeGuide, Careers
    │   │   └── error/      NotFound, ServerError
    │   └── admin/
    │       ├── Dashboard.jsx, login/Login.jsx, notifications/Notifications.jsx, account/AdminAccount.jsx
    │       ├── products/   Products, AddProduct, EditProduct, ProductDetail
    │       ├── categories/ Categories, CreateCategory, EditCategory
    │       ├── orders/     Orders, OrderDetails
    │       ├── customers/  Customers, CustomerDetails
    │       ├── inventory/  Inventory, LowStock
    │       ├── suppliers/  Suppliers, CreateSupplier, EditSupplier, SupplierDetail
    │       ├── store/      Banners, CreateBanner, EditBanner
    │       ├── reports/    Reports* (dead), SalesReport, ProductReport, CustomerReport, ProfitLossReport
    │       └── settings/   Settings, AdminUsers, CreateAdminUser, EditAdminUser, AdminUserDetail
    │
    ├── data/                   # static/mock data (mostly leftovers — see Appendix B)
    │   ├── navigation.js      # ✅ used by Footer.jsx for footer links
    │   ├── categories.js      # ⚠ only used by static categoryService + dead CategorySection
    │   ├── products.js        # ⚠ only reachable through the (unused) static categoryService
    │   ├── orders.js, addresses.js, mockData.js, adminMock.js   # ❌ never imported
    │
    └── utils/                  # small pure helpers (no React)
        ├── storage.js          # localStorage wrapper with "khshop_" prefix
        ├── createApiClient.js  # axios factory: token header + 401 handling
        ├── startupGate.js      # startup ordering gate: content → cart → wishlist
        ├── validation.js       # form validators (login, register, OTP, password…)
        ├── orderUtils.js       # calculateOrderTotals — single totals calculation point
        ├── shipping.js         # calculateShipping from backend settings
        ├── mapApiProduct.js    # maps API product → home-card shape
        ├── formatPrice.js      # USD currency formatting (Intl.NumberFormat)
        ├── formatDate.js       # formatDate / formatDateTime / timeAgo
        ├── colorMap.js         # color name → hex dictionary
        └── colorCount.js       # "1 Color" / "3 Colors" badge text
```

`*` = exists but is not imported by any reachable code (dead file — full list in Appendix B).

**How the folders relate to each other:**

```
pages/  ──compose──▶  components/  ──read state from──▶  store/ (Context)
  │                       │                                   │
  │                       ├── use hooks from hooks/ ──────────┤
  │                       └── call utils/ helpers             │
  └── hooks/ ──call──▶ services/ ──HTTP via──▶ utils/createApiClient ──▶ backend API
routes/ ──mount──▶ layouts/ (which render <Outlet/> = pages/)
main.jsx ──mount──▶ App.jsx ──mount──▶ routes/
```

### Role of each important folder (why it exists)

| Folder | Responsibility | When it is used | Which features depend on it |
|---|---|---|---|
| `src/` root files | Bootstrapping (`main.jsx`), global composition (`App.jsx`), global CSS (`index.css`) | Once, at app start | Everything |
| `routes/` | Declares which URL shows which page, which are guarded, which are lazy-loaded | On every navigation | Everything (navigation) |
| `layouts/` | Persistent chrome around pages; `CustomerLayout` also fetches the menu and fires the startup gate | While inside a layout route | Header/footer/sidebar, MiniCart, logout |
| `store/` | Global state shared by many components | Provider mounts at start; read anywhere below | Auth, cart, wishlist, menu, admin |
| `services/` | The only place that knows endpoint URLs | Whenever data is needed | All data features |
| `hooks/` | Reusable stateful logic so pages stay small | During page rendering | Listing, checkout, admin CRUD |
| `components/` | Reusable UI pieces | During rendering | All visuals |
| `pages/` | One screen per route | When a route matches | A single feature screen each |
| `utils/` | Pure helper functions | Anywhere | Money/date formatting, storage, validation, totals |
| `data/` | Static content (mostly legacy) | Rarely (footer links today) | Footer; dead files elsewhere |

> **⚠ "Images gap" (verified):** `public/images/` is an **empty folder**, yet many files reference `/images/...` (e.g. `'/images/placeholder.svg'` in `CartContext.jsx:16`, product SVG paths in `src/data/products.js`). Those URLs will 404 unless the backend supplies images. Whether a deployment step adds images separately **cannot be determined from this repository**.

---

## 4. Application Architecture

### 4.1 High-level architecture diagram

```mermaid
flowchart TD
    B[Browser opens URL] --> H[index.html]
    H --> M[src/main.jsx - ReactDOM.createRoot]
    M --> A[src/App.jsx - root component]
    A --> P1[BrowserRouter]
    P1 --> P2[AuthProvider]
    P2 --> P3[AdminAuthProvider]
    P3 --> P4[WishlistProvider]
    P4 --> P5[CartProvider]
    P5 --> SW{RouterSwitch - is path /admin ?}
    SW -->|yes| AR[AdminRoutes]
    SW -->|no| CR[CustomerRoutes]
    AR --> AG{AdminRoute / AdminOnlyRoute guard}
    AG --> AL[AdminLayout sidebar + header]
    AL --> AP[Admin Page component]
    CR --> CL{auth page outside layout?}
    CL -->|yes| APG[Login / Register / OTP pages]
    CL -->|no| CU[CustomerLayout header + footer]
    CU --> CP[Customer Page component]
    AP --> H1[Hooks: useProducts / useOrders / useCheckout]
    CP --> H2[Hooks: useShopFilters / useProducts / useCheckout]
    AP --> S1[services/admin/*.js]
    CP --> S2[services/*.js]
    H1 --> S1
    H2 --> S2
    H1 --> S2
    S1 --> CA[utils/createApiClient - axios instance]
    S2 --> CA
    CA -->|Bearer token from localStorage| BE[Laravel backend API at VITE_API_URL]
    BE -->|JSON response| CA
    CA -->|state update| CP
    CA -->|state update| AP
```

### 4.2 Explanations of the layers

| Layer | Files | Responsibility |
|---|---|---|
| **Entry** | `index.html`, `src/main.jsx` | Loads the page and mounts React on `<div id="root">`. |
| **Root** | `src/App.jsx` | Nests all providers, chooses customer vs admin routes, handles global 401 events. |
| **Routing** | `src/routes/*.jsx` | Maps URLs to page components; applies guards; lazy-loads pages. |
| **Layouts** | `src/layouts/*.jsx` | Chrome around pages (header/footer/sidebar); the customer layout also fetches the navigation menu. |
| **Pages** | `src/pages/**` | One component per screen; wires hooks + components together. |
| **Components** | `src/components/**` | Reusable UI pieces, grouped by feature area. |
| **Hooks** | `src/hooks/*.js` | Reusable stateful logic (fetching, filters, checkout…). |
| **Global state** | `src/store/*.jsx` | Context providers: auth, admin auth, cart, wishlist, menu. |
| **Services** | `src/services/**` | One object per backend resource; contains the literal endpoint strings. |
| **HTTP client** | `src/utils/createApiClient.js`, `src/services/api.js` | axios instance, token header, 401 handling. |
| **Utils** | `src/utils/*.js` | Pure helpers (money, dates, storage, validation, totals math). |
| **Static data** | `src/data/*.js` | Mostly legacy mock data (see Appendix B). |

### 4.3 Composition of the root component (`src/App.jsx`, verified)

```jsx
<BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
  <AuthProvider>
    <AdminAuthProvider>
      <WishlistProvider>
        <CartProvider>
          <Auth401Handler />
          <RouterSwitch />
        </CartProvider>
      </WishlistProvider>
    </AdminAuthProvider>
  </AuthProvider>
</BrowserRouter>
```

**Why this order:** `CartProvider` calls `useAuth()` (to know guest vs logged-in mode), so it must be *inside* `AuthProvider`. `AdminAuthProvider` also reads `AuthContext`. `WishlistProvider` likewise. The `future` flags on `BrowserRouter` opt into React Router v7 behaviors ahead of a version upgrade.

---

## 5. Application Startup Flow

### 5.1 Cold start (first visit, or refresh)

```mermaid
sequenceDiagram
    participant Browser
    participant Main as src/main.jsx
    participant App as App.jsx
    participant Auth as AuthContext
    participant Router as CustomerRoutes
    participant CL as CustomerLayout
    participant Cart as CartContext
    participant Page as Home.jsx

    Browser->>Main: load index.html then /src/main.jsx
    Main->>App: ReactDOM.createRoot().render(App)
    App->>Auth: AuthProvider mounts - useEffect initializeAuth()
    Auth->>Browser: read localStorage khshop_token / khshop_user
    alt no token
        Auth->>Auth: setUser(null), isInitialized = true
    else token + stored user with role
        Auth->>Auth: setUser(storedUser) instantly - no request
    else token but no usable stored user
        Auth->>Auth: GET /v1/profile then store user or clear token
    end
    App->>Router: RouterSwitch reads location.pathname
    Router->>CL: match "/" then CustomerLayout mounts
    CL->>CL: GET /v1/category/menu via menuService.getMenu
    CL->>CL: menuLoading = false then signalContentReady()
    CL->>Page: render Outlet then Home mounts
    Page->>Page: waits for menu then GET /v1/home
    Note over Cart: deferred via onContentReady then requestIdleCallback
    Cart->>Cart: if logged in merge guest cart then GET /v1/cart
    Cart->>Cart: signalCartSettled()
    Note over Cart: WishlistContext waits for content AND cart then GET /v1/wishlist
    Page->>Page: setBanners / setNewArrivals / setSpecialProducts then render
```

**Numbered narrative:**

1. **Browser** loads `index.html` (fonts + empty `<div id="root">`), then executes `/src/main.jsx`.
2. **`src/main.jsx`** calls `ReactDOM.createRoot(document.getElementById('root')).render(<App />)`. React `StrictMode` is **commented out** (`src/main.jsx:7-9`), so effects run once in development.
3. **`src/App.jsx`** renders `BrowserRouter` → `AuthProvider` → `AdminAuthProvider` → `WishlistProvider` → `CartProvider` → `Auth401Handler` + `RouterSwitch`.
4. **`AuthProvider` effect** (`src/store/AuthContext.jsx:29-74`) reads `khshop_token` / `khshop_user`:
   - no token → user = null;
   - token + stored user that has a `role` → user set **immediately, no network call** (fast refresh);
   - otherwise → `GET /v1/profile` to rebuild the session; failure clears the token.
   Then `isInitialized = true` — guards like `ProtectedRoute` wait for this.
5. **`RouterSwitch`** checks `location.pathname`: starts with `/admin` → `AdminRoutes`, otherwise `AppRoutes` (the customer file's internal name).
6. **React Router** matches the URL. For layout routes, **`CustomerLayout`** mounts and fetches `GET /v1/category/menu` (`src/layouts/CustomerLayout.jsx:44-57`). While loading it shows a full-screen `<Loading/>` (announcement bar visible) — page content is blocked until the menu settles.
7. When the menu settles, `signalContentReady()` fires (`CustomerLayout.jsx:60-64`), releasing the **startup gate** (`src/utils/startupGate.js`).
8. The matched **page** renders (e.g. `Home.jsx`), which waits for `menuLoading`/`menuError` and calls `GET /v1/home` (`src/pages/customer/Home.jsx:19-49`).
9. **Cart (if logged in):** deferred effect (`CartContext.jsx:229-264`) waits for `onContentReady`, runs inside `requestIdleCallback` (2 s fallback), then `syncAfterAuth()` → possible `POST /v1/cart/merge` → `GET /v1/cart` → `signalCartSettled()`.
10. **Wishlist (if logged in):** waits for **both** `onContentReady` and `onCartSettled`, then merges (`POST /v1/wishlist/merge`) and loads (`GET /v1/wishlist`).
11. **Responses → state → UI:** each `setState` triggers a React re-render and the user sees real content.

**Startup priority on an authenticated refresh** (documented in `src/utils/startupGate.js:1-5`): **main content (menu) → Cart → Wishlist**, each stage having a 2500 ms fallback timeout so a hung request cannot block startup. Guest users never wait (localStorage only).

### 5.2 Page refresh

- The SPA reloads from scratch (steps 1–11). In-memory React state is lost.
- What survives: `localStorage` (`khshop_token`, `khshop_user`, `khshop_cart`, `khshop_wishlist`, `khshop_cart_merged`) and `sessionStorage` (`kh_checkout_order`).
- The session is rebuilt from storage (step 4), so the user stays logged in.

### 5.3 Navigation between routes

- No full page reload: React Router swaps only the `<Outlet/>` content; layouts stay mounted (so the menu is not refetched — its effect has no route dependency).
- `ScrollToTop` (inside `CustomerLayout`) returns the page to the top on path change.

### 5.4 Invalid routes

- Storefront: `path="*"` → `NotFound` page (`src/routes/CustomerRoutes.jsx:97`).
- **Nuance (verified):** `/:productSlug` is a dynamic route for a *single* URL segment. React Router v6 ranks static segments (`/cart`) above dynamic ones (`/:productSlug`), so real pages like `/cart` still work — but a typo like `/shopping` matches `/:productSlug`, renders `ProductDetail`, which gets a 404 from `GET /v1/product/shopping` and renders `<NotFound/>` (`ProductDetail.jsx:54`). Same visible result, different path.
- **Admin:** there is **no** catch-all route — an unknown `/admin/xyz` matches nothing and renders an empty `<Routes>` (no admin 404 page; a real gap).

### 5.5 Login / logout (summary — details in §10)

- **Login:** API returns token + user → stored in localStorage → `setUser` → guards re-evaluate → cart/wishlist merge runs → redirect to `state.from`.
- **Logout:** `CustomerLayout` navigates to `/` **first** (while still authenticated so `ProtectedRoute` cannot race it), then `await logout()` clears storage + state, then navigates to `/` again (`CustomerLayout.jsx:78-91`).

### 5.6 When an API request fails

| Failure | What happens (verified in code) |
|---|---|
| **HTTP 401 (expired/invalid token)** | Response interceptor (`createApiClient.js:22-36`) deletes the token, then dispatches `window.dispatchEvent(new CustomEvent('auth:401'))` — **except** when the failing URL is `/v1/auth/login` or `/v1/auth/logout`. `Auth401Handler` (`App.jsx:16-31`) navigates to `/login` (or `/admin/login`) with `state.from` = attempted path. `AuthContext` (76-84) and `AdminAuthContext` (37-43) also clear their state. |
| **HTTP 429 (rate-limited login)** | `AuthContext.login` reads `Retry-After` header or `retry_after` body field, formats "Try again in 2 minutes", sets `rateLimitedUntil` so the submit button is disabled until the window elapses (`AuthContext.jsx:124-135`). |
| **HTTP 422 (validation)** | Admin CRUD pages map `err.response.data.errors` to per-field error objects; other messages become a general banner (pattern in `AddProduct.jsx`, `AdminAccount.jsx`). |
| **Network / timeout (15 s)** | Each hook/page shows its own error state (`error` string, sometimes Retry — e.g. menu retry in `CustomerLayout.jsx:104-118`). |
| **Silent failures (by design)** | Cart removal failure keeps the item visible (`CartContext.jsx:351-353`); dashboard/chart failures render empty data (`Dashboard.jsx` has no error branch). |

---

## 6. Routing and Layout System

### 6.1 The two route files

**`src/routes/CustomerRoutes.jsx`** — every page is `lazy()` imported and wrapped in `<Suspense fallback={<Loading full />}>` (code splitting: each page becomes a separate chunk in `dist/`).

| URL | Component | Guard / notes |
|---|---|---|
| `/login`, `/register`, `/forgot-password`, `/verify-email`, `/verify-reset-otp`, `/reset-password` | auth pages | **Outside** the layout → no navbar/footer |
| `/` | `Home` | inside `CustomerLayout` |
| `/shop` | `Shop` | |
| `/products` | `AllProducts` | also shows global search results via `?search=` |
| `/products/:menuSlug` | `MenuCategory` | e.g. `/products/women` |
| `/products/:menuSlug/:categorySlug` | `Category` | e.g. `/products/women/shirts` |
| `/category/:categorySlug` | `Category` | legacy compatibility |
| `/search` | `Search` | legacy → same global search |
| `/:productSlug` | `ProductDetail` | dynamic single-segment catch-all |
| `/cart`, `/wishlist` | `Cart`, `Wishlist` | public |
| `/checkout` | `Checkout` | **`ProtectedRoute`** |
| `/order-success/:id` | `OrderSuccess` | public |
| `/account`, `/account/profile`, `/account/change-password`, `/account/orders`, `/account/orders/:id`, `/account/addresses` | account pages | all **`ProtectedRoute`** |
| `/500`, `/about`, `/returns`, `/careers`, `/contact`, `/size-guide` | info/error | |
| `*` | `NotFound` | 404 catch-all |

**`src/routes/AdminRoutes.jsx`** — same lazy + `<Load>` (Suspense) pattern.

| URL | Component | Access |
|---|---|---|
| `/admin/login` | `Login` | public |
| `/admin` | `<AdminRoute><AdminLayout/></AdminRoute>` | staff/admin; index redirects to `/admin/dashboard` |
| `/admin/dashboard`, `notifications`, `products` (+`create`, `:id`, `:id/edit`), `categories` (+`create`, `:id/edit`), `orders` (+`:id`), `customers` (+`:id`), `inventory`, `inventory/low-stock`, `store/banners` (+`create`, `:id/edit`), `suppliers` (+`create`, `:id`, `:id/edit`), `account` | pages | **staff allowed** (`AdminRoute`) |
| `/admin/reports`, `reports/sales`, `reports/products`, `reports/customers`, `reports/profit-loss` | report pages | **`AdminOnlyRoute`** — staff blocked |
| `/admin/settings`, `settings/admin-users` (+`create`, `:id`, `:id/edit`) | settings pages | **`AdminOnlyRoute`** — staff blocked |

Also: `/admin/store` redirects to `/admin/store/banners`; `/admin/reports` redirects to `/admin/reports/sales`.

### 6.2 Layout selection

- **Auth pages** are *siblings* of the layout route → rendered without header/footer.
- **Other customer pages** are children of `<Route element={<AppLayout />}>` (imported as `CustomerLayout`) → rendered into its `<Outlet />`.
- **Admin pages** are children of the guarded `/admin` route → rendered into `AdminLayout`'s `<Outlet />`.

`CustomerLayout` has **three render branches** (`CustomerLayout.jsx:94-144`):

1. `menuLoading` → announcement bar + full-screen `Loading`;
2. `menuError` → announcement bar + error message + **Retry** button;
3. success → announcement bar + `Header` + `<Outlet/>` + `Footer` + `MiniCart` + logout `ConfirmModal`.

### 6.3 Route guards

```jsx
// src/components/common/ProtectedRoute.jsx (complete file, 22 lines)
export default function ProtectedRoute({ children }) {
  const { user, isInitialized } = useAuth();
  const location = useLocation();
  if (!isInitialized) return <Loading />;              // wait for auth bootstrap
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
```

| Guard | File | Condition | Redirect |
|---|---|---|---|
| `ProtectedRoute` | `components/common/ProtectedRoute.jsx` | `user` exists after `isInitialized` | `/login` (remembers `state.from`) |
| `AdminRoute` | `components/admin/route/AdminRoute.jsx` | `isStaffOrAdmin` (role `staff`/`admin`/`superAdmin`) | `/admin/login` |
| `AdminOnlyRoute` | `components/admin/route/AdminOnlyRoute.jsx` | `isAdmin` (role `admin`/`superAdmin`) | `/admin/dashboard` |

All three wait for `isInitialized` before deciding, so a cold refresh does not falsely bounce the user to login.

---

## 7. Component Architecture

### 7.1 Three kinds of components

1. **Pages** (`src/pages/**`) — one per route. They own *screen-level* logic: which hook to call, which sections to show, loading/error branches.
2. **Presentational components** (`src/components/**`) — mostly pure: receive `props`, render markup. Examples: `StatCard` (`label`, `value`, `icon`, `theme`), `StatusBadge` (status string → colors), `DataTable` (client-side search/sort/pagination).
3. **Provider components** (`src/store/*.jsx`) — render nothing visible; hold state and expose it through context.

### 7.2 Composition examples (actual component trees)

**Product detail page:**

```
ProductDetail (pages/customer/product/ProductDetail.jsx)
├── DetailBreadcrumb            ← context from location.state.breadcrumbContext
├── ProductGallery              ← images of the selected color
├── ProductDetails              ← name/price/color/size/qty/add-to-cart/wishlist
│   └── ColorSelector
├── ProductReviews              ← review stats + CRUD (via useReviews)
└── RelatedProducts             ← currently always empty (see Appendix B)
```

**Customer layout:**

```
CustomerLayout
├── ScrollToTop
├── AnnouncementBar
├── Header (props: navigation, onLogout)
│   └── Navbar / MobileMenu   (MegaMenu exists but is not imported)
├── <Outlet/>  ← the matched page
├── Footer     (static links from src/data/navigation.js)
├── MiniCart   (drawer; open state from CartContext)
└── ConfirmModal (logout confirmation)
```

**Admin dashboard:**

```
AdminLayout (route element, guarded)
├── AdminSidebar (navConfig.js | staffNavConfig.js by role)
├── MobileSidebar
├── AdminHeader (Breadcrumbs*, NotificationBell, profile dropdown)
└── <Outlet/> → Dashboard
        ├── 4 × StatCard
        ├── SalesChart   ← fetches its own data (GET /v1/admin/sale-report/chart/{period})
        ├── TopProducts  (prop: top_products)
        ├── RecentOrders (prop: recent_orders)
        └── LowStockProducts (prop: low_stock)
```

### 7.3 Data flow between components

| Mechanism | Example in this project |
|---|---|
| **Props (parent → child)** | `Home` passes `products` to `NewArrivals`; `Dashboard` passes `orders` to `RecentOrders`; `Category` passes ~15 props to `ShopLayout`. |
| **Context (any → any)** | `useCart()` in `ProductDetails`, `MiniCart`, `Checkout`; `useAuth()` in guards/headers; `useMenus()` in `Home`. |
| **Callbacks (child → parent)** | `onColorChange` from `ProductDetail` → `ColorSelector`; `onApplyFilters` from `ShopLayout` → `ProductFilter`; `onPageChange` → `setPage`. |
| **Route state (page → page)** | `Navigate to="/login" state={{from}}`; `navigate('/admin/orders', {state:{toast:'Order status updated'}})` — the destination reads `location.state.toast`, shows a toast, then clears it via `window.history.replaceState`. |

### 7.4 Loading / error / empty states

- **Loading:** `<Loading full />` or skeletons (`Skeleton`, `SkeletonCard`, `SkeletonTable` in admin).
- **Error:** inline message + sometimes Retry (menu error in `CustomerLayout`, `DataTable onRetry`).
- **Empty:** `EmptyState` with `emptyTitle`/`emptyMessage`/`emptyAction` (used by `DataTable`).

---

## 8. State Management

**Tool used: React Context API only.** There is **no Redux, no Zustand, no React Query** in `package.json`.

### 8.1 Global state (Context providers, nested in `App.jsx`)

```
AuthProvider  →  AdminAuthProvider  →  WishlistProvider  →  CartProvider
```

| Context | File | State it owns | Persisted where |
|---|---|---|---|
| **Auth** | `store/AuthContext.jsx` | `user`, `isInitialized`, `loading`, `error`, `rateLimitedUntil` | `localStorage: khshop_token`, `khshop_user` |
| **AdminAuth** | `store/AdminAuthContext.jsx` | `admin`, `loggingOut`, `error`, `rateLimitedUntil` (delegates token/user to Auth) | same keys |
| **Cart** | `store/CartContext.jsx` | `guestCart`, `authCart`, `isOpen` (drawer), `loading`, `cartLoaded`, `cartError`, `addingToCart`, `removingCartKeys` | `khshop_cart`, `khshop_cart_merged` |
| **Wishlist** | `store/WishlistContext.jsx` | `guestWishlist`, `authWishlist`, `loading`, `togglingWishlistId`, `removingWishlistIds` | `khshop_wishlist` |
| **Menu** | `store/MenuContext.jsx` | *none* — passive provider; value `{navigation, rawMenus, menuLoading, menuError}` owned by `CustomerLayout` | not persisted (module cache in `menuService.js`) |

Derived booleans from auth state: `isAuthenticated`, `isAdmin` (`admin`/`superAdmin`), `isStaff`, `isStaffOrAdmin`.

### 8.2 Local component state

`useState` everywhere at page level: `loading`/`error`/`data` (e.g. `Dashboard.jsx:14-15`), or form objects `values` + `errors` + `submitting` (e.g. `Login.jsx:16-18`).

### 8.3 Custom hooks (reusable state logic)

| Hook | What it centralizes |
|---|---|
| `useProducts(source, params)` | product list/single fetch; `settledKey` guard so old results never flash under new filters (`useProducts.js:69-75`) |
| `useShopFilters({menuSlug, categorySlug, search})` | draft vs applied filters, page-reset rules, `buildRequestParams()` |
| `useCheckout()` | whole checkout: form values, validation, address prefill, order creation, Bakong payment, duplicate-order guard |
| `useReviews(productId)` | review CRUD + stats recomputation |
| `useOrders`, `useCustomers`, `useInventory`, `useSuppliers`, `useAdminUsers`, `useAdminProducts` | identical admin list pattern: `AbortController` + `load(page, perPage, filters)` + `pagination` + `goToPage/changePerPage/applyFilters` |
| `useStoreSettings()` | module-level cache: one `GET /v1/settings` per page session, shared by Cart and Checkout |
| `useToast()` | in-memory toast queue (max 3, auto-dismiss 3 s) |
| `useDebounce(value, delay=350)` | delays fast-changing values (search box in `CustomerReport`) |

### 8.4 Browser storage

- **`localStorage`** via `src/utils/storage.js` — keys prefixed `khshop_`, JSON-serialized, failures swallowed. Keys in use: `khshop_token`, `khshop_user`, `khshop_cart`, `khshop_wishlist`, `khshop_cart_merged`, plus `khshop_khshop_reset_email` / `khshop_khshop_reset_otp` (⚠ double-prefix quirk: the reset flow calls `storage.set('khshop_reset_email', …)` and the helper adds `khshop_` again — harmless but confusing).
- **`sessionStorage`** (unprefixed) for `kh_checkout_order` in `useCheckout.js:10` — prevents creating the same unpaid order twice after a refresh.

### 8.5 Effects (`useEffect`) patterns used

| Pattern | Where |
|---|---|
| Fetch-on-mount with `active`/`mounted` cleanup flag | `Home.jsx:19-49`, `Dashboard.jsx:18-30`, `useProducts.js:14-67` |
| Bootstrap on mount (read storage → maybe API) | `AuthContext.jsx:29-74` |
| React to a value change (auth transition) | `CartContext.jsx:200-225` |
| Window event listeners | `auth:401` in `AuthContext.jsx:76-84`, `App.jsx:19-29` |
| Timers | rate-limit countdown (`AuthContext.jsx:86-95`), toast auto-dismiss, "Added to Bag" 1.4 s reset (`ProductDetails.jsx:43`) |

---

## 9. API Communication

### 9.1 The HTTP client factory — `src/utils/createApiClient.js`

Every API call goes through axios instances created by this factory. It does three things:

1. **Base URL & defaults** — `import.meta.env.VITE_API_URL` (fallback `http://127.0.0.1:8000/api`), 15-second timeout, JSON headers.
2. **Request interceptor** — attaches `Authorization: Bearer <token>` from `localStorage` on *every* request (re-read each time, never cached in memory).
3. **Response interceptor** — global 401 handling (see §5.6).

### 9.2 How many clients exist

`src/services/api.js` creates the shared client used by all customer services. Each admin service *also* creates its own instance (module singletons — 1 instance per module, not per request). `src/services/admin/adminApi.js` exists but is **never imported**. Total: ~15 instances, all identical in behavior — a simplification opportunity, not a bug.

### 9.3 The service layer convention

Every backend resource has a service file exporting an object of async methods:

```js
// src/services/cartService.js (complete file)
import api from './api';

export const cartService = {
  async getCart()                { const { data } = await api.get('/v1/cart'); return data; },
  async addItem(item)            { const { data } = await api.post('/v1/cart', item); return data; },
  async updateItem(id, quantity) { const { data } = await api.patch(`/v1/cart/${id}`, { qty: quantity }); return data; },
  async removeItem(id)           { const { data } = await api.delete(`/v1/cart/${id}`); return data; },
  async clear()                  { const { data } = await api.delete('/v1/cart'); return data; },
  async merge(items)             { const { data } = await api.post('/v1/cart/merge', { items }); return data; },
};
export default cartService;
```

Conventions observed across all services:

- Endpoint paths are **literal strings** (`/v1/...`) — no central route-constants file.
- Methods return the axios `data` payload (raw JSON body), so callers write `res?.data?.cart_items`.
- Updates for products/categories/banners use **POST + `_method=PATCH`** (Laravel "method spoofing") because those requests send `multipart/form-data`.
- List endpoints normalize Laravel paginators through a local `extractPagination(response, key)` helper into `{items, pagination:{currentPage,lastPage,perPage,total}}`.

### 9.4 Mock mode status (verified)

`src/services/config.js` = `export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';` → **imported by zero files**; it does not appear in the built `dist/` bundle. The app always talks to the API (README's mock section is outdated).

### 9.5 Where responses are handled

| Layer | Responsibility |
|---|---|
| Service | unwrap `const { data } = await api...`, return payload |
| Hook (optional) | normalize + pagination + abort + loading/error flags (`useOrders`, `useProducts`…) |
| Context (shared data) | map backend shape → UI shape (`mapBackendCartItem` in `CartContext.jsx:10-29`) |
| Page/component | `setState` → React re-render |

### 9.6 Mapping data shapes

- `src/utils/mapApiProduct.js` → used by **Home** cards (discount logic: `price` becomes sale price when `sale_price < price`, original goes to `oldPrice`).
- `src/services/productService.js` → `mapApiProductList` used by **shop/search** (aggregates colors/sizes across variants, sums stock; always sets `isNew:false`, `brand/categorySlug/gender:null` — not provided by this endpoint).
- Detail mapper in `productService.getProduct` builds `colors[].images[]` and `sizes[] {id, variant_id, name, stock}`.
- `mapNotification()` in `notificationService.js` normalizes admin notifications.

Full endpoint inventory: **Appendix A** (~115 endpoints).

---

## 10. Authentication Flow

### 10.1 Model

- **Token-based (Bearer):** the backend returns a token; the frontend stores it in `localStorage` and sends `Authorization: Bearer ...` on every request.
- **Two login screens, one endpoint:** both call `POST /v1/auth/login`, but each context filters by role:
  - `AuthContext.login` **rejects** `admin`/`superAdmin`/`staff` with "Invalid email or password." (`AuthContext.jsx:111-115`) — staff must use `/admin/login`.
  - `AdminAuthContext.login` **accepts only** `admin`/`superAdmin`/`staff` (`AdminAuthContext.jsx:70-74`).
- Both write the **same localStorage keys** (`khshop_token`, `khshop_user`), so there is one shared session; `AdminAuthContext` re-derives `admin` from `AuthContext`'s user (`AdminAuthContext.jsx:31-35`).
- **Roles:** `staff` (least privilege), `admin`, `superAdmin`. On the frontend `admin` and `superAdmin` are treated identically (`isAdmin`); only the display label differs. Whether the backend enforces stricter rules for `superAdmin` is **unknown** (backend not in repo).

### 10.2 Customer login step-by-step

1. User submits `/login` → `handleSubmit` (`Login.jsx:32-47`).
2. `validateLogin(values)` returns field errors; if any → show and stop.
3. `login({email, password})` → `AuthContext.login` → `POST /v1/auth/login`.
4. Success → token + user persisted → `setUser(userData)` → `isAuthenticated` = true.
5. `await Promise.all([syncCart(), syncWishlist()])` — merges guest cart/wishlist into the account.
6. `navigate(redirectTo)` where `redirectTo = location.state?.from || '/account/profile'`.
7. Failure → message from `err.response.data.message`; on 429 → rate-limit countdown blocks resubmission.

### 10.3 Registration & email verification

| Step | Page | Endpoint |
|---|---|---|
| Register | `Register.jsx` → `validateRegister` → `AuthContext.register` | `POST /v1/auth/register` |
| OTP entry | `VerifyEmail.jsx` (`OtpInput`, `validateOtp`) | `POST /v1/auth/email/verify`; resend `POST /v1/auth/email/resend-otp` |
| After verify | navigate to `/login` | — |

### 10.4 Password reset (3 pages)

| Step | Page | Endpoint |
|---|---|---|
| 1. Enter email | `ForgotPassword.jsx` | `POST /v1/auth/password/forgot` → stores email in localStorage → `/verify-reset-otp` |
| 2. Enter OTP | `VerifyResetOtp.jsx` | `POST /v1/auth/password/verify-otp`; resend `.../password/resend-otp` → `/reset-password` |
| 3. New password | `ResetPassword.jsx` (`validateResetPassword`) | `POST /v1/auth/password/reset` with `{email, otp, password, password_confirm}` → `/login` |

The email is carried between pages via the (double-prefixed) localStorage key.

### 10.5 Session expiry (401)

```mermaid
sequenceDiagram
    participant Page as Any page
    participant Axios as axios interceptor
    participant LS as localStorage
    participant W as window event auth:401
    participant App as Auth401Handler
    participant Ctx as AuthContext / AdminAuthContext

    Page->>Axios: GET /v1/... with stale token
    Axios-->>Page: HTTP 401
    Axios->>LS: storage.remove token
    alt URL is NOT login or logout
        Axios->>W: dispatch CustomEvent auth:401
        W->>Ctx: clear user / admin state
        W->>App: navigate to login with state.from = current path
    end
```

### 10.6 Logout

- Customer: `ConfirmModal` in `CustomerLayout` → `handleConfirmLogout` navigates to `/`, awaits `AuthContext.logout()` (best-effort `POST /v1/auth/logout`; local state always cleared in `finally`), navigates to `/` again.
- Admin: same pattern in `AdminLayout` → `navigate('/admin/login')`.
- On logout `CartContext` clears server cart state and runs `clearMergedGuestCart()` (`CartContext.jsx:209-224`) so quantities cannot double on the next login.

---

## 11. Detailed Feature-by-Feature Analysis

> Each feature follows: Purpose · User interaction · Relevant files · Component relationship · Execution flow · Code explanation · Data flow · API communication · State management · Key concepts · Dependencies · Summary.

---

### F1. Navigation menu (header, mobile menu, sale menu)

**1. Purpose.** Build the storefront's top navigation from backend category/menu data and show it on every page.

**2. User interaction.** Open desktop menu, use the mobile drawer, click footer links, use the header search box.

**3. Relevant files.** `src/layouts/CustomerLayout.jsx`, `src/store/MenuContext.jsx`, `src/services/menuService.js`, `src/components/customer/layout/{Header,Navbar,MobileMenu,Footer,AnnouncementBar,ScrollToTop}.jsx`, `src/data/navigation.js` (footer only), `src/pages/customer/shop/{MenuCategory,Category,AllProducts}.jsx`.

**4. Component relationship.** `CustomerLayout` fetches the menu → passes `{navigation, rawMenus, menuLoading, menuError}` into `MenuProvider` → `Header` renders `navigation`; other pages call `useMenus()`.

**5. Execution flow.** Layout mounts → `GET /v1/category/menu` → map to `{name, slug, path:'/products/<slug>', categories:[...]}` → `menuLoading=false` → `signalContentReady()` → header + page render. Error → Retry button re-fetches.

**6. Code explanation.**

```jsx
// src/layouts/CustomerLayout.jsx:44-57
useEffect(() => {
  let active = true;
  menuService.getMenu()
    .then((data) => { if (active) applyMenuSuccess(data); })
    .catch(() => { if (active) applyMenuError(); });
  return () => { active = false; };
}, [applyMenuSuccess, applyMenuError]);
```

- Runs once on mount; `active` prevents setting state after unmount.
- `applyMenuSuccess` stores the menu and turns off `menuLoading` → triggers the gate.

Special logic inside `menuService.getMenu()`: it caches the promise at module level (single-flight, so two mounts cannot double-fetch), injects a synthetic **Sale** menu when the backend has none (`/products/sale`), and strips the Sale menu's children if the backend does provide one.

**7. Data flow.** Backend menus → `menuService` mapping → `MenuContext` → `Header` links; pages use `findMenuBySlug` for titles/breadcrumbs.

**8. API communication.** `GET /v1/category/menu` (public). Failure → error branch + Retry.

**9. State management.** `useState` in `CustomerLayout`; `MenuContext` distributes it; module-level cache in `menuService.js` (not React state).

**10. Important concepts.** Context as a data channel, layout routes with `<Outlet/>`, single-flight promise caching, gating rendering on data.

**11. Dependencies.** Home, all shop pages, breadcrumbs, `startupGate` (cart/wishlist wait for this signal).

**12. Summary.** The menu is fetched once by the layout, published through context, and everything else reads it — it is also the first gate in the startup priority chain.

---

### F2. Home page

**1. Purpose.** Landing page: hero banner, new arrivals, best sellers.

**2. User interaction.** Browse banners/products, click through to product/category pages.

**3. Relevant files.** `src/pages/customer/Home.jsx`, `src/components/customer/home/{HeroSection,NewArrivals,BestSellers}.jsx`, `src/services/homeService.js`, `src/utils/mapApiProduct.js`, `src/store/MenuContext.jsx`.

**4. Component relationship.** `Home` → `HeroSection(banner)`, `NewArrivals(products)`, `BestSellers(products)`. (Dead siblings: `CategorySection`, `FeaturedProducts`, `PromoBanner` — not imported.)

**5. Execution flow.** Mount → wait until menu ready → `GET /v1/home` → map `banners`, first 8 `new_arrivals`, first 8 `special_products` → `setX` → render. Loading → `Loading full`; error → message.

**6. Code explanation.**

```jsx
// src/pages/customer/Home.jsx:19-49 (abridged)
useEffect(() => {
  if (menuLoading || menuError) return undefined;      // explicit dependency on the menu
  let active = true;
  homeService.getHome().then((res) => {
    if (!active) return;
    setBanners(res.banners || []);
    setNewArrivals((res.new_arrivals?.data || []).map(mapApiProduct).slice(0, 8));
    setSpecialProducts((res.special_products?.data || []).map(mapApiProduct).slice(0, 8));
  })/* ...error/finally... */;
}, [menuLoading, menuError]);
```

- `mapApiProduct` converts an API "first variant" record into a card (`price`/`oldPrice`/`images`/`colors`).
- `.slice(0, 8)` limits each section to 8 cards.

**7. Data flow.** `GET /v1/home` → arrays in component state → props to section components.

**8. API communication.** `GET /v1/home` (public). Response keys used: `banners`, `new_arrivals.data`, `special_products.data`.

**9. State management.** Local `useState` only (`banners`, `newArrivals`, `specialProducts`, `loading`, `error`); menu from context.

**10. Important concepts.** Effects depending on other data being ready, API shape mapping, conditional loading states.

**11. Dependencies.** Menu (F1), `formatPrice`/`mapApiProduct`, routes.

**12. Summary.** A simple fetch-and-render page whose only twist is that it deliberately waits for the navigation menu before requesting its own data.

---

### F3. Product listing, filtering, sorting, search, pagination

*Pages: `Shop.jsx`, `AllProducts.jsx`, `MenuCategory.jsx`, `Category.jsx`, `Search.jsx`*

**1. Purpose.** Show product grids for a whole menu, a single category, or a search query, with filters/sort/pagination.

**2. User interaction.** Tick size/color/brand checkboxes, set price range, choose sort order, click **Apply** (filters apply explicitly; sort applies immediately), change page, type in search (debounced).

**3. Relevant files.** `src/pages/customer/shop/*.jsx`, `src/components/customer/product/{ShopLayout,ProductGrid,ProductCard,ProductFilter,ProductSort}.jsx`, `src/components/customer/shop/CategoryBanner.jsx`, `src/hooks/{useShopFilters,useProducts,useDebounce}.js`, `src/services/productService.js`, `src/store/MenuContext.jsx`, `src/services/menuService.js`.

**4. Component relationship (Category page example).**

```
Category (page)
├── resolves menu/category from URL + MenuContext (findMenuBySlug)
├── useShopFilters({menuSlug, categorySlug, search})  → filter/sort/page state
├── useProducts('list', buildRequestParams())         → products + pagination
├── useProductFilters(filterParams)                   → sidebar options
└── ShopLayout (props: products, filters, callbacks…)
    ├── CategoryBanner
    ├── ProductFilter   (draft filters; Apply button)
    ├── ProductSort
    ├── ProductGrid → ProductCard[]
    └── Pagination
```

**5. Execution flow.** URL params → build request params → `POST /v1/product/list` (+ `POST /v1/product/filter` for sidebar options) → map results → render grid; changing filters resets to page 1 and re-fetches.

**6. Code explanation.**

```js
// src/hooks/useShopFilters.js:69-85 — draft vs applied filters
const buildRequestParams = useCallback(() => {
  const params = {};
  if (menuSlug) params.menuSlug = menuSlug;
  if (categorySlug) params.selectedCategories = [categorySlug];
  if (search) params.search = search;
  if (appliedFilters.sizes.length) params.selectedSizes = appliedFilters.sizes;
  /* colors, brands likewise */
  if (appliedFilters.price) {
    if (appliedFilters.price.min > 0) params.min_price = appliedFilters.price.min;
    if (appliedFilters.price.max < 200) params.max_price = appliedFilters.price.max;
  }
  if (appliedSort) params.sort = appliedSort;
  params.page = page;
  params.per_page = 8;
  return params;
}, [/* menuSlug, categorySlug, search, appliedFilters, appliedSort, page */]);
```

- **Draft vs applied:** `draftFilters` change as you tick boxes; nothing is requested until `applyFilters()` copies drafts into `appliedFilters`. Sorting applies immediately (`changeDraftSort`).
- Changing `menuSlug|categorySlug` resets everything (`useShopFilters.js:25-35`); changing `search` only resets the page.

```js
// src/hooks/useProducts.js:69-75 — stale-result guard
const isLoading = loading || settledKey !== paramsKey;
return { products: isLoading ? [] : products, loading: isLoading, page, totalPages, totalCount, error };
```

- Until the *new* params' response settles, the hook reports loading and an empty list, so products from the previous page/filters are never shown under new ones.

**7. Data flow.** URL → hook params → API response `{products, currentPage, totalPages, totalCount}` → `ShopLayout` → `ProductGrid`.

**8. API communication.**

- `POST /v1/product/list` with JSON body `{menuSlug, selectedCategories, search, selectedSizes, selectedColors, selectedBrands, min_price, max_price, sort, page, per_page}` — a **POST** because the body can be large.
- `POST /v1/product/filter` → sidebar options (sizes/colors/brands/price range/sort).
- Failure → `error` string shown by `ShopLayout`.

**9. State management.** All in hooks (`useShopFilters` + `useProducts` + `useProductFilters`); context only for menu data.

**10. Important concepts.** Controlled filter state, draft-vs-applied pattern, request parameter builders, pagination objects, debounce, "derived loading" to prevent stale UI.

**11. Dependencies.** Menu (F1), `ProductCard` (→ cart/wishlist F4/F7), routes (`/products/...`).

**12. Summary.** Every listing page is the same trio — filter hook + products hook + layout component — recombined for different URLs.

---

### F4. Product detail (gallery, color/size/quantity, add to cart, wishlist)

**1. Purpose.** Show one product: images per color, price/discount, sizes with stock, quantity, add-to-cart, wishlist heart, description.

**2. User interaction.** Select color (changes gallery + sizes/stock), select size, change quantity, click **Add to Cart**, click heart, read/write reviews.

**3. Relevant files.** `src/pages/customer/product/ProductDetail.jsx`, `src/components/customer/product/{ProductGallery,ProductDetails,ColorSelector,ProductReviews,RelatedProducts}.jsx`, `src/hooks/{useProducts,useReviews}.js`, `src/services/{productService,reviewService}.js`, `src/store/{CartContext,WishlistContext}.jsx`, `src/components/common/DetailBreadcrumb.jsx`.

**4. Component relationship.** See the tree in §7.2. `ProductDetail` owns `selectedColorId` and passes derived objects down.

**5. Execution flow.** `useParams().productSlug` → `GET /v1/product/{slug}` → select default color → render; 404 → `<NotFound/>`. Add to cart → resolve `variant_id` → `CartContext.addToCart` (logged in: `POST /v1/cart` + refetch; guest: localStorage + open MiniCart).

**6. Code explanation.**

```jsx
// src/pages/customer/product/ProductDetail.jsx:32-38 — derive what ProductDetails sees
const productForDetails = product ? {
  ...product,
  sizes: selectedColor?.sizes || [],
  stock: selectedColor?.sizes?.length > 0
    ? selectedColor.sizes.reduce((sum, s) => sum + s.stock, 0)
    : product.stock,
} : null;
```

- Sizes and stock are **per color**, so the page recomputes them whenever the color changes.

```jsx
// src/components/customer/product/ProductDetails.jsx:33-44 — add to cart
const handleAddToCart = async () => {
  if ((hasSizes && !selectedSize) || !selectedColorName || addingToCart || isOutOfStock) return;
  await addToCart(product, {
    variant_id: selectedSizeObj?.variant_id || null,  // needed for guest-cart merge after login
    size: selectedSize, color: selectedColorName,
    colorImage: selectedColorImage, quantity,
  });
  setAdded(true); setTimeout(() => setAdded(false), 1400);   // "Added to Bag" feedback
};
```

**7. Data flow.** API detail payload → mapper (colors → images/sizes) → page state (`selectedColorId`) → derived `productForDetails` → child components.

**8. API communication.**

- `GET /v1/product/{slug}` (404 → `null` → NotFound page).
- Reviews: `GET/POST /v1/products/{id}/reviews`, `PATCH/DELETE /v1/reviews/{id}`.
- Cart write (logged in): `POST /v1/cart` then `GET /v1/cart`.
- Wishlist write: `POST /v1/wishlist` or `DELETE /v1/wishlist/{id}` (guest = local only).

**9. State management.** Page: `selectedColorId`; `ProductDetails`: `selectedSize`, `quantity`, `added`; context for cart/wishlist; `useReviews` for reviews.

**10. Important concepts.** URL params (`useParams`), derived state, variants (color × size = one sellable variant), optimistic UI feedback.

**11. Dependencies.** Cart (F6), Wishlist (F7), Reviews (F5), breadcrumbs, routes.

**12. Summary.** Pick color → sizes/stock update → pick size/qty → one click sends the resolved `variant_id` to whichever cart mode the user is in.

---

### F5. Product reviews

**1. Purpose.** Show rating stats (average + distribution) and let a logged-in user create/edit/delete their review.

**2. User interaction.** Read reviews/star summary; write a review with rating + comment; edit/delete own review.

**3. Relevant files.** `src/hooks/useReviews.js`, `src/components/customer/product/ProductReviews.jsx`, `src/services/reviewService.js`, `src/pages/customer/product/ProductDetail.jsx` (passes `currentUser`).

**4. Component relationship.** `ProductDetail` → `ProductReviews` (reviews/stats/loading/error + `onCreate/onUpdate/onDelete` callbacks + `currentUser`).

**5. Execution flow.** `useReviews(product.id)` → `GET /v1/products/{id}/reviews` → compute `stats {total, average, distribution}` → render. Create → `POST` → prepend locally + recompute stats; update with a changed rating → refetch; delete → filter out + refetch.

**6. Code explanation.** `useReviews` keeps list + stats in one hook so components stay simple; optimistic local updates (create/delete) avoid a full round-trip, while rating changes trigger a refetch because the average must come from server truth.

**7. Data flow.** Server review rows → hook state → stats object → presentational rendering.

**8. API communication.** `GET/POST /v1/products/{id}/reviews`, `PATCH/DELETE /v1/reviews/{id}`. Note the **plural** `/v1/products/...` here vs **singular** `/v1/product/...` elsewhere — a backend naming inconsistency the frontend mirrors.

**9. State management.** `useReviews` hook state; `currentUser` from `AuthContext` decides whether the form/edit buttons appear.

**10. Important concepts.** Callback props, optimistic updates, derived statistics, guarding UI by login state.

**11. Dependencies.** Product detail (F4), auth (F10).

**12. Summary.** Reviews are a self-contained CRUD hook feeding one presentational component on the product page.

---

### F6. Cart (guest + logged-in) and MiniCart drawer

**1. Purpose.** Hold items to buy. Two modes: **guest** (localStorage) and **authenticated** (server), with a careful merge at login.

**2. User interaction.** Add items (from product page), open the MiniCart drawer, change quantity (+/−), remove lines, go to checkout, clear cart.

**3. Relevant files.** `src/store/CartContext.jsx` (453 lines — the heart), `src/pages/customer/cart/Cart.jsx`, `src/components/customer/cart/{CartList,CartItem,CartSummary,MiniCart}.jsx`, `src/services/cartService.js`, `src/utils/{orderUtils,shipping,formatPrice,storage,startupGate}.js`, `src/hooks/useStoreSettings.js`.

**4. Component relationship.** `CartProvider` (in `App.jsx`) wraps everything → any component calls `useCart()`. `MiniCart` renders inside `CustomerLayout`; the `Cart` page renders list + summary.

**5. Execution flow.** *Guest:* add → `setGuestCart` (stock-clamped, keyed by `variant_id`) → effect persists to `khshop_cart` → drawer opens. *Logged in:* add → `POST /v1/cart` → `GET /v1/cart` → context state updates → badge/totals re-render.

**6. Code explanation — the server item mapper.**

```jsx
// src/store/CartContext.jsx:10-29
function mapBackendCartItem(item) {
  const v = item.variant || {};
  return {
    id: v.product?.id ?? item.id,
    name: v.product?.name ?? 'Product',
    image: v.image?.image_path || v.product?.images?.[0]?.image_path || '/images/placeholder.svg',
    price: Number(v.product?.price || 0) + Number(v.price_modifier || 0),  // base + variant extra
    size: v.size?.name || null, color: v.color?.name || null,
    quantity: item.qty,
    variant_id: v.id, product_id: v.product?.id,
    cart_item_id: item.id,      // the row id used by PATCH / DELETE
    stock: v.stock ?? null,
  };
}
```

- The backend nests product/color/size inside each cart row; the UI wants a flat object, so this flattens it.

**7. Data flow & 8. API communication.**

| Action | Guest (not logged in) | Logged in |
|---|---|---|
| Add | local state → `khshop_cart` | `POST /v1/cart` then `GET /v1/cart` |
| Change qty | local state | optimistic local update → `PATCH /v1/cart/{cart_item_id}` → `GET /v1/cart` |
| Remove | local filter | de-duplicated `DELETE /v1/cart/{cart_item_id}` → `GET /v1/cart` |
| Clear | local clear | `DELETE /v1/cart` (fire-and-forget) |
| On login | — | `POST /v1/cart/merge` `{items:[{variant_id, qty}]}` then `GET /v1/cart` (source of truth) |

**The guest→auth merge** (`syncAfterAuth`, `CartContext.jsx:139-197`) is the most intricate flow in the app. Guard rails implemented in code:

- single-flight promise (`syncInFlightRef`) so concurrent calls share one merge;
- `hasSyncedRef` (per session) + `khshop_cart_merged` flag (survives refresh) prevent **double merging** (which would double quantities);
- the flag is written **after the merge commits but before the final GET**, so a refresh mid-flow cannot re-merge;
- the guest cart is cleared only inside `fetchAuthCart()` after a **successful GET**;
- only mergeable entries (valid `variant_id`, `qty > 0`) are removed — invalid entries stay so nothing is silently lost;
- if a GET started before the merge is still in flight, it is awaited first so a stale snapshot never overwrites merged data.

**9. State management.** Context state + `localStorage` (`khshop_cart`, `khshop_cart_merged`), refs for in-flight guards, `startupGate` signals, `useStoreSettings` for totals.

**10. Important concepts.** Guest-vs-account data duality, merge/reconciliation, optimistic updates, de-duplication with refs, "server as source of truth", startup gating.

**11. Dependencies.** Auth (login transition), product detail (add), checkout (reads cart), MiniCart, totals utils.

**12. Summary.** One context, two storage backends, and a carefully engineered one-time merge when a guest logs in.

---

### F7. Wishlist

**1. Purpose.** Save products for later — same guest/auth duality as the cart, but simpler.

**2. User interaction.** Tap the heart on product cards/pages; open `/wishlist`; remove items.

**3. Relevant files.** `src/store/WishlistContext.jsx` (246 lines), `src/pages/customer/wishlist/Wishlist.jsx`, `src/components/customer/wishlist/WishlistGrid.jsx`, `src/services/wishlistService.js`.

**4. Component relationship.** `WishlistProvider` in `App.jsx` → `useWishlist()` in product components and the wishlist page.

**5. Execution flow.** `toggleWishlist(product)` → logged in: find by `product_id` → `POST /v1/wishlist` or `DELETE /v1/wishlist/{id}` → refetch; guest: add/remove `{product_id, id:null, product}` in local state → persisted to `khshop_wishlist`. On login: merge product ids → `POST /v1/wishlist/merge` → `GET /v1/wishlist`.

**6. Code explanation.** Startup priority is enforced in code: the deferred load waits for `onContentReady` **and then** `onCartSettled` before `syncAfterAuth()` — i.e. **content → cart → wishlist** order on an authenticated refresh. Per-item in-flight guards use a `Set` of ids (`removingWishlistIds`) so a double click cannot send two DELETEs.

**7. Data flow.** Guest: localStorage array of full product objects (⚠ can grow large / hold stale prices). Auth: server rows `{id, product_id}` mapped to UI items.

**8. API communication.** `GET /v1/wishlist`, `POST /v1/wishlist` `{product_id}`, `DELETE /v1/wishlist/{id}`, `DELETE /v1/wishlist/clear`, `POST /v1/wishlist/merge` `{product_ids}`.

**9. State management.** Context + localStorage + refs; `togglingWishlistId` for per-button spinners.

**10. Important concepts.** Toggle patterns, merge-on-login (lighter cart), keyed in-flight guards.

**11. Dependencies.** Auth, startup gate, product components, cart (shared startup ordering).

**12. Summary.** Same architecture as the cart with less complexity: toggle → persist/merge → refetch.

---

### F8. Checkout (address prefill, delivery/pickup, totals)

**1. Purpose.** Collect shipping info, compute totals, create the order.

**2. User interaction.** Choose delivery or pickup, enter phone/address (prefilled from saved addresses), write a note, choose payment method, click Place Order.

**3. Relevant files.** `src/hooks/useCheckout.js` (286 lines), `src/pages/customer/checkout/Checkout.jsx`, `src/components/customer/checkout/{OrderSummary,PaymentModal}.jsx`, `src/services/{orderService,addressService,paymentService}.js`, `src/utils/{orderUtils,shipping}.js`, `src/hooks/useStoreSettings.js`, `src/store/{CartContext,AuthContext,WishlistContext}.jsx`.

**4. Component relationship.** `Checkout` (page, protected) → `useCheckout()` → renders form fields + `OrderSummary` + `PaymentModal`.

**5. Execution flow.**

1. Mount → address prefill: after auth is ready, `GET /v1/addresses` → pick default (`is_default` or first) → fill only still-empty `receiverPhone`/`shippingAddress` — one attempt only, even on failure (`addressPrefillStartedRef`).
2. Totals: `useStoreSettings()` → `GET /v1/settings` → `calculateOrderTotals(...)` (returns `null` until settings load → UI shows placeholders).
3. Place Order → `placeOrder()` (full code in §14.4).

**6. Code explanation.**

```js
// src/utils/orderUtils.js:26-44 — the single totals calculation point
export const calculateOrderTotals = (subtotal = 0, discount = 0, settings = null, orderType = 'delivery') => {
  if (!settings) return null;                                  // UI renders placeholders
  const taxable = Math.max(0, subtotal - discount);
  const shipping = (orderType === 'pickup') ? 0 : calculateShipping(subtotal, settings);
  const tax = calculateTax(taxable, settings.tax_rate);
  return { subtotal, discount, shipping, tax,
           taxRate: Number(settings.tax_rate ?? 0),
           freeShippingThreshold: Number(settings.free_shipping_threshold ?? 0),
           total: subtotal - discount + shipping + tax, orderType };
};
```

- `calculateShipping` (`shipping.js`): free if `subtotal >= settings.free_shipping_threshold`, else `settings.shipping_fee`.

**7. Data flow.** Cart (context) + settings (cached fetch) → totals object → `OrderSummary`; form values live in `useCheckout` state.

**8. API communication.**

- `GET /v1/addresses` (prefill)
- `POST /v1/order/` with `{shipping_address, receiver_phone, order_type, note?, payment_method}`
- `GET /v1/settings` (public settings: `shipping_fee`, `free_shipping_threshold`, `tax_rate`)

**9. State management.** `values`/`errors`/`placing`/`apiError`/`createdOrder` in the hook; refs for double-submit (`placingRef`) and one-time navigation (`paidNavRef`); `sessionStorage` duplicate-order guard.

**10. Important concepts.** Controlled forms, validation before submit, derived totals, guards against double submission, sessionStorage as a short-lived cache.

**11. Dependencies.** Cart, auth, addresses, settings, payment (F9), order success page.

**12. Summary.** Checkout is a form plus a very defensive order-creation function that can be retried safely.

---

### F9. Payment — Bakong KHQR and Cash on Delivery, order success

**1. Purpose.** Take payment (QR scanned with a banking app, or pay on delivery) and confirm the order.

**2. User interaction.** Choose payment method → Place Order → a modal shows a KHQR image and polls until paid → success page (COD goes straight to success).

**3. Relevant files.** `src/hooks/useCheckout.js`, `src/components/customer/checkout/PaymentModal.jsx`, `src/pages/customer/checkout/OrderSuccess.jsx`, `src/services/paymentService.js`.

**4. Component relationship.** `useCheckout` owns `paymentData`/`showPaymentModal` → `Checkout` renders `PaymentModal`.

**5. Execution flow (from `placeOrder`).**

```
validate → reuse existing order (in-memory or sessionStorage signature match)
   → else POST /v1/order/ (save id + signature)
   → paymentMethod === 'bakong':
         POST /v1/payment/bakong/create {order_id}
         → qr present? show PaymentModal (cart NOT cleared yet)
         → else navigate /order-success/:id with state.paymentError
      else (cod):
         clear saved order → fetchAuthCart() → loadAuthWishlist() → navigate success
```

Payment success: `PaymentModal` polls `POST /v1/payment/bakong/check {payment_id}` until the backend reports paid → `handlePaymentPaid()` → close modal → `clearCart()` → clear saved order → navigate `/order-success/:id`. Closing with **X** only dismisses (`handlePaymentClose`) — it never fakes success and never clears the cart.

**6. Code explanation (why the cart is not cleared immediately).**

```js
// src/hooks/useCheckout.js:179-180 (comment from source)
// Backend keeps cart items until bakong payment is verified.
```

and the duplicate-order guard:

```js
// src/hooks/useCheckout.js:23-28
function cartSignature(items) {
  return items.map((i) => `${i.variant_id ?? i.id}:${i.quantity}`).sort().join('|');
}
```

- If the user refreshes and clicks Place Order again with an identical cart, the saved `sessionStorage` order (key `kh_checkout_order`) is reused instead of creating a second order — *"Creating again would duplicate stock deductions"* (source comment, lines 183-184).

**7. Data flow.** Form + cart → order payload → `createdOrder` in state/sessionStorage → payment record → success navigation state.

**8. API communication.** `POST /v1/order/`, `POST /v1/payment/bakong/create`, `POST /v1/payment/bakong/check` (polled). QR creation failure → still navigates to the success page with `paymentError` telling the user to pay from the order page.

**9. State management.** Hook state + two refs (`placingRef`, `paidNavRef`) + `sessionStorage`.

**10. Important concepts.** Polling, idempotency (never create twice), optimistic vs confirmed state, navigation state payloads.

**11. Dependencies.** Cart, checkout (F8), settings, wishlist refresh, order pages (F11).

**12. Summary.** Create the order once, then either show a QR code until payment is verified or finish immediately for COD.

---

### F10. Customer authentication (login, register, OTP, reset)

See §10 for the complete flow. Files: `src/pages/customer/auth/*.jsx`, `src/components/common/{AuthLayout,OtpInput}.jsx`, `src/store/AuthContext.jsx`, `src/services/authService.js`, `src/utils/validation.js`, `src/components/common/ProtectedRoute.jsx`.

Key points: client validation first (`validateLogin`, `validateRegister`, `validateOtp`, `validateChangePassword`, `validateResetPassword` in `utils/validation.js`), then the API, role-based rejection of staff accounts on the customer login, 429 rate-limit handling with a live countdown, and redirects that remember the originally requested page (`state.from`).

---

### F11. Account area (profile, password, orders, addresses)

| Feature | Page file | Key endpoints |
|---|---|---|
| Dashboard / links | `pages/customer/account/Account.jsx` | — |
| Profile edit | `Profile.jsx` → `updateUser()` merges into context + storage | `GET/PUT /v1/profile` |
| Change password | `ChangePassword.jsx` + `validateChangePassword` | `POST /v1/profile/change-password` |
| My orders (list) | `Orders.jsx` (+ `OrdersSkeleton`, `OrderStatusBadge`) | `GET /v1/order/` |
| Order detail + cancel | `OrderDetail.jsx` | `GET /v1/order/{id}`, `PATCH /v1/order/{id}/cancel` |
| Addresses CRUD + default | `Addresses.jsx` | `GET/POST /v1/addresses`, `PATCH/DELETE /v1/addresses/{id}`, `PATCH /v1/addresses/{id}/default` |

All are wrapped in `ProtectedRoute`. Toasts come from `useToast()` and clear after 3 s. The customer order list uses its own fetching (not the admin `useOrders` hook).

---

### F12. Info & error pages

Static, lazy-loaded pages inside the layout: `/about`, `/returns`, `/careers`, `/contact`, `/size-guide` (via `components/customer/InfoPage.jsx`), `/500` (`ServerError.jsx`), `*` (`NotFound.jsx`). No data fetching. Unrouted leftovers: `Faq.jsx`, `Shipping.jsx`.

---

### A1. Admin login & role guards

**1. Purpose.** Let staff/admin sign in to `/admin/*` and block the wrong roles.

**2. User interaction.** Enter email/password on `/admin/login`; blocked with a countdown after too many failures.

**3. Relevant files.** `src/pages/admin/login/Login.jsx`, `src/store/AdminAuthContext.jsx`, `src/store/AuthContext.jsx`, `src/components/admin/route/{AdminRoute,AdminOnlyRoute}.jsx`, `src/routes/AdminRoutes.jsx`, `src/services/authService.js`.

**4. Component relationship.** `AdminAuthProvider` sits inside `AuthProvider` and mirrors its user into `admin` (role-filtered).

**5. Execution flow.**

```mermaid
flowchart TD
    A[Admin submits /admin/login] --> B[AdminAuthContext.login]
    B --> C{locally rate-limited?}
    C -->|yes| D[Show countdown error]
    C -->|no| E[POST /v1/auth/login]
    E --> F{role is admin / superAdmin / staff?}
    F -->|no| G[Error: Invalid email or password]
    F -->|yes| H[storage khshop_token + khshop_user]
    H --> I[setAdmin + updateUser into AuthContext]
    I --> J[navigate to state.from or /admin/dashboard]
    E -->|HTTP 429| K[read Retry-After then set rateLimitedUntil]
```

**6. Code explanation.**

```jsx
// src/store/AdminAuthContext.jsx:70-74
if (user?.role !== 'admin' && user?.role !== 'superAdmin' && user?.role !== 'staff') {
  const message = 'Invalid email or password.';   // deliberately vague: does not reveal the account exists
  setError(message);
  throw new Error(message);
}
```

Compare with the customer login (`AuthContext.jsx:111-115`), which rejects exactly these three roles — the two logins are mirror images sharing one endpoint and one token storage.

**7-9. Data / API / state.** `POST /v1/auth/login` → token/user in `localStorage`; state in `AdminAuthContext` (`admin`, `loggingOut`, `error`, `rateLimitedUntil`) plus the underlying `AuthContext`.

**10. Concepts.** Role-Based Access Control (RBAC) on the client, guards, rate limiting, intentionally generic errors.

**11. Dependencies.** All admin features; shared 401 handling from `createApiClient`.

**12. Summary.** One endpoint, two role filters, one shared session; the guard components decide what each role may open.

---

### A2. Admin layout, sidebar & notification bell

**Files:** `src/layouts/AdminLayout.jsx`, `components/admin/layout/{AdminHeader,AdminSidebar,MobileSidebar,Breadcrumbs,NotificationBell}.jsx`, `navConfig.js`, `staffNavConfig.js`.

- `AdminLayout` renders sidebar + header + `<Outlet/>` and handles logout confirmation (`await logout(); navigate('/admin/login')`).
- Navigation comes from two config files: `navGroups` (full: Main, Catalog, Inventory, Sales, Reports, Store, System) and `staffNavGroups` (no Reports group, no Settings/Admin Users). The choice is by `role === 'staff'`.
- `AdminHeader` shows the role label (`superAdmin → 'Super Admin'`, `staff → 'Staff'`, else `'Admin'`), a profile dropdown (Settings entry hidden for staff), `NotificationBell`, and `Breadcrumbs`.
- **`NotificationBell`:** fetches `GET /v1/notifications/unread-count` on mount and on window focus; on first open fetches `GET /v1/notifications?per_page=10`; renders a portal panel repositioned from `getBoundingClientRect()` on open/resize/scroll; clicking an item does `PATCH /v1/notifications/{id}/read` then navigates by type via `notificationPath()` (order → `/admin/orders/{id}`, product → edit page, low stock/out of stock → inventory, new customer → customer detail, report → sales report). "Mark all read" → `PATCH /v1/notifications/read-all`. Badge shows `99+` above 99.
- `Breadcrumbs` is rendered but never fed (`AdminLayout.crumbs` defaults to `[]`, no route passes it) → currently inert.

---

### A3. Admin dashboard

**1. Purpose.** One-screen business overview: 4 KPIs, sales chart, recent orders, top products, low stock.

**2. User interaction.** Read data; switch chart period (7D / 30D / 3M / 1Y); click through into orders/products/inventory.

**3. Relevant files.** `src/pages/admin/Dashboard.jsx`, `components/admin/dashboard/{StatCard,SalesChart,RecentOrders,TopProducts,LowStockProducts}.jsx`, `src/services/admin/{dashboardService,reportService}.js`.

**4. Component relationship.** `Dashboard` fetches the payload and passes slices to child widgets; `SalesChart` fetches **its own** data.

**5. Execution flow.** Mount → `GET /v1/admin/dashboard` → `setLoading(false)` → render `data.summary`, `recent_orders`, `top_products`, `low_stock`; `SalesChart` independently calls `GET /v1/admin/sale-report/chart/{period}` on mount and on period change.

**6. Code explanation.**

```jsx
// src/pages/admin/Dashboard.jsx:18-30
useEffect(() => {
  let mounted = true;
  dashboardService.getDashboard()
    .then((res) => { if (!mounted) return; setData(res); })
    .finally(() => mounted && setLoading(false));
  return () => { mounted = false; };
}, []);
```

- `[]` = fetch once; `mounted` prevents setState after leaving the page.
- ⚠ There is **no `.catch`** — a failed dashboard simply renders as an empty-but-loaded screen.

```jsx
// src/pages/admin/Dashboard.jsx:53-56 — KPI cards
<StatCard label="Total Sales" value={formatPrice(summary.total_sales ?? 0)} icon={DollarSign} theme="green" />
<StatCard label="Total Orders" value={(summary.total_orders ?? 0).toLocaleString()} icon={ShoppingCart} theme="blue" />
```

**7. Data flow.** `GET /v1/admin/dashboard` → `{summary, recent_orders, top_products, low_stock}` → props.

**8. API communication.** `GET /v1/admin/dashboard`; chart: `GET /v1/admin/sale-report/chart/{period}` (period ∈ `7D|30D|3M|1Y`) with data keys `date`, `sales`, `orders`.

**9. State management.** Local `useState` (`data`, `loading`) + hook state in `SalesChart` (`period`, `data`, `loading`).

**10. Concepts.** Widget composition from one payload, independent child fetching, recharts basics.

**11. Dependencies.** Admin layout, auth roles, `formatPrice`, reports service.

**12. Summary.** A classic dashboard: one fetch for cards/lists, one more for the chart, then pure rendering.

---

### A4. Admin products (list + create + edit + delete)

**1. Purpose.** Full CRUD over products, including variants (color × size × stock × price modifier) and images.

**2. User interaction.** Search/filter the list, open a product, create/edit with a large form (images, variants, suppliers), delete with confirmation.

**3. Relevant files.** `pages/admin/products/{Products,AddProduct,EditProduct,ProductDetail}.jsx`, `components/admin/products/{ProductForm,ProductFilters,ProductActions,ProductImageUpload,ProductVariantForm}.jsx`, `components/admin/common/{DataTable,ImageUpload,ConfirmModal,StatusBadge}.jsx`, `hooks/useAdminProducts.js`, `services/admin/productService.js`.

**4. Component relationship.** `Products` = `ProductFilters` + `DataTable` + `ProductActions` + `ConfirmModal`; `AddProduct`/`EditProduct` = `ProductForm` (contains `ProductVariantForm` rows + `ProductImageUpload`).

**5. Execution flow.**

```mermaid
flowchart TD
    A[Admin opens /admin/products/create] --> B[ProductForm empty state]
    B --> C[Admin fills fields, adds variants, uploads images]
    C --> D[Submit handler builds FormData]
    D --> E{client validation errors?}
    E -->|yes| F[Show field errors]
    E -->|no| G[productService.create FormData POST /v1/admin/product]
    G --> H{response status}
    H -->|422| I[Map err.response.data.errors to fields]
    H -->|other error| J[Show general form error]
    H -->|success| K[navigate /admin/products with state.toast]
    K --> L[List page shows toast from location.state]
```

**6. Code explanation — how the payload is built.**

```js
// src/services/admin/productService.js (verified pattern)
// scalar fields: name, slug, category_id, brand_id, description, price,
//                discount_type, discount_value, is_active ('1'/'0')
// variants use bracket-index syntax so Laravel parses arrays:
//   variants[i][color_id], variants[i][size_id], variants[i][sku],
//   variants[i][stock], variants[i][price_modifier], variants[i][is_active], variants[i][image]
// suppliers: supplier_ids[i]
// update = POST + formData.append('_method', 'PATCH')   ← Laravel method spoofing
```

Pagination helper shared by admin list services:

```js
// src/services/admin/productService.js:5-17
function extractPagination(response, key) {
  const paginator = response?.data?.[key];
  if (!paginator) return { items: [], pagination: { currentPage: 1, lastPage: 1, perPage: 10, total: 0 } };
  return { items: paginator.data || [], pagination: {
    currentPage: paginator.current_page || 1, lastPage: paginator.last_page || 1,
    perPage: paginator.per_page || 10, total: paginator.total || 0 } };
}
```

Role gating: `ProductActions` hides the **Delete** button when `role === 'staff'` — but the underlying `DELETE /v1/admin/product/{id}` is not blocked by the frontend; real enforcement must come from the backend (**unknown** from this repo).

**7. Data flow.** Form state → FormData → API → redirect → list refetch → `DataTable`.

**8. API communication.** `GET /v1/admin/product` (+ `colors`, `sizes`, `brands`, `categories` lookups), `POST /v1/admin/product` (create), `POST /v1/admin/product/{id}` + `_method=PATCH` (update), `DELETE /v1/admin/product/{id}`.

**9. State management.** `useAdminProducts` (AbortController + pagination + filters + `removeProduct`), page-local form state, `useToast` for feedback.

**10. Concepts.** Multipart forms with file uploads, method spoofing, pagination normalization, 422 field errors, toast-via-navigation-state.

**11. Dependencies.** Categories/suppliers lookups, admin layout, `DataTable`, image upload.

**12. Summary.** The most complex admin feature: a form with repeatable variant rows converted into Laravel-friendly FormData.

---

### A5. Admin orders management

**Files:** `pages/admin/orders/{Orders,OrderDetails}.jsx`, `hooks/useOrders.js`, `services/admin/orderService.js`.

- List: `GET /v1/admin/order` with `{page, per_page, search?, status?, payment_status?, order_type?}` (`'all'` sentinel values dropped before sending).
- Detail: `GET /v1/admin/order/{id}`; change status: `PATCH /v1/admin/order/{id}/status`; cancel: `PATCH /v1/admin/order/{id}/cancel`.
- `useOrders` follows the shared admin list pattern (abort + pagination + filters) and redirects back with `location.state.toast` after mutations.
- Status display via `StatusBadge`: `Completed/Paid/Delivered` → green, `Processing` → blue, `Shipped/Pending` → amber, `Cancelled` → red.

### A6. Admin customers, inventory, suppliers, banners

| Feature | Pages | Hook | Service endpoints |
|---|---|---|---|
| Customers | `Customers`, `CustomerDetails` | `useCustomers` (+`updateCustomer` local merge) | `GET /v1/admin/customer`, `GET .../{id}`, `PATCH .../{id}/status` |
| Inventory | `Inventory`, `LowStock` | `useInventory` (+`updateStock`: optimistic merge then silent reload), `useLowStock` | `GET /v1/admin/inventory`, `GET .../low-stock`, `PATCH .../{id}/stock` |
| Suppliers | `Suppliers`, `Create/Edit/SupplierDetail` | `useSuppliers` (filter `is_active` → `'1'|'0'`) | `GET/POST /v1/admin/supplier`, `GET/PATCH/DELETE .../{id}` |
| Banners | `Banners`, `Create/EditBanner` | page-local | `GET/POST /v1/admin/banner`, `POST .../{id}+_method=PATCH`, `DELETE .../{id}`, `PATCH .../{id}/status` (quick toggle) |

### A7. Admin categories

`pages/admin/categories/*` + `services/admin/categoryService.js`. **Inconsistency (verified):** categories use the **public** namespace `GET/POST /v1/category` while sibling entities use `/v1/admin/...`. Returns `data.data.categories` (plain array, not paginated).

### A8. Admin reports (admin-only) & PDF export

**Files:** `pages/admin/reports/{SalesReport,ProductReport,CustomerReport,ProfitLossReport}.jsx`, `services/admin/reportService.js`, `components/admin/common/ExportPdfButton.jsx`.

| Report | Data endpoint(s) | Extra |
|---|---|---|
| Sales | `GET /v1/admin/sale-report/data/{period}`, `.../chart/{period}`, `.../top-products` | period selector + recharts |
| Products | `GET /v1/admin/sale-report/product-report` with `tab` = `best|worst|out-of-stock` | pagination |
| Customers | `GET /v1/admin/sale-report/top-customers` with search + min/max filters | `useDebounce`, KPIs, chart |
| Profit & Loss | `GET /v1/admin/sale-report/profit-loss` with `compare=1` toggle | server-side calculation |

PDF downloads (`reportService.downloadPdf`): `responseType:'blob'`, 60 s timeout, `Accept: application/pdf`, filename parsed from `Content-Disposition` (including `filename*=UTF-8''...`), saved by creating an object URL and clicking a temporary `<a>`:
`GET /v1/admin/sale-report/export/{sales|profit-loss|product-report|top-customers}`.

Guarded by `AdminOnlyRoute` (staff blocked). `pages/admin/reports/Reports.jsx` is **dead** (unrouted, and imports a method `getSales()` that does not exist on the service).

### A9. Admin settings & admin users (admin-only)

- **Settings:** `pages/admin/settings/Settings.jsx` + `hooks/useSettings.js` → `GET /v1/admin/settings`, `PUT /v1/admin/settings`. (Public settings come from `GET /v1/settings`, consumed by customer checkout.)
- **Admin users CRUD:** `AdminUsers`, `CreateAdminUser`, `EditAdminUser`, `AdminUserDetail` + `useAdminUsers` + `services/admin/adminUserService.js` → `GET/POST /v1/user`, `GET/PATCH/DELETE /v1/user/{id}`.
- Role display quirk (verified): user records carry a **nested object** `user.role.name` in PascalCase (`'Admin'`, `'SuperAdmin'`), while the session user has camelCase strings (`'admin'`, `'superAdmin'`, `'staff'`). Two vocabularies coexist; `AdminUserDetail.jsx` and `AdminHeader.jsx` each map them separately.

### A10. Admin account & notifications page

- **`pages/admin/account/AdminAccount.jsx`** (550 lines): loads `GET /v1/profile`, lets the admin change name/phone (`PUT /v1/profile` — the email field is disabled) and password (`POST /v1/profile/change-password`), then pushes the updated profile back into the session via `updateUser()`. Same client validations + 422 field mapping as elsewhere; success banners auto-clear after 3 s. Accessible to staff as well.
- **`pages/admin/notifications/Notifications.jsx`**: tabs (all/unread), `GET /v1/notifications?per_page=50[&unread=1]`, mark read / mark all read / delete; duplicates the `notificationPath()` helper found in `NotificationBell.jsx` (same logic, two copies).

---

## 12. Feature Execution Flow Diagrams

### 12.1 Global startup

```mermaid
flowchart TD
    A[index.html] --> B[src/main.jsx]
    B --> C[App.jsx providers]
    C --> D{path starts with /admin?}
    D -->|yes| E[AdminRoutes + guards + AdminLayout]
    D -->|no| F[CustomerRoutes]
    F --> G{auth page outside layout?}
    G -->|yes| H[Auth page - no navbar or footer]
    G -->|no| I[CustomerLayout - fetch menu first]
    I --> J[signalContentReady]
    J --> K[Page component]
    J --> L[Cart deferred load]
    L --> M[signalCartSettled]
    M --> N[Wishlist load]
    K --> O[services then axios then Laravel API]
    L --> O
    N --> O
```

### 12.2 Customer login

```mermaid
flowchart TD
    A[/login page] --> B[Submit form]
    B --> C[validateLogin]
    C -->|errors| D[Show field errors]
    C -->|ok| E[AuthContext.login then POST /v1/auth/login]
    E -->|429| F[rateLimitedUntil plus countdown message]
    E -->|role is staff or admin| G[Error: Invalid email or password]
    E -->|success| H[storage token plus user then setUser]
    H --> I[Promise.all syncCart and syncWishlist]
    I --> J[POST /v1/cart/merge then GET /v1/cart]
    I --> K[POST /v1/wishlist/merge then GET /v1/wishlist]
    J --> L[navigate to state.from or /account/profile]
    K --> L
```

### 12.3 Add to cart from product detail

```mermaid
flowchart TD
    A[User picks color] --> B[Page updates selectedColorId]
    B --> C[Sizes and stock recompute for that color]
    A --> D[User picks size and quantity]
    D --> E[Click Add to Cart]
    E --> F{logged in?}
    F -->|yes| G[CartContext.addToCart with product_id color_id size_id qty]
    G --> H[POST /v1/cart]
    H --> I[GET /v1/cart - refetch authoritative cart]
    I --> J[badge count and totals update]
    F -->|guest| K[stock check then setGuestCart]
    K --> L[localStorage khshop_cart updated]
    K --> M[MiniCart drawer opens]
```

### 12.4 Product listing with filters

```mermaid
flowchart TD
    A[URL /products/women/shirts] --> B[Category page reads params]
    B --> C[useShopFilters state]
    B --> D[useProducts with buildRequestParams]
    B --> E[useProductFilters for sidebar options]
    D --> F[POST /v1/product/list]
    E --> G[POST /v1/product/filter]
    F --> H[mapApiProductList]
    H --> I[ShopLayout then ProductGrid]
    J[User ticks filter boxes] --> K[draftFilters update - no request yet]
    K --> L[User clicks Apply]
    L --> M[appliedFilters update then page = 1]
    M --> F
    N[User changes sort] --> O[appliedSort immediately then page = 1]
    O --> F
```

### 12.5 Checkout with Bakong QR payment

```mermaid
flowchart TD
    A[Checkout page loads] --> B[GET /v1/addresses - prefill empty fields]
    A --> C[useStoreSettings - GET /v1/settings]
    C --> D[calculateOrderTotals for OrderSummary]
    E[User clicks Place Order] --> F[validate - delivery needs phone and address]
    F -->|errors| G[Show errors]
    F -->|ok| H{existing order for same cart signature?}
    H -->|yes| I[Reuse createdOrder]
    H -->|no| J[POST /v1/order/]
    J --> K[Save order id to sessionStorage]
    I --> L{payment method}
    K --> L
    L -->|bakong| M[POST /v1/payment/bakong/create]
    M -->|qr| N[PaymentModal shows KHQR - cart stays]
    N --> O[Poll POST /v1/payment/bakong/check]
    O -->|paid| P[handlePaymentPaid - clear cart - navigate success]
    M -->|no qr or error| Q[navigate success with paymentError]
    L -->|cod| R[clear saved order - refetch cart - navigate success]
```

### 12.6 Admin login and route protection

```mermaid
flowchart TD
    A[Visit /admin/products] --> B{AdminRoute: initialized?}
    B -->|not yet| C[Show Loading]
    B -->|ready| D{user is staff or admin or superAdmin?}
    D -->|no| E[navigate /admin/login with state.from]
    D -->|yes| F[AdminLayout renders sidebar]
    F --> G{AdminOnlyRoute needed for this child?}
    G -->|reports or settings| H{isAdmin?}
    H -->|no - staff| I[navigate /admin/dashboard]
    H -->|yes| J[Render page]
    G -->|no| J
```

### 12.7 Session expiry (401) while using the app

```mermaid
flowchart TD
    A[Page fires request with old token] --> B[Backend returns 401]
    B --> C[Interceptor removes khshop_token]
    C --> D{URL is login or logout?}
    D -->|yes| E[No redirect - handled by caller]
    D -->|no| F[window dispatches auth:401]
    F --> G[AuthContext clears user]
    F --> H[AdminAuthContext clears admin]
    F --> I[Auth401Handler navigates to login]
    I --> J[state.from remembers attempted page]
```

---

## 13. Important Files to Study

Study in this order — each builds on the previous:

| # | File | Why it matters | Key items inside |
|---|---|---|---|
| 1 | `index.html` + `src/main.jsx` | Where the app begins (10 lines). | `createRoot(...).render(<App/>)`, StrictMode commented out |
| 2 | `src/App.jsx` | Whole provider stack + route switching + global 401 handler. | `RouterSwitch`, `Auth401Handler`, provider nesting |
| 3 | `src/routes/CustomerRoutes.jsx` | Complete map of storefront URLs, guards, lazy loading. | `lazy()`, `<Suspense>`, `ProtectedRoute`, `/:productSlug` |
| 4 | `src/utils/storage.js` | How persistence works (38 lines, no React). | `khshop_` prefix, JSON, `get/set/remove/clear` |
| 5 | `src/utils/createApiClient.js` | Every network call goes through here (39 lines). | Bearer header, 401 → `auth:401` event |
| 6 | `src/store/AuthContext.jsx` | Session lifecycle for the whole app. | `initializeAuth`, `login`, role gates, 429 handling |
| 7 | `src/layouts/CustomerLayout.jsx` | Layout route + first data fetch + startup gate signal. | menu gate, logout sequence, `signalContentReady()` |
| 8 | `src/store/CartContext.jsx` | Hardest state logic in the project (453 lines). | guest/auth modes, `syncAfterAuth` merge, in-flight guards |
| 9 | `src/hooks/useShopFilters.js` + `src/hooks/useProducts.js` | Listing/filter pattern reused by 5 pages. | draft vs applied, `buildRequestParams`, stale-result guard |
| 10 | `src/pages/customer/product/ProductDetail.jsx` + `components/customer/product/ProductDetails.jsx` | Page ↔ component ↔ context interaction. | derived `productForDetails`, `handleAddToCart` |
| 11 | `src/hooks/useCheckout.js` | Most complex hook: forms, guards, payment. | `placeOrder`, cart signature, `paidNavRef` |
| 12 | `src/utils/startupGate.js` | Why data loads in a specific order on refresh. | `signalContentReady`/`onContentReady`, 2.5 s fallbacks |
| 13 | `src/routes/AdminRoutes.jsx` + `components/admin/route/*.jsx` | Admin URL table and role guards. | `AdminRoute` vs `AdminOnlyRoute` |
| 14 | `src/store/AdminAuthContext.jsx` | Second login path and role filtering. | role gate, rate limit, `loggingOut` |
| 15 | `src/pages/admin/Dashboard.jsx` | Simplest complete admin page (80 lines). | fetch-once effect, widget composition |
| 16 | `src/services/admin/productService.js` | How complex payloads reach Laravel. | FormData, `variants[i][...]`, `_method=PATCH` |
| 17 | `src/components/admin/common/DataTable.jsx` | Reusable table with client-side search/sort/paging. | `columns`/`data` props, mobile card rendering |
| 18 | `tailwind.config.js` + `src/index.css` | The styling system: custom colors, animations, `.btn-*`/`.input-kh`. | `admin.*` palette, keyframes, component layer |

---

## 14. Important Code Explanations

### 14.1 Entry point — `src/main.jsx` (whole file)

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  // <React.StrictMode>
    <App />
  // {/* </React.StrictMode> */>
);
```

- Import React and the DOM renderer → import the root component → import global CSS (Tailwind directives + component classes) → find `<div id="root">` from `index.html` → create a React 18 "root" and render `App` into it.
- **StrictMode is commented out:** in development it would double-invoke effects to find bugs; disabling it means effects run once. Some modules are hardened for double runs anyway (single-flight caches in `menuService`, in-flight refs in cart/wishlist).
- **If `App` were removed:** nothing renders — a blank page.

### 14.2 Root component — `src/App.jsx` (core part)

```jsx
const RouterSwitch = () => {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin') || location.pathname === '/admin/login';
  return isAdminPath ? <AdminRoutes /> : <AppRoutes />;
};
```

- One router for the entire app, but **two route tables** chosen by URL prefix — this is why `/admin/...` never renders the storefront header/footer.
- Provider order matters: `CartProvider` must be inside `AuthProvider` (it calls `useAuth()`).
- `Auth401Handler` renders `null` — it exists only to listen for the `auth:401` window event and redirect to the right login page while remembering `state.from`.
- **If `Auth401Handler` were removed:** expired sessions would lose their token/user but stay on the current page (broken UI) instead of redirecting to login.

### 14.3 Session bootstrap — `src/store/AuthContext.jsx:29-74`

```js
const token = storage.get('token');
const storedUser = storage.get('user');
if (!token) { /* setUser(null); return; */ }
if (storedUser && storedUser.role) { setUser(storedUser); return; }   // fast path: no request
// otherwise rebuild from the server:
const data = await authService.getProfile();                          // GET /v1/profile
const userData = data?.data || data?.user || null;
```

- The **fast path** is why guards (`ProtectedRoute`, `AdminRoute`) can decide quickly after a refresh: a stored user with a `role` is trusted without a round-trip.
- `isInitialized` flips in `finally` — guards show `<Loading/>` until then.
- The failure path clears both token and user so a bad token cannot produce a half-logged-in state.

### 14.4 Order placement — `src/hooks/useCheckout.js:161-245` (condensed, line refs kept)

```js
const placeOrder = async () => {
  if (placingRef.current) return;                     // :162  double-click guard (ref = synchronous)
  const errs = validate(); setErrors(errs);
  if (Object.keys(errs).length > 0) return;           // :166  client validation stops bad requests
  placingRef.current = true; setPlacing(true);
  try {
    const payload = { shipping_address: isDelivery ? values.shippingAddress.trim() : '',
                      receiver_phone: values.receiverPhone.trim(),
                      order_type: values.orderType,
                      note: values.note.trim() || undefined,
                      payment_method: values.paymentMethod };        // :173-181
    let order = createdOrder;                          // :185  reuse in-memory order
    if (!order) { order = loadSavedOrder(cart); if (order) setCreatedOrder(order); }  // :187
    if (!order) {                                      // :194  only now create a new one
      const orderRes = await orderService.createOrder(payload);      // POST /v1/order/
      order = orderRes?.data;
      if (!order) throw new Error('Failed to create order.');
      setCreatedOrder(order); saveOrder(order, cart);  // :202-203 remember for retries
    }
    if (values.paymentMethod === 'bakong') {           // :208
      const paymentRes = await paymentService.createBakongPayment(order.id);
      const payment = paymentRes?.data;
      if (payment?.qr) { setPaymentData(payment); setShowPaymentModal(true); }  // cart kept
      else navigate(`/order-success/${order.id}`, { replace: true,
              state: { paymentError: paymentRes?.message || 'Unable to initialize QR payment...' } });
    } else {                                           // :230 COD
      clearSavedOrder(); fetchAuthCart(); loadAuthWishlist();
      navigate(`/order-success/${order.id}`, { replace: true });
    }
  } catch (err) {
    setApiError(err?.response?.data?.message || 'Failed to place order. Please try again.');
  } finally {
    placingRef.current = false; setPlacing(false);     // :242 always unlock the button
  }
};
```

- **Why the layered order-reuse logic?** Creating an order twice would deduct stock twice. The cart signature (`variant:qty` pairs sorted and joined) makes "same cart" detectable even after a refresh.
- **Removing any guard** (`placingRef`, signature check) would allow duplicate orders on slow networks or double clicks.

### 14.5 Global 401 handling — `src/utils/createApiClient.js:22-36`

```js
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      storage.remove('token');                        // kill the dead session immediately
      const url = error.config?.url || '';
      const isAuthAction = url.includes('/v1/auth/login') || url.includes('/v1/auth/logout');
      if (!isAuthAction) {
        window.dispatchEvent(new CustomEvent('auth:401'));   // let React decide where to go
      }
    }
    return Promise.reject(error);                     // callers still see the error
  }
);
```

- Interceptors are axios "middleware": they run for **every** request/response, so no individual service has to handle expiry.
- The login/logout exception prevents a failed login from triggering a redirect loop.

### 14.6 Startup gate — `src/utils/startupGate.js`

Two one-shot module flags with listener queues and a 2500 ms per-listener timeout:

```js
export function onContentReady(cb, { timeoutMs = 2500 } = {}) { /* queues cb, returns unsubscribe */ }
export function signalContentReady() { /* sets flag and flushes queued callbacks */ }
```

- `signalContentReady()` is called by `CustomerLayout` when the menu settles; `signalCartSettled()` by `CartContext.fetchAuthCart`'s `finally` (or immediately when there is no token).
- Consumers: cart (waits for content), wishlist (waits for content **and** cart).
- The timeouts guarantee startup can never deadlock on a hung request.

### 14.7 Filters — `src/hooks/useShopFilters.js:45-59`

```js
const changeDraftFilter = (patch) => setDraftFilters((prev) => ({ ...prev, ...patch })); // tick a box
const changeDraftSort   = (value) => { setDraftSort(value); setAppliedSort(value); setPage(1); }; // instant
const applyFilters      = () => { setAppliedFilters({ ...draftFilters }); setPage(1); };            // explicit
```

- This is the **draft vs applied** pattern: UI feedback is instant (draft), network requests wait for an explicit Apply — keeping API traffic low on wide filter lists.

### 14.8 Guard — `src/components/admin/route/AdminOnlyRoute.jsx` (whole file, 22 lines)

```jsx
export default function AdminOnlyRoute({ children }) {
  const { user, isAdmin, isInitialized } = useAuth();
  const location = useLocation();
  if (!isInitialized) return <Loading />;      // wait for session bootstrap
  if (!user || !isAdmin) return <Navigate to="/admin/dashboard" replace state={{ from: location.pathname }} />;
  return children;
}
```

- Same shape as `ProtectedRoute`, different condition and redirect: staff (non-admin) users who type a reports/settings URL are bounced to the dashboard rather than to login.

---

## 15. Frontend Learning Roadmap

Ordered beginner → advanced, **mapped to this exact codebase**.

### Level 1 — HTML, CSS fundamentals
- **Why:** every component returns JSX (HTML-like) plus class attributes.
- **Files:** `index.html`, `src/components/common/Button.jsx`.
- **Move on when:** you can read the markup of `Login.jsx` and say what each element does.

### Level 2 — CSS with Tailwind (utility-first)
- **Why:** nearly all styling is Tailwind classes (`flex`, `grid-cols-2`, `text-sm`, `btn-primary`).
- **Files:** `tailwind.config.js` (custom colors/animations), `src/index.css` (`@layer components`: `.btn-primary`, `.input-kh`, `.container-kh`), `components/admin/common/StatusBadge.jsx` (class maps).
- **Understand:** responsive prefixes (`sm:`, `lg:`), conditional classes with template literals.

### Level 3 — JavaScript / ES6+ essentials
- **Why:** everything else depends on it.
- **Topics:** `const/let`, arrow functions, array methods (`map`, `filter`, `reduce`, `find`), destructuring, spread `{...obj}` / `[...arr]`, template literals, optional chaining `?.`, nullish coalescing `??`, `Promise`/`async/await`, modules (`import/export`), `JSON`, `try/catch`.
- **Files:** `utils/orderUtils.js` (reduce), `utils/storage.js` (try/catch), `CartContext.jsx` (spread updates), any service (async/await).

### Level 4 — React fundamentals: components & props
- **Why:** the app is 100% components.
- **Files:** `StatCard.jsx`, `CartItem.jsx`, `Home.jsx` (parent→child props), `Category.jsx` (15 props into `ShopLayout`).
- **Understand:** JSX expressions, list rendering with `.map` + `key`, conditional rendering.

### Level 5 — State and events
- **Why:** interactivity = state.
- **Topics:** `useState`, event handlers (`onClick`, `onChange`, `onSubmit`), controlled inputs, lifting state up, callback props (`onColorChange`).
- **Files:** `ProductDetails.jsx` (three `useState`s), `Login.jsx` (form state + errors).

### Level 6 — Hooks: effects and refs
- **Why:** all data fetching and timers live here.
- **Topics:** `useEffect` (mount/dependency arrays/cleanup), the stale-closure problem (`active`/`mounted` flags), `useRef` (mutable guards like `placingRef`, `redirectedRef`), `useMemo`/`useCallback`.
- **Files:** `Dashboard.jsx:18-30`, `useProducts.js`, `useCheckout.js`.

### Level 7 — Composition & project structure
- **Why:** you must navigate ~195 files.
- **Topics:** pages vs components vs layouts vs hooks vs services, folder-by-feature organization, lazy loading (`React.lazy` + `Suspense`).
- **Files:** `src/routes/CustomerRoutes.jsx`, `src/layouts/CustomerLayout.jsx`.

### Level 8 — React Router
- **Why:** every URL in the app is defined here.
- **Topics:** `<Routes>/<Route>`, nested routes + `<Outlet/>`, `useParams`, `useNavigate`, `useLocation`, `useSearchParams`, `Navigate` redirects, route guards, `location.state`.
- **Files:** `CustomerRoutes.jsx`, `AdminRoutes.jsx`, `ProtectedRoute.jsx`, `AdminRoute.jsx`.

### Level 9 — React Context (global state)
- **Why:** cart/auth/wishlist are used by dozens of components.
- **Topics:** `createContext`, Provider, `useContext`, splitting state into multiple contexts, "provider nesting order matters", derived booleans (`isAuthenticated`, `isStaffOrAdmin`).
- **Files:** `AuthContext.jsx`, `CartContext.jsx`, `WishlistContext.jsx`, `MenuContext.jsx`.

### Level 10 — API communication with axios
- **Why:** the app is a shell around API data.
- **Topics:** base URL, request/response interceptors, headers, `async/await`, HTTP verbs, status codes (200/401/404/422/429), loading/error states, `AbortController`.
- **Files:** `createApiClient.js`, all of `src/services/`, `useProducts.js`, `useOrders.js`.

### Level 11 — Forms, validation, and UX states
- **Why:** login, register, checkout and all admin CRUD are forms.
- **Topics:** client vs server validation, 422 field errors, disabled/loading buttons, debouncing, optimistic updates, toasts.
- **Files:** `utils/validation.js`, `useCheckout.js`, `AddProduct.jsx`, `useToast.js`.

### Level 12 — Authentication & authorization
- **Why:** two role systems, guards, token lifecycle.
- **Topics:** Bearer tokens, localStorage persistence, redirect-after-login (`state.from`), route guards, RBAC, rate limiting (429), session expiry (401), OTP flows.
- **Files:** `AuthContext.jsx`, `AdminAuthContext.jsx`, `ProtectedRoute.jsx`, `AdminOnlyRoute.jsx`, auth pages.

### Level 13 — Advanced patterns in this project
- **Guest→auth data merge & idempotency:** `CartContext.syncAfterAuth`, cart signature in `useCheckout`.
- **Startup orchestration:** `startupGate.js` (pub/sub with timeouts).
- **Code splitting & performance:** `lazy()` routes, `requestIdleCallback`, debounce, module-level caches (`menuService`, `useStoreSettings`).
- **Charts:** recharts basics via `SalesChart.jsx`.
- **Cross-cutting events:** `CustomEvent('auth:401')` decoupling axios from React.
- **Data normalization:** mappers (`mapBackendCartItem`, `mapApiProduct`, `extractPagination`).

### Level 14 — Project architecture (after understanding everything)
Layering (page → hook → service → client), when to use context vs local state, duplicated abstractions worth consolidating (six nearly identical admin list hooks; 15 axios instances; `notificationPath()` copied twice), dead code removal, then building your own feature following these conventions.

---

## 16. Glossary of Technical Terms

| Term | Plain-language meaning (as used here) |
|---|---|
| **SPA (Single Page Application)** | One HTML page + JavaScript that swaps "pages" without reloading. This project. |
| **Component** | A reusable React function returning JSX (visible UI). |
| **JSX** | HTML-like syntax inside JavaScript (e.g. `<button onClick={...}>`). |
| **Props** | Read-only values a parent passes to a child component. |
| **State (`useState`)** | Data a component owns; changing it re-renders the UI. |
| **Effect (`useEffect`)** | Code that runs after render (fetch data, timers, listeners). |
| **Hook** | A React function like `useState`/`useEffect`, or a custom one (`useCart`). |
| **Context** | A way to share state with any descendant without passing props down. |
| **Provider** | The component that puts a context's value in the tree (`CartProvider`). |
| **`useRef`** | A mutable box that does **not** trigger re-renders (guards/flags). |
| **Routing / Router** | Maps URL → component (`react-router-dom`). |
| **Guard** | A component that redirects unless a condition holds (`ProtectedRoute`). |
| **Layout** | Persistent chrome (header/footer/sidebar) around routed pages. |
| **`<Outlet/>`** | Placeholder where the matched child route renders inside a layout. |
| **Lazy loading (`React.lazy`)** | Loading a page's code only when its route is visited (separate bundle). |
| **`Suspense`** | Shows a fallback (spinner) while lazy code loads. |
| **Axios** | HTTP client library; `api.get('/v1/cart')` = GET request. |
| **Interceptor** | Axios middleware that runs on every request/response (token header, 401 handling). |
| **Endpoint / API route** | A server URL + method, e.g. `POST /v1/cart`. |
| **Bearer token** | A secret string sent as `Authorization: Bearer ...` to prove identity. |
| **401 / 404 / 422 / 429** | HTTP statuses: unauthorized / not found / validation errors / too many requests. |
| **localStorage / sessionStorage** | Browser key-value storage; localStorage persists forever, sessionStorage dies with the tab. |
| **JSON** | Text format for data; `JSON.parse`/`JSON.stringify` used in `storage.js`. |
| **Optimistic UI** | Updating the UI immediately, then confirming with the server (cart quantity). |
| **Debounce** | Waiting until input pauses before acting (`useDebounce`, 350 ms). |
| **Polling** | Repeatedly asking the server until the answer changes (payment check). |
| **Idempotency** | Ensuring repeated attempts don't create duplicates (cart signature / `placingRef`). |
| **FormData / multipart** | Encoded request body used for file uploads (product images). |
| **Method spoofing** | Sending POST with `_method=PATCH` because some transports only allow GET/POST. |
| **Pagination** | Splitting long lists into pages (`currentPage`, `lastPage`, `total`). |
| **RBAC** | Role-Based Access Control: what each role (staff/admin) may open. |
| **Vite** | Build tool & dev server; `npm run dev`, `npm run build`. |
| **Tailwind CSS** | Styling via utility class names directly in JSX. |
| **Linting (ESLint)** | Automatic code-quality checks (`npm run lint`). |
| **Code splitting** | Producing many small JS chunks instead of one big file (visible in `dist/assets`). |
| **Mapper** | A function converting server data shape → UI data shape (`mapBackendCartItem`). |
| **Pub/Sub (startup gate)** | Components subscribe to a signal (`onContentReady`) that fires later. |
| **Memoization (`useMemo`/`useCallback`)** | Remembering a computed value/function so it isn't recreated every render. |

---

## 17. Beginner-Friendly Project Summary

**What this app is:** a two-in-one React store — a black-and-white fashion shop for customers (`/*`) and a full admin back-office (`/admin/*`) — talking to a Laravel API that is **not** in this repository.

**How it is built:** Vite serves `index.html`; `main.jsx` mounts `App.jsx`; `App` nests four context providers (auth → admin auth → wishlist → cart) and picks one of two route files based on the URL. Routes lazily load pages; pages combine hooks (data) + components (UI); hooks call service files; services call axios; axios adds the token and handles expiry globally.

**The three smartest ideas in the codebase (understand these deeply):**

1. **Dual-mode cart & wishlist with a safe login merge** (`CartContext.jsx`) — guests use localStorage; logging in merges those items into the server cart exactly once, protected by a persisted `cart_merged` flag, in-flight promises, and "GET is the source of truth".
2. **Startup priority gate** (`startupGate.js`) — on refresh, data loads in a deliberate order (menu → cart → wishlist) with timeouts so nothing can hang the UI.
3. **Global 401 → `auth:401` event → redirect** (`createApiClient.js` + `App.jsx`) — one place handles session expiry for every API call in both apps.

**The honest weaknesses (so you learn to spot them):**

- Dead/legacy code: mock data files, the `USE_MOCK` flag, unused components/pages (Appendix B).
- Duplicated abstractions: ~15 axios instances, six near-identical admin list hooks, `notificationPath()` copied twice, two role vocabularies.
- Inconsistent API paths (`/v1/product` vs `/v1/products`; categories outside `/v1/admin`).
- Missing polish: no admin 404 route, dashboard/chart have no error branch, empty `public/images/`.
- `README.md` describes a mock mode that no longer exists.

**What running it looks like:** `npm install` → `npm run dev` → http://localhost:5173 with a reachable Laravel API at `VITE_API_URL` (default `http://127.0.0.1:8000/api`). Without a backend, most pages show their error/empty states — **this is expected**, since mock mode is dead. *(Whether a backend is running in your environment cannot be determined from this repository.)*

**A one-paragraph mental model:** *React renders components into the browser; React Router decides which page component matches the URL; pages fetch data through hooks and services; axios attaches your login token and reacts to expired sessions; contexts keep cart/wishlist/session available everywhere; localStorage remembers guests and sessions across refreshes; and the backend — written in Laravel and living outside this repo — is the source of truth for all real data.*

---

## 18. Questions I Should Be Able to Answer After Studying This Project

**Startup & architecture**
1. Which file is the entry point, and what does `ReactDOM.createRoot` do?
2. Why is `CartProvider` nested *inside* `AuthProvider`?
3. How does the app decide between storefront and admin routes?
4. What is the exact order of data loading when a logged-in user refreshes, and which file enforces it?

**Routing & layout**
5. Why do `/login` and `/register` have no header/footer while `/cart` does?
6. What is the difference between `ProtectedRoute`, `AdminRoute`, and `AdminOnlyRoute`?
7. What happens if a user visits `/doesnotexist`? And `/admin/doesnotexist`?
8. What does `location.state.from` do, and where is it written and read?

**State**
9. Where is the guest cart stored, and what is its localStorage key?
10. What are all the state variables in `AuthContext`, and which ones are derived?
11. How does `useShopFilters` avoid sending a request every time a checkbox is ticked?
12. Why does `useProducts` return an empty array right after filters change?

**API layer**
13. Where does the `Authorization` header get added, and where is the token read from?
14. Trace what happens to every API call when the server replies 401.
15. Why do product updates use POST with `_method=PATCH` instead of PATCH?
16. Name three endpoints used by the cart and their HTTP methods.

**Auth**
17. Why does the customer login reject an admin account, and where in the code?
18. How does the app survive a page refresh while logged in?
19. What happens on HTTP 429 during login?
20. Which endpoints make up the password-reset flow?

**Cart & checkout**
21. Describe the guest cart merge on login, including how double-merging is prevented.
22. Why is the cart *not* cleared immediately when a Bakong payment is started?
23. What is the "cart signature", and which bug does it prevent?
24. Where do shipping/tax numbers come from, and what does `calculateOrderTotals` return before settings load?

**Admin**
25. Which admin pages can a `staff` role open, and which are blocked?
26. How does `SalesChart` get its data — from the dashboard payload or its own request?
27. How are product variant images sent to the backend?
28. What is the toast-via-navigation pattern, and which problem does `replaceState` solve?

**Critique**
29. List at least five dead files in this repository and explain how you verified them.
30. What is outdated in `README.md`?
31. Which three abstractions would you consolidate first if refactoring (without changing behavior)?

---

## Appendix A — Complete API Endpoint List

> All paths are relative to `VITE_API_URL` (default `http://127.0.0.1:8000/api`). These are literal strings taken from the service files. Backend behavior for fields the frontend never reads is **unknown** (backend source not in this repository).

### Auth & profile — `src/services/authService.js`
| Method | Path | Used by |
|---|---|---|
| POST | `/v1/auth/login` | AuthContext + AdminAuthContext |
| POST | `/v1/auth/register` | `AuthContext.register` |
| POST | `/v1/auth/logout` | both logouts |
| POST | `/v1/auth/email/verify` | VerifyEmail |
| POST | `/v1/auth/email/resend-otp` | VerifyEmail resend |
| POST | `/v1/auth/password/forgot` | ForgotPassword |
| POST | `/v1/auth/password/verify-otp` | VerifyResetOtp |
| POST | `/v1/auth/password/reset` | ResetPassword |
| POST | `/v1/auth/password/resend-otp` | VerifyResetOtp resend |
| GET | `/v1/profile` | AuthContext bootstrap, AdminAccount |
| PUT | `/v1/profile` | Profile, AdminAccount |
| POST | `/v1/profile/change-password` | ChangePassword, AdminAccount |

### Storefront content
| Method | Path | Service |
|---|---|---|
| GET | `/v1/category/menu` | `menuService` (module cache + Sale injection) |
| GET | `/v1/home` | `homeService` |
| POST | `/v1/product/list` | `productService` (list / new arrivals / search) |
| POST | `/v1/product/filter` | `productService.getFilters` |
| GET | `/v1/product/{slug}` | `productService.getProduct` (404 → `null`) |

### Reviews — `reviewService.js`
| GET | `/v1/products/{id}/reviews` |
| POST | `/v1/products/{id}/reviews` |
| PATCH | `/v1/reviews/{id}` |
| DELETE | `/v1/reviews/{id}` |

### Cart — `cartService.js`
| GET | `/v1/cart` |
| POST | `/v1/cart` |
| PATCH | `/v1/cart/{id}` |
| DELETE | `/v1/cart/{id}` |
| DELETE | `/v1/cart` |
| POST | `/v1/cart/merge` |

### Wishlist — `wishlistService.js`
| GET | `/v1/wishlist` |
| POST | `/v1/wishlist` |
| DELETE | `/v1/wishlist/{id}` |
| DELETE | `/v1/wishlist/clear` |
| POST | `/v1/wishlist/merge` |

### Orders & payment (customer) — `orderService.js`, `paymentService.js`
| POST | `/v1/order/` | create |
| GET | `/v1/order/` | list |
| GET | `/v1/order/{id}` | detail |
| PATCH | `/v1/order/{id}/cancel` | cancel |
| POST | `/v1/payment/bakong/create` | `{order_id}` |
| POST | `/v1/payment/bakong/check` | `{payment_id}` (polled) |

### Addresses — `addressService.js`
`GET /v1/addresses` · `GET /v1/addresses/{id}` · `POST /v1/addresses` · `PATCH /v1/addresses/{id}` · `DELETE /v1/addresses/{id}` · `PATCH /v1/addresses/{id}/default`

### Settings
| GET | `/v1/settings` | public — used by customer checkout via `useStoreSettings` |
| GET / PUT | `/v1/admin/settings` | admin settings page |

### Notifications — `notificationService.js`
`GET /v1/notifications` · `GET /v1/notifications/unread-count` · `PATCH /v1/notifications/{id}/read` · `PATCH /v1/notifications/read-all` · `DELETE /v1/notifications/{id}`

### Admin
| Area | Endpoints |
|---|---|
| Dashboard | `GET /v1/admin/dashboard` |
| Products | `GET /v1/admin/product`, `GET /v1/admin/product/{id}`, `GET /v1/admin/product/{colors\|sizes\|brands\|categories}`, `POST /v1/admin/product`, `POST /v1/admin/product/{id}` (+`_method=PATCH`), `DELETE /v1/admin/product/{id}` |
| Categories | `GET/POST /v1/category`, `GET/DELETE /v1/category/{id}`, `POST /v1/category/{id}` (+`_method=PATCH`) — **public namespace** |
| Orders | `GET /v1/admin/order`, `GET /v1/admin/order/{id}`, `PATCH /v1/admin/order/{id}/status`, `PATCH /v1/admin/order/{id}/cancel` |
| Customers | `GET /v1/admin/customer`, `GET /v1/admin/customer/{id}`, `PATCH /v1/admin/customer/{id}/status` |
| Inventory | `GET /v1/admin/inventory`, `GET /v1/admin/inventory/low-stock`, `PATCH /v1/admin/inventory/{id}/stock` |
| Suppliers | `GET/POST /v1/admin/supplier`, `GET/PATCH/DELETE /v1/admin/supplier/{id}` |
| Banners | `GET/POST /v1/admin/banner`, `GET/DELETE /v1/admin/banner/{id}`, `POST /v1/admin/banner/{id}` (+`_method=PATCH`), `PATCH /v1/admin/banner/{id}/status` |
| Admin users | `GET/POST /v1/user`, `GET/PATCH/DELETE /v1/user/{id}` |
| Reports (data) | `GET /v1/admin/sale-report/data/{period}`, `.../chart/{period}`, `.../top-products`, `.../product-report`, `.../top-customers`, `.../profit-loss` |
| Reports (PDF) | `GET /v1/admin/sale-report/export/{sales\|profit-loss\|product-report\|top-customers}` (blob + Content-Disposition filename) |

**Legacy/unused service surfaces** (present but not called by reachable code): `userService.js` (`/me`, `/addresses` — no `/v1` prefix), `categoryService.js` (static data, not HTTP).

---

## Appendix B — Dead / Unused Code Found in the Repository

Each entry was verified by searching `src/` for importers of the file (or the exported symbol).

| File / symbol | Status | How it was verified |
|---|---|---|
| `src/services/config.js` (`USE_MOCK`) | Dead | Only its own definition matches a search for `USE_MOCK` / `services/config`; absent from `dist/` bundle. |
| `src/services/admin/adminApi.js` | Dead | No file imports `adminApi`. |
| `src/services/categoryService.js` (customer) | Dead | No importers (only the **admin** `services/admin/categoryService` is imported). |
| `src/services/userService.js` | Dead | No importers; address flows use `addressService`. |
| `src/data/adminMock.js` | Dead | No importers. |
| `src/data/mockData.js` | Dead | No importers; additionally its line 1 imports `'../../data/products'`, which resolves to a **non-existent** root-level `data/` folder — it would break the build if ever imported. |
| `src/data/orders.js`, `src/data/addresses.js` | Dead | No importers. |
| `src/data/products.js` | Effectively dead | Only referenced by the unused `categoryService` and the dead `mockData`. Also references `/images/products/*.svg` while `public/images/` is empty. |
| `src/data/categories.js` | Mostly dead | Used by static `categoryService` (unused) and dead `CategorySection`. |
| `src/pages/admin/reports/Reports.jsx` | Dead | Not in `AdminRoutes.jsx` and not imported; calls `reportService.getSales()`, a method that **does not exist**. |
| `src/pages/customer/shop/Sale.jsx` | Dead | No route and no importers (Sale is handled by `MenuCategory` + injected menu). |
| `src/pages/customer/info/Faq.jsx`, `Shipping.jsx` | Dead | No routes. |
| `src/components/customer/layout/MegaMenu.jsx` | Dead | Not imported by `Header`. |
| `src/components/customer/home/CategorySection.jsx`, `FeaturedProducts.jsx`, `PromoBanner.jsx` | Dead | Not imported by `Home.jsx` (verified by reading the file). |
| `src/components/customer/wishlist/WishlistItem.jsx` | Dead | Wishlist renders inline. |
| `src/components/customer/checkout/CheckoutForm.jsx`, `ShippingForm.jsx`, `PaymentMethod.jsx` | Dead | Superseded by the `useCheckout`-driven `Checkout.jsx` (only `CheckoutForm` imports `ShippingForm`, and neither is imported by a page). |
| `src/components/customer/product/Rating.jsx` | Dead | Not used by `ProductReviews`. |
| `src/utils/validation.js → validateCheckout` | Dead | `useCheckout` implements its own `validate()`. |
| `src/components/admin/layout/Breadcrumbs.jsx` | Inert | Rendered, but `AdminLayout.crumbs` defaults to `[]` and no route supplies items. |
| `reportService.getDashboardStats`, `getOrdersSummary` | Dead stubs | Return hardcoded zeros; not called. |

**Behavioral quirks that are *not* dead code but worth knowing:**

| Quirk | Evidence |
|---|---|
| `productService.getRelated()` returns `[]` | `productService.js:141-143` — so `RelatedProducts` never shows products. |
| `product.discount` never defined | `ProductDetails.jsx:24,60` reads it; no mapper sets it → "Save undefined%" badge possible. |
| MiniCart hard-codes shipping $50 threshold / $5.99 fee | `MiniCart.jsx:10-11`, while Cart/Checkout use `/v1/settings`. AnnouncementBar also hard-codes "$50". |
| `mapApiProductList` always sets `isNew: false` | No "New" badge from list data; `brand/categorySlug/gender` are null. |
| `OrderSummary` links with numeric id as slug | `OrderSummary.jsx:19` → `to={`/${item.id}`}` though the route expects a slug. |
| Double-prefixed reset keys | `khshop_khshop_reset_email` / `_otp`. |
| Two `useProducts` hooks | Customer `hooks/useProducts.js` vs admin `hooks/useAdminProducts.js` (also exports `useProducts`). |
| Two `orderService` files | `services/orderService.js` (customer) vs `services/admin/orderService.js` (used by `useOrders`). |
| `Toast` styling is success-only | Error paths reuse the green `CheckCircle` card. |

---

## Appendix C — Limits of This Analysis

What **could not** be fully determined, and why:

1. **Backend behavior and database structure.** The Laravel API source is not in this repository. Endpoint *paths*, HTTP *methods* and the *response fields the frontend reads* are documented from frontend code; everything else (validation rules, DB tables, business logic, real authorization enforcement) is **unknown**.
2. **`.env` values.** Variable names (`VITE_API_URL`, `VITE_USE_MOCK`) are documented; values were deliberately not printed (rule: never expose secrets). Note `VITE_USE_MOCK` has no runtime effect regardless (Appendix B).
3. **Whether a backend is currently running / how the app is deployed.** Not determinable from the frontend repo. The `.blocked-spa-paths-backup/` folder suggests an Apache-style SPA deployment problem was fixed, but the server config is not present.
4. **Where production images come from.** `public/images/` is empty and many `/images/...` references would 404; whether a deployment step supplies them is unknown.
5. **Intent behind design choices** (e.g. the inverted role checks in the two login contexts, the dual role vocabularies) — the code is clear, but the *reason* can only be confirmed with the authors.
6. **Tests.** No `*.test.*` / `*.spec.*` files exist anywhere in the project, so no test-based verification of behavior was possible; all statements here come from reading the implementation.
7. **Runtime-only behavior.** Network payloads were not captured by running the app (no commands were executed against the running system); endpoint usage is as written in source.
8. **Working tree state.** Analysis reflects the working tree on 2026-10-27, which contained uncommitted modifications (e.g. `CartItem.jsx`, `Checkout.jsx`, `useStoreSettings.js` and others modified but not committed as of the last commit `205ba2d "update v2 demo"`).











