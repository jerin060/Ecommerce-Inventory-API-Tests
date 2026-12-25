# Instructor's Step-by-Step Guide
### E-Commerce Product Inventory & Access Control API Test Suite

> **How to use this guide:** work through the phases in order. Each phase ends with a ✅ **checkpoint**, so don't move on until you reach it. Boxes marked 🎓 **Instructor note** explain *why* we do something, which is what interviewers will ask you about.

**Is Postman the next step after ReqRes? Yes.** The full pipeline looks like this:

```
 Phase 1        Phase 2              Phase 3                 Phase 4               Phase 5
 Tools  ──►  ReqRes (the API) ──► Postman (design + ──► Newman (run from ──► GitHub + CI
             project, keys,        test scripts)         command line,          (runs every
             collections                                 HTML reports)          night for you)
```

| Phase | You will | Time |
|---|---|---|
| 0 | Understand the project | 10 min |
| 1 | Install tools | 30 min |
| 2 | Set up ReqRes: account, keys, collections | 20 min |
| 3 | Postman: import the suite, then write test scripts yourself | 2–4 h |
| 4 | Newman: run from the terminal, generate reports | 45 min |
| 5 | GitHub + GitHub Actions CI | 45 min |
| 6 | Make it portfolio-ready | 1 h |

---

## Phase 0 — Understand what you're building

We're testing the backend of an online shop. There are two kinds of data:

- **Products** (`inventory` collection), managed by the store admin.
- **Wishlists** (`wishlists` collection), where each customer saves items privately.

There are four kinds of callers, and the main job of this project is to prove that each one can do **only** what it is allowed to do:

| Caller | How they prove who they are | Should be able to |
|---|---|---|
| Admin | `x-api-key: pro_…` (manage key) | Everything on products, manage customers |
| Storefront website | `x-api-key: pub_…` (public key) | **Read** products only |
| Customer | `Authorization: Bearer <session token>` | Only **their own** wishlist |
| Attacker | nothing / fake key / fake token | Nothing |

🎓 **Instructor note:** "Access control" testing is what makes this a 10/10 project rather than another CRUD demo. TC-409 to TC-411 test **BOLA (Broken Object Level Authorization)**, which is #1 on the *OWASP API Security Top 10*. Learn that phrase, because interviewers know it.

---

## Phase 1 — Install your tools

| Tool | Why | Get it |
|---|---|---|
| **Postman** desktop app | Design and debug requests and scripts | postman.com/downloads, then sign in with a free account |
| **Node.js LTS** (v20 or v22) | Newman runs on Node | nodejs.org, using the LTS button |
| **Git** | Version control | git-scm.com |
| **VS Code** (optional) | Edit files | code.visualstudio.com |
| **GitHub account** | Host your portfolio + CI | github.com |

Open a terminal (Windows: *PowerShell*; macOS: *Terminal*) and check:

```bash
node -v     # v20.x or v22.x
npm -v      # 10.x
git --version
```

✅ **Checkpoint:** all three commands print a version number.

---

## Phase 2 — ReqRes setup (the API under test)

ReqRes used to be a free fake API with no sign-up. Since 2025 it also gives you a **real project** with persistent data, API keys and user sessions, and that's what we test.

### 2.1 Create your account and project
1. Go to **https://app.reqres.in** and sign up (free, no credit card).
2. A project is created for you automatically, including a starter `products` collection with 3 sample records.

### 2.2 Get your two API keys
1. In the dashboard, open **API Keys** (direct link: `https://app.reqres.in/api-keys`).
2. Copy the **manage key**. It starts with `pro_` and can read and write. Treat it like a password.
3. Copy the **public key**. It starts with `pub_` and is read-only.
4. Keep them in a password manager or a private note for now.

🎓 **Instructor note:** two keys with different powers is **role-based access control (RBAC)**. Folder 03 of the suite proves that the public key really is read-only.

### 2.3 Create the two collections
In the dashboard, go to **Collections → New collection** (the button name may differ slightly between dashboard versions).

**Collection 1**
- Name: `Inventory`
- Slug: `inventory` ← must be exactly this; tests use it in URLs
- Fields / schema (if the form asks for them):

| Field | Type |
|---|---|
| sku | string |
| name | string |
| description | string |
| category | string |
| price | number |
| stock_qty | number |
| in_stock | boolean |
| tags | array (or leave out) |

**Collection 2**
- Name: `Wishlists`
- Slug: `wishlists`
- Fields: `product_id` (string), `sku` (string), `quantity` (number), `note` (string)

> ⚠️ **Free plan = 3 collections.** `products` + `inventory` + `wishlists` = 3. Don't create test collections beyond that.
> If the dashboard has no schema form, that's fine: records accept any JSON and our tests validate the types themselves with JSON Schema.

**Alternative (API way):** you can also create a collection from Postman with your manage key:
```
POST https://reqres.in/api/collections
x-api-key: pro_xxx
Content-Type: application/json

{ "name": "Inventory", "slug": "inventory",
  "schema": { "sku": "string", "name": "string", "price": "number", "stock_qty": "number", "in_stock": "boolean" } }
```

### 2.4 Know your limits (free plan)
| Limit | Value | What it means for us |
|---|---|---|
| Requests | **250 / day** (resets 00:00 UTC = 06:00 Dhaka) | One full run ≈ 52 requests, so about **4 full runs a day**. While building, run one folder group at a time (Phase 4.4). |
| Records | 100 | The suite deletes everything it creates |
| App users | 10 | The suite creates 2 and deletes both |

### 2.5 Smoke test from Postman (or the terminal)
```bash
curl "https://reqres.in/api/collections/inventory/records" \
  -H "x-api-key: pro_YOUR_KEY" -H "X-Reqres-Env: prod"
```
Expected: HTTP 200 with an empty `"data": []` array and a `"meta"` object (page, limit, total, pages). It's empty because the collection is new.

✅ **Checkpoint:** you have a manage key, a public key, and both `inventory` and `wishlists` return 200.

---

## Phase 3 — Postman

### 3.1 Get the project files
Download or clone this repository. You'll import two files from it:
- `collections/ecommerce-inventory-access-control.postman_collection.json`
- `environments/reqres.template.postman_environment.json`

### 3.2 Import
1. Postman → **Workspaces → Create Workspace** → name it `E-Commerce API Testing` → *Personal*.
2. Click **Import** (top-left) and drag both JSON files in.
3. You now have a collection with 8 folders and 51 requests, plus an environment called **ReqRes - Live**.

### 3.3 Configure the environment
1. Left sidebar → **Environments → ReqRes - Live**.
2. Paste your keys into `manageKey` and `publicKey`, in the **Current value** column.
3. Click **Save**.
4. Top-right environment dropdown → select **ReqRes - Live**.

🎓 **Instructor note:** *Initial value* is synced to Postman's cloud and shared if you share the workspace. *Current value* stays on your machine. Secrets always go in *Current value*. The variables are also marked `secret`, so they show as `•••`.

| Variable | Purpose |
|---|---|
| `baseUrl` | `https://reqres.in`. Every request uses it, so you change it in one place if the API address ever changes. |
| `manageKey` / `publicKey` | Your keys |
| `invalidKey` | A fake key for negative tests |
| `reqresEnv` | Sent as the `X-Reqres-Env` header |
| `collectionSlug` / `wishlistSlug` | `inventory` / `wishlists` |
| `maxResponseTimeMs` | Performance threshold checked on every response |

### 3.4 Take a tour of the collection
Click the **collection name** and look at these tabs:

- **Authorization:** API Key, `x-api-key` = `{{manageKey}}`. Every request *inherits* this unless it overrides it. Open TC-303: it overrides with `{{publicKey}}`. TC-405 uses *Bearer Token*.
- **Scripts → Pre-request:** runs before every request. It checks the environment is set, creates a `runId`, and adds headers.
- **Scripts → Post-response:** global checks on every response (no 5xx, response time, JSON content type).
- **Variables:** JSON Schemas used for contract validation, plus runtime values like `productId` that requests pass to each other.

Each request's **Docs** pane (📄 icon on the right) shows its test case ID, objective and expected result.

### 3.5 Run one request by hand
Open **00 · Setup & Smoke → TC-001** and click **Send**. Then look at:
- **Body:** the response.
- **Test Results:** green PASS lines.
- **Console** (bottom-left): the `console.log` output, including your run ID.

Now run **TC-101, TC-102, TC-103** one at a time. Notice that TC-102 knows the product ID. That's **request chaining**: TC-101's script saved it with `pm.collectionVariables.set('productId', rec.id)`.

### 3.6 🎓 Lesson: write the test scripts yourself
You asked to add test scripts in Postman yourself, and this is the most valuable part, so don't skip it. You'll rebuild **TC-101 (Create product)** from an empty request.

**Step A — Create the request**
1. Right-click folder **01** → **Add request** → name it `PRACTICE · Create product`.
2. Method `POST`, URL `{{baseUrl}}/api/collections/{{collectionSlug}}/records`
3. **Authorization** tab → *Inherit auth from parent*.
4. **Body** → *raw* → *JSON*:
```json
{
  "data": {
    "sku": "PRACTICE-{{$timestamp}}",
    "name": "{{$randomProductName}}",
    "category": "practice",
    "price": 49.99,
    "stock_qty": 10,
    "in_stock": true
  }
}
```
`{{$timestamp}}` and `{{$randomProductName}}` are Postman **dynamic variables** that give fresh data every time.

**Step B — Write tests one at a time.** Open **Scripts → Post-response** and add each block, then click Send after each one to watch it pass.

1. **Status code:**
```javascript
pm.test("Status is 201 Created", function () {
    pm.response.to.have.status(201);
});
```
2. **Parse the body and check values:**
```javascript
const rec = pm.response.json().data;   // the record envelope

pm.test("Product name is saved", function () {
    pm.expect(rec.data.name).to.be.a("string").and.not.be.empty;
});

pm.test("Price is a number and equals 49.99", function () {
    pm.expect(rec.data.price).to.be.a("number");
    pm.expect(rec.data.price).to.eql(49.99);
});
```
3. **Compare the response with what you sent** (a robust technique, because it adapts automatically when you change the body):
```javascript
const sent = JSON.parse(pm.variables.replaceIn(pm.request.body.raw)).data;
pm.test("Everything I sent was stored", function () {
    pm.expect(rec.data).to.deep.include(sent);
});
```
4. **Response time and headers:**
```javascript
pm.test("Responds in under 2 s", function () {
    pm.expect(pm.response.responseTime).to.be.below(2000);
});
pm.test("Returns JSON", function () {
    pm.response.to.have.header("Content-Type");
    pm.expect(pm.response.headers.get("Content-Type")).to.include("application/json");
});
```
5. **JSON Schema (contract) validation:**
```javascript
const schema = {
  type: "object",
  required: ["data"],
  properties: {
    data: {
      type: "object",
      required: ["id", "data", "created_at"],
      properties: {
        id: { type: "string" },
        data: {
          type: "object",
          required: ["sku", "name", "price", "stock_qty", "in_stock"],
          properties: {
            price: { type: "number", minimum: 0 },
            stock_qty: { type: "integer", minimum: 0 },
            in_stock: { type: "boolean" }
          }
        }
      }
    }
  }
};
pm.test("Matches the product schema", function () {
    pm.response.to.have.jsonSchema(schema);
});
```
6. **Chain to the next request:**
```javascript
pm.collectionVariables.set("practiceId", rec.id);
console.log("Created product", rec.id);
```

**Step C — Make it fail on purpose.** Change `eql(49.99)` to `eql(50)` and send. Read the red message, then fix it back. *A test you've never seen fail is a test you can't trust.*

**Step D — Write the follow-up request yourself.** Create `PRACTICE · Delete product`: `DELETE {{baseUrl}}/api/collections/{{collectionSlug}}/records/{{practiceId}}`, with the test `pm.response.to.have.status(204)`. Then make a `GET` on the same URL and assert `404`.

> ⚠️ **Gotcha I hit while building this suite:** don't name a variable `data` in a Postman script (`const data = …`). Postman already defines a legacy global called `data`, and you'll get `SyntaxError: Identifier 'data' has already been declared`. Use `fields`, `body`, `rec` and so on.

**Pre-request script practice.** Open **Scripts → Pre-request** on your POST and add:
```javascript
const sku = "PRACTICE-" + Date.now();
pm.variables.set("practiceSku", sku);   // local to this request run
```
Then use `"sku": "{{practiceSku}}"` in the body. Pre-request scripts **prepare data**; post-response scripts **verify results**.

**Cheat sheet: the `pm` API you'll use 95% of the time**

| Goal | Code |
|---|---|
| Define a test | `pm.test("name", () => { ... })` |
| Assert | `pm.expect(x).to.eql(y)`, `.to.be.oneOf([401,403])`, `.to.include(...)`, `.to.be.below(n)` |
| Status | `pm.response.to.have.status(200)` / `pm.response.code` |
| Body | `pm.response.json()`, `pm.response.text()` |
| Header | `pm.response.headers.get("Content-Type")` |
| Time | `pm.response.responseTime` |
| Variables | `pm.environment.set/get`, `pm.collectionVariables.set/get`, `pm.variables.get` (any scope) |
| Current CSV row | `pm.iterationData.get("column")` |
| Extra request inside a script | `pm.sendRequest(req, (err, res) => { ... })` (see TC-307) |
| Skip a request | `pm.execution.skipRequest()` (see Folder 07) |
| Schema | `pm.response.to.have.jsonSchema(schema)` |

When you finish practising, delete your PRACTICE requests or move them to a separate collection.

### 3.7 Study the advanced scripts in the suite
Read these and be ready to explain each one in an interview:

| Where | Technique |
|---|---|
| Collection → Pre-request | Fail-fast config check, unique `runId`, header injection with `pm.request.headers.upsert` |
| Collection → Post-response | Global quality gates on every response |
| TC-001 pre-request | Test-data factory and state reset |
| TC-107 vs TC-108 | Testing **PATCH = merge** vs **PUT = replace** semantics |
| TC-201 | Asserting a **business invariant** (`in_stock === stock_qty > 0`) |
| TC-307 | `pm.sendRequest` to verify a rejected write didn't create data |
| TC-409–412 | BOLA attack, then integrity check |
| TC-601 | Data-driven body built from `pm.iterationData` with safe defaults |
| Folder 07 | Conditional `skipRequest()`, so teardown never crashes |

### 3.8 Run the whole collection in Postman
1. Right-click the collection → **Run collection**.
2. Keep all requests ticked, set *Iterations* to 1 and *Delay* to 250 ms.
3. **Run.** You should see 51 requests and 0 failures.

**Data-driven run in Postman:** in the Runner, select only folder **06**, click **Select File** → `data/products.csv`. The Runner shows 6 iterations. Click **Preview** to see the rows.

### 3.9 Save your changes back to the repo
Postman is where you edit, but the **JSON files in Git are the source of truth**.
Collection → **⋯ → Export → Collection v2.1** → overwrite `collections/ecommerce-inventory-access-control.postman_collection.json`.
Do the same for the environment **only if** you didn't put secrets in *Initial value*.

✅ **Checkpoint:** a full collection run in Postman is all green, and you can explain request chaining, pre-request vs post-response scripts, and schema validation.

---

## Phase 4 — Newman (running from the command line)

### 4.1 What Newman is, in one paragraph
Newman is **Postman's command-line runner**. It takes the exact collection JSON you exported and runs it without opening Postman. That matters because a CI server (GitHub Actions) has no screen to click "Run" on. Newman also produces reports (HTML, JUnit XML) and returns an **exit code**: `0` if everything passed, `1` if anything failed. CI uses that exit code to mark the build ✅ or ❌.

### 4.2 Install the project dependencies
Open a terminal **inside the project folder** (the one with `package.json`):
```bash
cd path/to/ecommerce-inventory-api-tests
npm install
```
This reads `package.json` and installs **newman** and **newman-reporter-htmlextra** into `node_modules/` (local to this project, so there's no global install to break).

Check it worked:
```bash
npx newman --version     # 6.x
```
`npx` runs a tool from the project's `node_modules`.

### 4.3 Store your keys safely
```bash
# macOS / Linux
cp .env.example .env
# Windows PowerShell
Copy-Item .env.example .env
```
Open `.env` and paste your real keys:
```
REQRES_MANAGE_KEY=pro_xxxxxxxx
REQRES_PUBLIC_KEY=pub_xxxxxxxx
```
`.env` is listed in `.gitignore`, so it is **never** committed.

### 4.4 Run it: smallest group first

The suite runs against the **real** ReqRes API, so every run uses part of your 250-requests-per-day quota. The runner therefore has **folder groups**. Each group includes folder 00 (it creates the test data) and folder 07 (it cleans up), so you can build and debug one area at a time.

| Command | Folders | Requests |
|---|---|---|
| `npm run test:smoke` | 00 | ~2 |
| `npm run test:crud` | 00, 01, 02, 07 | ~16 |
| `npm run test:access` | 00 to 04, 07 | ~43 |
| `npm run test:validation` | 00, 01, 05, 07 | ~19 |
| `npm run test:data` | 06 × 6 CSV rows | ~18 |
| `npm test` | **everything** | ~52 |

Run them in this order while you build:
```bash
npm run test:smoke       # 1. proves your keys + collections work
npm run test:crud        # 2. product lifecycle
npm run test:access      # 3. API-key roles + customer isolation
npm run test:validation  # 4. negative tests
npm run test:data        # 5. data-driven
npm test                 # 6. the full run (do this last, and only a few times a day)
```

🎓 **Instructor note: quota is a real constraint.** Public and free-plan APIs have limits, and testers plan around them. Say this in an interview: *"The API allowed 250 requests a day, so I split the suite into folder groups, ran a 2-request smoke test on every push and the full suite nightly."*

**Data file note:** the data-driven folder reads `data/products.csv` through Newman (`npm run test:data`). If your Postman plan does not let the Runner use a data file, nothing breaks: without a file, the folder runs once with a built-in default row.

### 4.5 Read the output
At the end, Newman prints a table:
```
┌─────────────────────────┬──────────┬──────────┐
│                         │ executed │   failed │
├─────────────────────────┼──────────┼──────────┤
│              iterations │        1 │        0 │
│                requests │       52 │        0 │
│            test-scripts │      102 │        0 │
│      prerequest-scripts │       60 │        0 │
│              assertions │      262 │        0 │
└─────────────────────────┴──────────┴──────────┘
```
- **requests:** HTTP calls sent (51 + 1 from `pm.sendRequest`). The numbers in this example are for the full run; the folder groups show smaller numbers.
- **assertions:** every `pm.test` that ran. If any test fails, Newman lists it below the table with the reason.

Then open the HTML report: `reports/live-report-<date>.html` (double-click it). It has a dashboard, pass/fail per request, and request and response details. Keys are hidden because of `skipSensitiveData`.

### 4.6 Learn the raw Newman command
`npm test` is a shortcut. Here's what Newman looks like on its own, so you understand every flag:

```bash
npx newman run collections/ecommerce-inventory-access-control.postman_collection.json \
  -e environments/reqres.template.postman_environment.json \
  --env-var "manageKey=pro_xxx" \
  --env-var "publicKey=pub_xxx" \
  --delay-request 250 \
  -r cli,htmlextra,junit \
  --reporter-htmlextra-export reports/report.html \
  --reporter-junit-export reports/junit.xml
```
(On Windows PowerShell, put it on one line or replace `\` with a backtick `` ` ``.)

| Flag | Meaning |
|---|---|
| `run <file>` | The collection to run |
| `-e <file>` | Environment file |
| `--env-var key=value` | Override one variable, which is how secrets get in without saving them to disk |
| `--folder "<name>"` | Run only one folder (repeat the flag for several) |
| `-d <file.csv>` | Iteration data: one iteration per row |
| `-n 3` | Run 3 iterations |
| `--delay-request 250` | Wait 250 ms between requests |
| `--timeout-request 15000` | Fail a request that takes longer than 15 s |
| `--bail` | Stop at the first failure |
| `-r cli,htmlextra,junit` | Reporters to use |
| `--verbose` | Print full request and response details (great for debugging) |

Try some variations:
```bash
# only the access-control folders
npx newman run collections/ecommerce-inventory-access-control.postman_collection.json \
  -e environments/reqres.template.postman_environment.json \
  --env-var "manageKey=pro_xxx" --env-var "publicKey=pub_xxx" \
  --folder "00 · Setup & Smoke" --folder "03 · Access Control · API Keys (RBAC)"
```
```bash
# data-driven run with a CSV file (one iteration per row)
npx newman run collections/ecommerce-inventory-access-control.postman_collection.json \
  -e environments/reqres.template.postman_environment.json \
  --env-var "manageKey=pro_xxx" --env-var "publicKey=pub_xxx" \
  --folder "06 · Data-Driven · Bulk Catalogue Import" -d data/products.csv
```
> On Windows, special characters such as `·` in a folder name can break in some terminals. If that happens, use `npm run test:data` (the runner passes the name through Node, which handles it) or rename the folder in Postman and in `scripts/run-tests.js`.

### 4.7 Prove that your tests can fail
A test that never fails is worthless, so break one on purpose:
1. Open the collection in Postman and change one expected value, for example in TC-304 change the allowed codes from `[401, 403]` to `[200]`.
2. Run `npm run test:access` (use a fresh export of the collection, or run the folder in Postman).
3. Read the failure message. Check that the exit code is `1`: Windows PowerShell `echo $LASTEXITCODE`, Mac/Linux `echo $?`.
4. Change it back.

🎓 **Instructor note:** you have just seen the same exit code (`1`) that makes the CI pipeline turn red. If anyone asks "how do you know your tests work?", this is your answer: you saw them fail.

✅ **Checkpoint:** `npm test` is green against the live API, and you've opened the HTML report.

---

## Phase 5 — GitHub + CI (GitHub Actions)

### 5.1 Create the repository
1. github.com → **New repository** → name `ecommerce-inventory-api-tests` → **Public** → don't add a README (we have one) → Create.
2. In your project folder:
```bash
git init
git add .
git status            # make sure .env is NOT listed
git commit -m "feat: e-commerce inventory & access control API test suite"
git branch -M main
git remote add origin https://github.com/<you>/ecommerce-inventory-api-tests.git
git push -u origin main
```

### 5.2 Add your keys as GitHub Secrets
Repo → **Settings → Secrets and variables → Actions → New repository secret**:
- `REQRES_MANAGE_KEY` = your `pro_…` key
- `REQRES_PUBLIC_KEY` = your `pub_…` key

### 5.3 How the pipeline works (`.github/workflows/api-tests.yml`)

| Job | Runs when | What it does |
|---|---|---|
| **smoke** | Every push and pull request | `npm ci` → `npm run test:smoke` (2 requests: are the keys and both collections OK?) |
| **full** | Daily at 03:00 UTC + on the **Run workflow** button (only if smoke passed) | Full suite against reqres.in with your secrets → JUnit results shown as a GitHub check → uploads HTML report |

The full job doesn't run on every push, which protects your 250/day quota. A push costs only 2 requests.

### 5.4 Trigger it
Repo → **Actions → API Tests → Run workflow**. When it finishes, open the run → **Artifacts** → download `live-report` → open the HTML.

### 5.5 Add the status badge
Copy this into the top of `README.md` (replace `<you>`):
```markdown
![API Tests](https://github.com/<you>/ecommerce-inventory-api-tests/actions/workflows/api-tests.yml/badge.svg)
```

✅ **Checkpoint:** a green badge on your README and a downloadable HTML report from Actions.

---

## Phase 6 — Make it portfolio-ready (from 8/10 to 10/10)

1. **Screenshots** → save to `docs/images/` and they'll show in the README:
   - `postman-collection.png`: the collection tree in Postman
   - `postman-runner.png`: the Runner results, all green
   - `newman-cli.png`: the terminal summary table
   - `htmlextra-report.png`: the HTML report dashboard
   - `github-actions.png`: a green workflow run
2. **Fill in `docs/TEST_SUMMARY_REPORT.md`** with your real live-run numbers.
3. **If anything fails live, that's a finding, not a failure.** Write it up with `docs/BUG_REPORT_TEMPLATE.md` (or as a GitHub Issue) and link it from the summary report. Real findings make the strongest portfolio content.
4. **Publish the Postman collection docs** (optional): Collection → ⋯ → **View documentation → Publish**. Every request description becomes a web page. Put the link in your README.
5. **Edit the README**: your name, LinkedIn, the badge and the screenshots.
6. **Pin the repo** on your GitHub profile.
7. **LinkedIn post idea:** "Built an API test suite of 51 cases and 262 assertions covering CRUD, RBAC and OWASP API1 (BOLA) for an e-commerce inventory API. Postman + Newman + GitHub Actions. Runs a smoke test on every push and the full suite nightly in CI." Add the repo link and a report screenshot.

### Interview questions you can now answer
- *Difference between PUT and PATCH?* See TC-107 and TC-108; I test both semantics.
- *How do you avoid flaky tests and test-data collisions?* A unique `runId` per run, self-cleaning teardown, and conditional skips.
- *How do you handle secrets?* Postman *current values*, a git-ignored `.env`, GitHub Secrets, and `skipSensitiveData` in reports.
- *What is BOLA and how did you test it?* Two customer sessions; B attacks A's object by ID with read, update and delete; then I verify integrity.
- *How do you know your tests work?* I broke assertions on purpose, saw them fail, and checked that Newman returned exit code 1 so CI turns red.
- *How does it run in CI?* A 2-request smoke test on every push, the full suite nightly, JUnit published as a check.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Environment not configured. Missing: manageKey…` | No environment selected, or keys not in *Current value* | Select **ReqRes - Live** at the top right; paste the keys; Save |
| `401` on everything | Wrong or expired key, or a space pasted with it | Copy the key again from app.reqres.in/api-keys |
| `404` on TC-001 / TC-002 | Collection slug isn't `inventory` / `wishlists` | Rename the slug or change `collectionSlug` / `wishlistSlug` in the environment |
| `429 Too Many Requests` | Daily limit reached | Wait for 00:00 UTC (06:00 Dhaka). Meanwhile, work on documents, or review the HTML report from your last run |
| Creates fail with a limit error | 100 records / 10 app users used up | Delete leftover `SKU-…`, `BULK-…`, `qa.customer…` items in the dashboard |
| `Missing API keys` from `npm test` | No `.env` file | Do step 4.3 |
| `'newman' is not recognized` | Not installed in this folder | Run `npm install` in the project folder and use `npx newman` |
| Response-time test fails | Slow network or CI runner | Raise `maxResponseTimeMs` in the environment (e.g. 5000) |
| `Identifier 'data' has already been declared` | Variable named `data` in a script | Rename it (see 3.6) |
| Folder 01–05 requests fail with `404` or empty `{{productId}}` | Folder 00 did not run first | Use a folder group (`npm run test:crud`, …); they always start with folder 00 |

---

## Sources
- ReqRes API docs: https://reqres.in/docs
- ReqRes OpenAPI specification: https://reqres.in/openapi.json
- ReqRes LLM reference (plans, limits, key types): https://reqres.in/llm.txt
- Postman scripting reference: https://learning.postman.com/docs/tests-and-scripts/
- Newman: https://github.com/postmanlabs/newman
- OWASP API Security Top 10: https://owasp.org/API-Security/
