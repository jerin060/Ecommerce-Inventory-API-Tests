# Test Plan — E-Commerce Product Inventory & Access Control API

| | |
|---|---|
| **Document ID** | TP-ECOM-INV-001 |
| **Version** | 1.0 |
| **Author** | _Your Name_ — QA Engineer |
| **Date** | December 2026 |
| **System under test** | ReqRes project API (`https://reqres.in`) configured as an e-commerce inventory backend |
| **Status** | Approved for execution |

---

## 1. Introduction

### 1.1 Purpose
This plan defines the scope, approach, resources and schedule for testing the REST API of an e-commerce **product inventory** service and its **access-control model**. It is the reference for what is tested, how, by whom and what "done" means.

### 1.2 Background
The backend is modelled on **ReqRes**, a hosted API platform that provides persistent JSON collections, role-scoped API keys and per-user (app-user) sessions. Two collections make up the domain:

| Collection | Represents | Owner |
|---|---|---|
| `inventory` | Product catalogue (SKU, name, category, price, stock, availability) | Store (admin) |
| `wishlists` | Items a customer saves for later | Individual customer |

### 1.3 Actors and roles

| Actor | Credential | Allowed |
|---|---|---|
| **Store admin** | Manage key `pro_…` in `x-api-key` | Full CRUD on catalogue; manage customers |
| **Storefront** (website) | Public key `pub_…` in `x-api-key` | Read catalogue only; never customer data |
| **Customer** | Session token in `Authorization: Bearer` | CRUD on **own** wishlist records only |
| **Anonymous / attacker** | None, invalid key, or forged token | Nothing |

---

## 2. Test Items
- Collections metadata: `GET /api/collections/{slug}`
- Records: `GET | POST /api/collections/{slug}/records`, `GET | PUT | PATCH | DELETE /api/collections/{slug}/records/{id}`
- Query features: `page`, `limit`, `search`, `data_contains`, `order`
- App users: `POST /api/app-users`, `DELETE /api/app-users/{id}`, `POST /api/app-users/{id}/sessions/simulate`
- Customer scope: `GET /app/me`, CRUD on `/app/collections/{slug}/records[/{id}]`

## 3. Features Not Tested (Out of Scope)

| Item | Reason |
|---|---|
| Legacy demo endpoints (`/api/users`, `/api/login`) | Return static fixtures and do not persist data; not part of the product domain |
| E-mail magic-link login (`/api/app-users/login`, `/verify`) | Needs a real inbox; replaced by the documented simulated-session endpoint |
| Load / stress testing | Free plan allows 250 requests/day; would breach the provider's terms |
| Custom endpoints, Agent Sandbox | Paid-plan features |
| ReqRes dashboard UI | This is an API test project |
| Server-side schema enforcement | Custom schemas are a paid feature; type checks are done on the client side via JSON Schema |

## 4. Requirements in Scope

| Req | Requirement | Test cases |
|---|---|---|
| **REQ-01** | The service is reachable and both collections exist | TC-001 – TC-002 |
| **REQ-02** | Admin can create, read, list, search, filter, sort, partially update (PATCH = merge) and replace (PUT = replace) products | TC-101 – TC-109 |
| **REQ-03** | Inventory rules: `in_stock` ⇔ `stock_qty > 0`; out-of-stock report; prices keep 2-decimal precision | TC-201 – TC-203 |
| **REQ-04** | Role-based access: no key / invalid key rejected; public key is read-only; rejected writes change nothing | TC-301 – TC-307 |
| **REQ-05** | Customer isolation: a customer can only see and change their own records (OWASP API1 — BOLA); project keys never expose customer data; session required | TC-401 – TC-415 |
| **REQ-06** | Invalid input is rejected with 4xx (never 5xx); unknown resources return 404; page size capped at 100 | TC-501 – TC-506 |
| **REQ-07** | Bulk catalogue import works for varied data (unicode, zero stock, min/max price, long names) | TC-601 – TC-603 × 6 rows |
| **REQ-08** | All test data is removed; deleted resources and revoked sessions stop working | TC-701 – TC-706 |

Full step-level detail: **[TEST_CASES.md](TEST_CASES.md)**.

## 5. Test Approach

### 5.1 Test levels and types

| Type | How it is covered |
|---|---|
| **Smoke** | Folder 00 — run first; if it fails, the run is invalid |
| **Functional / CRUD** | Folder 01 — chained requests share `{{productId}}` |
| **Business rules** | Folder 02 — invariants asserted on every relevant response |
| **Security — authentication** | TC-301, TC-302, TC-414, TC-415, TC-706 |
| **Security — authorisation (RBAC)** | TC-303 – TC-307 |
| **Security — object-level authorisation (BOLA)** | TC-408 – TC-413 |
| **Contract / schema** | JSON Schema validation (stored as collection variables) on every success response and error body |
| **Negative & boundary** | Folder 05 — boundary value analysis on `limit` (100/101) |
| **Data-driven** | Folder 06 + `data/products.csv` (equivalence classes & edge values) |
| **Non-functional (light)** | Global assertion: every response < `maxResponseTimeMs` (3 s live) and never 5xx |
| **Regression** | Full suite nightly in CI |

### 5.2 Test design techniques
- **Equivalence partitioning** — valid / invalid credentials; in-stock / out-of-stock products.
- **Boundary value analysis** — `limit` 100 vs 101; price 0.01; stock 0 vs 1.
- **State transition** — product: created → restocked → replaced → sold out → deleted → 404. Session: active → user deleted → rejected.
- **Role/permission matrix** — every role × every operation (see §1.3).
- **Error guessing** — malformed JSON, missing envelope, wrong types, forged tokens.

### 5.3 Test data strategy
- **Unique per run:** collection pre-request generates a `runId`; SKU, category and customer e-mails include it, so runs never collide and filters are deterministic.
- **Self-cleaning:** every record and customer created is deleted in Folder 07 (or TC-603 for bulk). Teardown steps skip themselves if the resource was never created.
- **Secrets:** API keys live only in a git-ignored `.env` file / Postman *current value* / GitHub Secrets. The HTML report is configured not to write them out.

### 5.4 Automation framework
Postman collection (v2.1) → Newman CLI (Node.js) → `htmlextra` HTML report + JUnit XML → GitHub Actions. Folder groups (`npm run test:crud`, `test:access`, `test:validation`) let each area be built and run on its own without using up the daily request quota.

## 6. Entry and Exit Criteria

**Entry criteria**
1. ReqRes project created; `inventory` and `wishlists` collections exist.
2. Manage and public keys available in the environment.
3. Smoke folder (TC-001, TC-002) passes.
4. Daily request quota remaining ≥ 60.

**Exit criteria**
1. 100 % of planned test cases executed.
2. 100 % of **P1** cases pass; ≥ 95 % of P2 cases pass.
3. No open Critical/High defects. Medium/Low defects documented with workarounds.
4. All test data removed (Folder 07 green).
5. Test Summary Report published.

**Suspension / resumption**
- Suspend if smoke fails, the API returns 5xx on > 10 % of requests, or the quota is exhausted (HTTP 429).
- Resume after the cause is fixed or the quota resets (00:00 UTC = 06:00 Asia/Dhaka).

## 7. Environments & Tools

| Item | Detail |
|---|---|
| API | `https://reqres.in` (header `X-Reqres-Env: prod`) |
| Dashboard | `https://app.reqres.in` |
| Manual & scripting | Postman desktop app (latest) |
| CLI runner | Newman 6 · Node.js ≥ 18 (CI uses Node 20) |
| Reporting | newman-reporter-htmlextra, JUnit XML |
| CI | GitHub Actions — 2-request smoke test on every push/PR; full live regression nightly + on demand |
| Version control | Git + GitHub |

## 8. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Free plan limit (250 requests/day) | Runs blocked with 429 | One run ≈ 52 requests; full live CI only nightly; smoke test on push; develop one folder group at a time |
| Free plan limits (100 records, 10 app users) | Creates fail | Every run cleans up; unique data per run |
| Third-party API behaviour changes | False failures | Contract documented from `reqres.in/openapi.json`; deviations logged as findings, assertions reviewed |
| Network latency / CI runners | Flaky response-time checks | Threshold set per environment (`maxResponseTimeMs`), 250 ms delay between requests |
| Keys leaked in git or reports | Security incident | `.env` git-ignored, GitHub Secrets, `skipSensitiveData` in reports |
| Test data left after aborted run | Quota pollution | Teardown skips gracefully; unique `runId` tags; logs header `X-Test-Run-Id` |

## 9. Deliverables
1. This test plan
2. Test cases & traceability matrix (`TEST_CASES.md`)
3. Postman collection + environments (`collections/`, `environments/`)
4. Test data (`data/products.csv`)
5. Newman runner with folder groups (`scripts/`)
6. CI pipeline (`.github/workflows/api-tests.yml`)
7. HTML + JUnit execution reports (`reports/`)
8. Defect reports (`BUG_REPORT_TEMPLATE.md`) and Test Summary Report (`TEST_SUMMARY_REPORT.md`)

## 10. Schedule

| Phase | Activity | Effort |
|---|---|---|
| 1 | Requirement analysis, read API contract | 0.5 day |
| 2 | Test plan & test case design | 1 day |
| 3 | ReqRes project & collections setup | 0.25 day |
| 4 | Postman requests and scripts | 1.5 days |
| 5 | Newman, reporting, CI | 0.5 day |
| 6 | Execution, defect logging, summary report | 0.5 day |

## 11. Roles & Responsibilities

| Role | Responsibility |
|---|---|
| QA Engineer (author) | Plan, design, automate, execute, report |
| Reviewer / mentor | Review plan and test cases, approve exit |

## 12. Approval

| Name | Role | Signature | Date |
|---|---|---|---|
| | QA Engineer | | |
| | Reviewer | | |
