# Test Summary Report — E-Commerce Inventory & Access Control API

> Fill this in after your **full live** run (`npm test`). Take the numbers from the Newman CLI table or the HTML report in `reports/`.

| | |
|---|---|
| **Report ID** | TSR-ECOM-INV-001 |
| **Test plan** | [TP-ECOM-INV-001](TEST_PLAN.md) |
| **Build / API** | https://reqres.in (prod) |
| **Execution date** | ____ |
| **Executed by** | ____ |
| **Tool versions** | Postman ____ · Newman ____ · Node ____ |

## 1. Execution summary

| Metric | Value |
|---|---|
| Test cases planned | 51 |
| Test cases executed | |
| Requests sent | |
| Assertions executed | |
| Assertions passed | |
| Assertions failed | |
| Pass rate | |
| Avg response time | |
| Total duration | |

## 2. Results by area

| Folder | Cases | Passed | Failed | Notes |
|---|---|---|---|---|
| 00 · Setup & Smoke | 2 | | | |
| 01 · Product CRUD | 9 | | | |
| 02 · Business Rules | 3 | | | |
| 03 · API Keys (RBAC) | 7 | | | |
| 04 · Customer Isolation | 15 | | | |
| 05 · Validation | 6 | | | |
| 06 · Data-Driven (× CSV rows) | 3 | | | |
| 07 · Teardown | 6 | | | |

## 3. Defects / findings

| ID | Title | Severity | Status | Test case |
|---|---|---|---|---|
| | | | | |

## 4. Exit criteria check

- [ ] 100 % of planned cases executed
- [ ] 100 % of P1 cases passed
- [ ] ≥ 95 % of P2 cases passed
- [ ] No open Critical/High defects
- [ ] Test data cleaned up (Folder 07 green)

## 5. Conclusion & recommendation

_Example: "Release-ready. All access-control (RBAC + BOLA) checks pass. One Low finding about …"_

## 6. Attachments
- HTML report: `reports/live-report-<timestamp>.html`
- JUnit XML: `reports/live-junit.xml`
- CI run: <link to GitHub Actions run>
