# E-Commerce Product Inventory & Access Control API Test Suite

![API Tests](https://github.com/jerin060/ecommerce-inventory-api-tests/actions/workflows/api-tests.yml/badge.svg)
![Postman](https://img.shields.io/badge/Postman-collection%20v2.1-FF6C37?logo=postman&logoColor=white)
![Newman](https://img.shields.io/badge/Newman-6.x-orange)
![Node](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=node.js&logoColor=white)


API tests for an online shop's product inventory, using **Postman**, **Newman** and **GitHub Actions** against the [ReqRes](https://reqres.in) API.

The tests check two things:
1. Product management works (create, read, search, update, delete).
2. Every user can do only what they are allowed to do (admin, storefront, customers, attackers).

**51 test cases · 8 folders**

## Test report

- **[Test Report (Google Sheet)](https://docs.google.com/spreadsheets/d/16jYcNkCf1PJ5b-QUVAuSoyKFWWCdqcBy255LblQFsX0/edit?usp=sharing)**: test summary, test plan, test cases and bug reports.

## What is tested

| Area | What is checked |
|---|---|
| Product CRUD | Create, get, list with pages, search, filter, sort, PATCH (merge), PUT (replace), delete |
| Business rules | `in_stock` matches `stock_qty > 0`, out-of-stock list, price keeps 2 decimals |
| API key access | No key or wrong key is rejected. Public key can read but not write |
| Customer isolation | Customer B cannot read, change or delete Customer A's wishlist (OWASP API1, BOLA) |
| Input validation | Bad JSON, missing `data`, wrong IDs return 4xx. Page size above 100 is limited |
| Data-driven | Bulk product import from `data/products.csv` |
| Cleanup | All test data is deleted. Deleted users lose access |


## How it works

```mermaid
flowchart LR
    PM["Postman app<br/>write requests + test scripts"] -. "export JSON" .-> COL

    subgraph REPO["Repository files"]
        COL["collections/<br/>ecommerce-inventory-access-control<br/>.postman_collection.json"]
        ENVF["environments/<br/>reqres.template<br/>.postman_environment.json"]
        CSV["data/products.csv"]
    end

    KEYS[".env (local, git-ignored)<br/>or GitHub Secrets<br/>REQRES_MANAGE_KEY · REQRES_PUBLIC_KEY"]
    CMD["npm run test:smoke · test:crud<br/>test:access · test:validation<br/>test:data · test"]
    RUN["scripts/run-tests.js<br/>picks the folders to run"]
    NEW["Newman"]
    API[("reqres.in<br/>inventory + wishlists<br/>+ app users")]
    REP["reports/ (git-ignored)<br/>HTML report + JUnit XML"]
    EXIT{"Exit code<br/>0 = pass · 1 = fail"}

    CMD --> RUN
    KEYS -- "keys injected at run time" --> RUN
    COL --> RUN
    ENVF --> RUN
    CSV -. "test:data only" .-> RUN
    RUN --> NEW
    NEW -- "HTTP requests" --> API
    API -- "responses" --> NEW
    NEW --> REP
    NEW --> EXIT

    subgraph CI["GitHub Actions (.github/workflows/api-tests.yml)"]
        T1["push / pull request<br/>runs: npm run test:smoke"]
        T2["every night 03:00 UTC or manual button<br/>runs: npm test (after smoke passes)"]
    end
    T1 --> CMD
    T2 --> CMD
```

## Who can do what

| User | Credential | Products | Customer wishlists |
|---|---|---|---|
| Store admin | `x-api-key: pro_…` (manage key) | Full access | Creates and deletes customers |
| Storefront | `x-api-key: pub_…` (public key) | Read only | No access |
| Customer | `Authorization: Bearer <session token>` | None | Own items only |
| Attacker | No key, wrong key or fake token | 401 | 401 |

## How to run

**You need:** Node.js 18 or newer, a free ReqRes account with two collections named `inventory` and `wishlists`.

```bash
git clone https://github.com/<your-username>/ecommerce-inventory-api-tests.git
cd ecommerce-inventory-api-tests
npm install
```

Create a file named `.env` (copy `.env.example`) and add your keys from app.reqres.in/api-keys:

```
REQRES_MANAGE_KEY=pro_your_key
REQRES_PUBLIC_KEY=pub_your_key
```

Run the tests:

| Command | Requests | What it runs |
|---|:---:|---|
| `npm run test:smoke` | 2 | Checks your keys and collections |
| `npm run test:crud` | 16 | Product CRUD and business rules |
| `npm run test:access` | 43 | API key roles and customer isolation |
| `npm run test:validation` | 19 | Negative and boundary tests |
| `npm run test:data` | 18 | CSV import (6 rows) |
| `npm test` | 52 | Everything |

The free ReqRes plan allows 250 requests per day. Run the smaller commands while you work, and `npm test` only a few times a day.

HTML and JUnit reports are saved in the `reports/` folder.

**In Postman instead:** import the file in `collections/` and the file in `environments/`, put your keys in the *Current value* column, select the environment and click **Run collection**.

## Project structure

```
ecommerce-inventory-api-tests/
├── .github/
│   └── workflows/
│       └── api-tests.yml                  CI: smoke on push, full run nightly
├── collections/
│   └── ecommerce-inventory-access-control.postman_collection.json
├── environments/
│   └── reqres.template.postman_environment.json
├── data/
│   └── products.csv                       rows for the bulk import test
├── scripts/
│   └── run-tests.js                       runs Newman (smoke, crud, access, ...)
├── docs/
│   └── images/
│       └── architecture.png 
│       └── postman_runner_report.png 
│       └── newman_cli.png 
│       └── junit_report.png
│       └── github_workflow.png 
│   ├── E-Commerce Inventory API - Test Report.xlsx
├── reports/                               
├── .env.example                           template for .env
├── .gitignore
├── LICENSE
├── package.json                           npm scripts and dependencies
├── package-lock.json
└── README.md
```

## CI (GitHub Actions)

- On every push: smoke test (2 requests).
- Every night: full test suite.
- Add `REQRES_MANAGE_KEY` and `REQRES_PUBLIC_KEY` under Settings → Secrets and variables → Actions.

## Notes

- Keys are never stored in the repo. `.env` is git-ignored and reports hide secrets.
- Some tests accept 401 or 403, because both mean "access denied".
- Each run creates its own data and deletes it at the end. If a run stops early, delete leftover customers in the ReqRes dashboard (free plan limit: 10).

## Author


**Jarin Akther** - SQA Engineer

<div>
  
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/jarin-akther-analyst)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/jerin060)
[![Email](https://img.shields.io/badge/Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:jarinakther.analytics@gmail.com)

</div>

License: MIT
