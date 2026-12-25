# 🛒 E-Commerce Product Inventory & Access Control API Test Suite

<!-- Replace <you> with your GitHub username after pushing -->
![API Tests](https://github.com/jerin060/ecommerce-inventory-api-tests/actions/workflows/api-tests.yml/badge.svg)
![Postman](https://img.shields.io/badge/Postman-collection%20v2.1-FF6C37?logo=postman&logoColor=white)
![Newman](https://img.shields.io/badge/Newman-6.x-orange)
![Node](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=node.js&logoColor=white)
![OWASP](https://img.shields.io/badge/OWASP%20API1-BOLA%20tested-black)

An end-to-end **API test automation** project for an online shop's product-inventory backend, hosted on [ReqRes](https://reqres.in) (persistent collections, role-scoped API keys, per-customer sessions).

The focus goes beyond "does CRUD work?" to whether **every caller can do only what they're allowed to do**: store admin, read-only storefront, individual customers and attackers.

| **51** test cases | **~260** assertions | **8** test areas | **4** caller roles tested |
|:---:|:---:|:---:|:---:|

---

## ✨ Highlights

- **Full product lifecycle**: create → read → paginate → search → filter → sort → PATCH (merge) → PUT (replace) → delete → 404
- **Role-based access control (RBAC)**: manage key vs public (read-only) key vs no/invalid key, with a data-integrity check after every rejected write
- **OWASP API1: Broken Object Level Authorization**: two real customer sessions; customer B attacks customer A's wishlist by ID (read / update / delete) and must be denied
- **Contract testing**: JSON Schema validation of products, lists, sessions, app users and error bodies
- **Business invariants**: `in_stock ⇔ stock_qty > 0`, out-of-stock report, 2-decimal money precision
- **Data-driven**: bulk catalogue import from CSV (unicode, zero stock, min/max price, long names)
- **Self-cleaning and collision-free**: unique `runId` per run, teardown that skips gracefully, revoked-session check
- **Global quality gates** on every response: no 5xx, response-time SLA, JSON content type
- **CI/CD**: GitHub Actions runs a 2-request smoke test on every push and the full live regression nightly, publishing JUnit checks and an HTML report

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Design
      P[Postman<br/>requests + JS test scripts]
    end
    subgraph Repo[Git repository]
      C[(collection.json)]
      E[(environments)]
      D[(products.csv)]
    end
    subgraph Run
      N[Newman CLI<br/>scripts/run-tests.js]
    end
    API[(reqres.in<br/>inventory & wishlists)]
    R[[HTML + JUnit reports]]
    GH[GitHub Actions<br/>push: smoke · nightly: full]

    P -- export --> C
    C --> N
    E --> N
    D --> N
    N --> API
    N --> R
    GH --> N
```

## 🔐 Access-control model under test

| Actor | Credential | Products | Customer wishlists |
|---|---|---|---|
| Store admin | `x-api-key: pro_…` | ✅ full CRUD | creates/removes customers & sessions |
| Storefront | `x-api-key: pub_…` | ✅ read · ❌ write | ❌ cannot see them |
| Customer A / B | `Bearer <session>` | — | ✅ own items only · ❌ other customer's items |
| Attacker | none / invalid / forged | ❌ 401 | ❌ 401 |

## 🧪 Test coverage

| Folder | Cases | What it proves |
|---|:---:|---|
| 00 · Setup & Smoke | 2 | Project reachable, collections exist, fresh test data generated |
| 01 · Product CRUD | 9 | Lifecycle, pagination maths, search, `data_contains` filter, sort order, PATCH vs PUT semantics, persistence |
| 02 · Business Rules | 3 | Stock/availability invariant, out-of-stock report, price precision |
| 03 · API Keys (RBAC) | 7 | 401 without/invalid key, public key read-only, no side effects from rejected writes |
| 04 · Customer Isolation | 15 | Sessions, `/app/me`, ownership, BOLA read/update/delete, public key can't see customer data, forged tokens |
| 05 · Validation | 6 | Missing envelope, wrong types, malformed JSON, 404s, page-size boundary (101) |
| 06 · Data-Driven | 3 × N rows | Bulk import from `data/products.csv` |
| 07 · Teardown | 6 | Cleanup, deleted product returns 404, deleted customer's session is revoked |

📄 Full detail: [Test Plan](docs/TEST_PLAN.md) · [Test Cases & Traceability](docs/TEST_CASES.md)

## 🚀 Quick start

```bash
git clone https://github.com/<you>/ecommerce-inventory-api-tests.git
cd ecommerce-inventory-api-tests
npm install

cp .env.example .env     # add your ReqRes keys (Windows: Copy-Item .env.example .env)

npm run test:smoke       # 2 requests: verify keys + collections
npm run test:crud        # ~16 requests: product lifecycle + business rules
npm run test:access      # ~43 requests: API-key roles + customer isolation (BOLA)
npm run test:validation  # ~19 requests: negative and boundary tests
npm run test:data        # ~18 requests: bulk import from products.csv (6 rows)
npm test                 # ~52 requests: the full suite
```

> ReqRes's free plan allows 250 requests a day. Run the smaller groups while developing and the full suite only a few times a day.

Reports are written to `reports/` (`*-report-*.html` and `*-junit.xml`). If your Postman plan does not let you attach a data file in the Runner, that is fine: Newman reads the CSV from the command line (`npm run test:data`), and without a file the Postman Runner uses one built-in default row.

**In Postman:** import `collections/*.json` and `environments/reqres.template.postman_environment.json`, paste your keys into *Current value*, select the environment and click **Run collection**.

New to this? Follow the **[Step-by-Step Guide](docs/STEP_BY_STEP_GUIDE.md)**, which covers everything from creating the ReqRes account to the CI badge.

## 📁 Project structure

```
├── collections/   ecommerce-inventory-access-control.postman_collection.json
├── environments/  reqres.template.postman_environment.json
├── data/          products.csv (data-driven rows)
├── scripts/       run-tests.js (cross-platform Newman runner)
├── docs/          TEST_PLAN · TEST_CASES · STEP_BY_STEP_GUIDE · BUG_REPORT_TEMPLATE · TEST_SUMMARY_REPORT
├── reports/       generated HTML + JUnit (git-ignored)
└── .github/workflows/api-tests.yml
```

## 📊 Results

<!-- After your first live run, add screenshots to docs/images/ and uncomment:
![Newman CLI](docs/images/newman-cli.png)
![HTML report](docs/images/htmlextra-report.png)
![Postman runner](docs/images/postman-runner.png)
-->

| Run | Requests | Assertions | Failed |
|---|:---:|:---:|:---:|
| Live reqres.in (`npm test`) | _fill in_ | _fill in_ | _fill in_ |

See the [Test Summary Report](docs/TEST_SUMMARY_REPORT.md).

## 🧠 Design decisions

- **Why folder groups (`test:crud`, `test:access`, …)?** ReqRes's free plan allows 250 requests a day and a full run is about 52. Folder groups let me build and debug one area at a time without using up the quota. Each group includes folder 00 (it creates the test data) and folder 07 (it cleans up).
- **Why `oneOf([401, 403])` in some places?** Both are correct ways to reject a credential that lacks permission. The test checks the security outcome (access denied, nothing changed) rather than the provider's choice between the two codes.
- **Why delete everything?** The free plan has 100 records and 10 app users, and leftover data makes later runs non-deterministic.
- **Secrets:** Postman *current values*, a git-ignored `.env`, GitHub Secrets, and `skipSensitiveData` in HTML reports.

## 🛠️ Tech stack

Postman · JavaScript (Chai/BDD assertions, JSON Schema/Ajv) · Newman 6 · newman-reporter-htmlextra · Node.js · GitHub Actions · ReqRes

## 👤 Author

**Your Name**, QA / API Test Automation Engineer · [LinkedIn](#) · [Email](#)

_Licensed under MIT._
