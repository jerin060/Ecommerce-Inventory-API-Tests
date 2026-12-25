# Test Cases & Traceability Matrix

> Generated from the Postman collection, so this table always matches the executable tests.
> **Priority:** P1 = release-blocking (smoke, core CRUD, all access control) · P2 = major.
> **Req** links each case to a requirement in [TEST_PLAN.md](TEST_PLAN.md#4-requirements-in-scope).

## 00 · Setup & Smoke

Generates fresh, unique test data for this run and verifies that the ReqRes project is reachable and both collections exist. If this folder fails, nothing else is meaningful.

| ID | Title | Method | Endpoint | Actor | Expected result | Pri | Req |
|---|---|---|---|---|---|---|---|
| TC-001 | Inventory collection exists | `GET` | `/api/collections/{{collectionSlug}}` | Admin (manage key) | 200 OK, `data.slug` equals `{{collectionSlug}}`. | P1 | REQ-01 |
| TC-002 | Wishlists collection exists | `GET` | `/api/collections/{{wishlistSlug}}` | Admin (manage key) | 200 OK, `data.slug` equals `{{wishlistSlug}}`. | P1 | REQ-01 |

## 01 · Product CRUD (Admin · manage key)

Full create → read → list → search → filter → sort → patch → put lifecycle of a product, authenticated with the **manage key** (store admin). Requests chain through `{{productId}}`.

| ID | Title | Method | Endpoint | Actor | Expected result | Pri | Req |
|---|---|---|---|---|---|---|---|
| TC-101 | Create product | `POST` | `/api/collections/{{collectionSlug}}/records` | Admin (manage key) | 201 Created; body matches product schema; every sent field is persisted with the right type; server generates `id` and timestamps. | P1 | REQ-02 |
| TC-102 | Get product by ID | `GET` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 200 OK; same id; SKU, name, price and stock equal the values that were created. | P1 | REQ-02 |
| TC-103 | List products (pagination) | `GET` | `/api/collections/{{collectionSlug}}/records?page=1&limit=5` | Admin (manage key) | 200 OK; list schema valid; ≤ 5 items; `meta.page`=1, `meta.limit`=5; `meta.pages` = ceil(total / limit). | P1 | REQ-02 |
| TC-104 | Search product by SKU | `GET` | `/api/collections/{{collectionSlug}}/records?search={{sku}}` | Admin (manage key) | 200 OK; result contains `{{productId}}`; every hit contains the SKU (case-insensitive). | P1 | REQ-02 |
| TC-105 | Filter products by category (data_contains) | `GET` | `/api/collections/{{collectionSlug}}/records?data_contains={"category":"{{category}}"}` | Admin (manage key) | 200 OK; ≥ 1 result; every result has `data.category` = `{{category}}`. | P1 | REQ-02 |
| TC-106 | Sort products newest first | `GET` | `/api/collections/{{collectionSlug}}/records?order=desc&limit=10` | Admin (manage key) | 200 OK; `created_at` values are in non-increasing order. | P1 | REQ-02 |
| TC-107 | Restock product (PATCH merge) | `PATCH` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 200 OK; `stock_qty` increased by 25; all other fields (name, price, sku) unchanged — PATCH merges, it does not replace. | P1 | REQ-02 |
| TC-108 | Replace product (PUT) | `PUT` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 200 OK; new name/price applied; `description` and `tags` are REMOVED (PUT replaces the whole record). | P1 | REQ-02 |
| TC-109 | Verify update persisted | `GET` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 200 OK; price 249.5; name ends with "(v2)"; no `description`. | P1 | REQ-02 |

## 02 · Inventory Business Rules

E-commerce rules on top of CRUD: stock/availability consistency, out-of-stock reporting and money precision.

| ID | Title | Method | Endpoint | Actor | Expected result | Pri | Req |
|---|---|---|---|---|---|---|---|
| TC-201 | Mark product out of stock | `PATCH` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 200 OK; business invariant holds: `in_stock === (stock_qty > 0)`. | P2 | REQ-03 |
| TC-202 | Out-of-stock report | `GET` | `/api/collections/{{collectionSlug}}/records?data_contains={"in_stock":false}&limit=100` | Admin (manage key) | 200 OK; contains `{{productId}}`; every item has `in_stock` false. | P2 | REQ-03 |
| TC-203 | Price keeps 2-decimal precision | `PATCH` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 200 OK; `price` is exactly 19.99 and has at most 2 decimals. | P2 | REQ-03 |

## 03 · Access Control · API Keys (RBAC)

Role matrix: **manage key** = admin (read + write), **public key** = storefront (read-only), **no / invalid key** = rejected. Ends with a data-integrity check proving that rejected writes changed nothing.

| ID | Title | Method | Endpoint | Actor | Expected result | Pri | Req |
|---|---|---|---|---|---|---|---|
| TC-301 | Reject request without API key | `GET` | `/api/collections/{{collectionSlug}}/records` | Anonymous | 401 Unauthorized with an error body. | P1 | REQ-04 |
| TC-302 | Reject invalid API key | `GET` | `/api/collections/{{collectionSlug}}/records` | Attacker (invalid key) | 401 or 403; error body; no data. | P1 | REQ-04 |
| TC-303 | Public key can READ a product | `GET` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Storefront (public key) | 200 OK; same product returned. | P1 | REQ-04 |
| TC-304 | Public key cannot CREATE | `POST` | `/api/collections/{{collectionSlug}}/records` | Storefront (public key) | 401 or 403; nothing is created. | P1 | REQ-04 |
| TC-305 | Public key cannot UPDATE | `PATCH` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Storefront (public key) | 401 or 403. | P1 | REQ-04 |
| TC-306 | Public key cannot DELETE | `DELETE` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Storefront (public key) | 401 or 403. | P1 | REQ-04 |
| TC-307 | Data integrity after rejected writes | `GET` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 200 OK; product still exists; price still 19.99; no HACK record exists. | P1 | REQ-04 |

## 04 · Access Control · Customer Isolation

Two customers (app users A and B) each get a session token. Proves **horizontal privilege isolation (OWASP API1 – BOLA)**: B can never read, change or delete A's wishlist item, and the public key never sees customer data.

| ID | Title | Method | Endpoint | Actor | Expected result | Pri | Req |
|---|---|---|---|---|---|---|---|
| TC-401 | Create customer A | `POST` | `/api/app-users` | Admin (manage key) | 200/201; app-user schema; email echoed. | P1 | REQ-05 |
| TC-402 | Create customer B | `POST` | `/api/app-users` | Admin (manage key) | 200/201; distinct id from customer A. | P1 | REQ-05 |
| TC-403 | Start session for customer A | `POST` | `/api/app-users/{{customerAId}}/sessions/simulate` | Admin (manage key) | 200 OK; `session_token` present; `expires_at` in the future. | P1 | REQ-05 |
| TC-404 | Start session for customer B | `POST` | `/api/app-users/{{customerBId}}/sessions/simulate` | Admin (manage key) | 200 OK; token differs from A's token. | P1 | REQ-05 |
| TC-405 | Customer A sees own profile | `GET` | `/app/me` | Customer A (session) | 200 OK; profile contains A's e-mail and not B's. | P1 | REQ-05 |
| TC-406 | Customer A adds product to wishlist | `POST` | `/app/collections/{{wishlistSlug}}/records` | Customer A (session) | 201 Created; wishlist schema; record owned by A (`app_user_id` = A). | P1 | REQ-05 |
| TC-407 | Customer A lists own wishlist | `GET` | `/app/collections/{{wishlistSlug}}/records` | Customer A (session) | 200 OK; contains `{{wishlistItemId}}`; every record belongs to A. | P1 | REQ-05 |
| TC-408 | Customer B cannot see A's wishlist | `GET` | `/app/collections/{{wishlistSlug}}/records` | Customer B (session) | 200 OK; A's item is NOT in the list; nothing belongs to A. | P1 | REQ-05 |
| TC-409 | BOLA: B cannot READ A's item by ID | `GET` | `/app/collections/{{wishlistSlug}}/records/{{wishlistItemId}}` | Customer B (session) | 403 or 404; A's data not in the body. | P1 | REQ-05 |
| TC-410 | BOLA: B cannot MODIFY A's item | `PATCH` | `/app/collections/{{wishlistSlug}}/records/{{wishlistItemId}}` | Customer B (session) | 403 or 404. | P1 | REQ-05 |
| TC-411 | BOLA: B cannot DELETE A's item | `DELETE` | `/app/collections/{{wishlistSlug}}/records/{{wishlistItemId}}` | Customer B (session) | 403 or 404. | P1 | REQ-05 |
| TC-412 | A's item is intact after attacks | `GET` | `/app/collections/{{wishlistSlug}}/records/{{wishlistItemId}}` | Customer A (session) | 200 OK; quantity still 2; note unchanged. | P1 | REQ-05 |
| TC-413 | Public key cannot see customer data | `GET` | `/api/collections/{{wishlistSlug}}/records?limit=100` | Storefront (public key) | 200 OK; A's private item is NOT returned (public key never sees app-user records). | P1 | REQ-05 |
| TC-414 | Session endpoint requires a token | `GET` | `/app/me` | Anonymous | 401 Unauthorized; error body. | P1 | REQ-05 |
| TC-415 | Forged bearer token is rejected | `GET` | `/app/me` | Attacker (forged token) | 401 Unauthorized. | P1 | REQ-05 |

## 05 · Input Validation & Error Handling

Negative and boundary tests: malformed payloads, wrong types, unknown resources, pagination limits.

| ID | Title | Method | Endpoint | Actor | Expected result | Pri | Req |
|---|---|---|---|---|---|---|---|
| TC-501 | Reject body without "data" wrapper | `POST` | `/api/collections/{{collectionSlug}}/records` | Admin (manage key) | 400 Bad Request; error body. | P2 | REQ-06 |
| TC-502 | Reject non-object "data" | `PATCH` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 400 Bad Request. | P2 | REQ-06 |
| TC-503 | Reject malformed JSON | `POST` | `/api/collections/{{collectionSlug}}/records` | Admin (manage key) | 400 Bad Request — never 500. | P2 | REQ-06 |
| TC-504 | Unknown product ID returns 404 | `GET` | `/api/collections/{{collectionSlug}}/records/00000000-0000-4000-8000-000000000000` | Admin (manage key) | 404 Not Found; error body. | P2 | REQ-06 |
| TC-505 | Unknown collection returns 404 | `GET` | `/api/collections/does-not-exist-{{runId}}/records` | Admin (manage key) | 404 Not Found. | P2 | REQ-06 |
| TC-506 | Page size above maximum (limit=101) | `GET` | `/api/collections/{{collectionSlug}}/records?limit=101` | Admin (manage key) | Either 400 (rejected) or 200 with the page clamped to ≤ 100 items. Never more than 100. | P2 | REQ-06 |

## 06 · Data-Driven · Bulk Catalogue Import

Runs once per row of `data/products.csv` when started with `npm run test:data` (Newman `-d`). Without a data file it uses one built-in default row, so the full suite still works.

| ID | Title | Method | Endpoint | Actor | Expected result | Pri | Req |
|---|---|---|---|---|---|---|---|
| TC-601 | Import product from data row | `POST` | `/api/collections/{{collectionSlug}}/records` | Admin (manage key) | 201 Created; persisted data equals the row. | P2 | REQ-07 |
| TC-602 | Verify imported product | `GET` | `/api/collections/{{collectionSlug}}/records/{{bulkProductId}}` | Admin (manage key) | 200 OK; SKU and availability rule correct. | P2 | REQ-07 |
| TC-603 | Clean up imported product | `DELETE` | `/api/collections/{{collectionSlug}}/records/{{bulkProductId}}` | Admin (manage key) | 204 No Content. | P2 | REQ-07 |

## 07 · Teardown

Deletes everything this run created (wishlist item, product, both customers) and proves deletion. Keeps the free plan within its 100-record / 10-app-user limits.

| ID | Title | Method | Endpoint | Actor | Expected result | Pri | Req |
|---|---|---|---|---|---|---|---|
| TC-701 | Customer A removes own wishlist item | `DELETE` | `/app/collections/{{wishlistSlug}}/records/{{wishlistItemId}}` | Customer A (session) | 204 No Content. | P2 | REQ-08 |
| TC-702 | Delete product | `DELETE` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 204 No Content; empty body. | P2 | REQ-08 |
| TC-703 | Deleted product returns 404 | `GET` | `/api/collections/{{collectionSlug}}/records/{{productId}}` | Admin (manage key) | 404 Not Found. | P2 | REQ-08 |
| TC-704 | Delete customer A | `DELETE` | `/api/app-users/{{customerAId}}` | Admin (manage key) | 200 or 204. | P2 | REQ-08 |
| TC-705 | Delete customer B | `DELETE` | `/api/app-users/{{customerBId}}` | Admin (manage key) | 200 or 204. | P2 | REQ-08 |
| TC-706 | Revoked customer session is rejected | `GET` | `/app/me` | Customer A (session) | 401 (or 403/404). A deleted user must not keep access. | P2 | REQ-08 |

**Total: 51 test cases** (33 P1, 18 P2), plus a background verification request inside TC-307 and 3 global assertions applied to every response.
