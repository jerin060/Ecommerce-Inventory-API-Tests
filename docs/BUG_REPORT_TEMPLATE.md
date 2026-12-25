# Defect Report Template

Copy this block for each defect (or open a GitHub Issue with the same fields).

```
ID:              BUG-___
Title:           [Area] Short, specific summary  (e.g. "[Wishlist] Customer B can read Customer A's item by ID")
Test case:       TC-___
Requirement:     REQ-__
Severity:        Critical | High | Medium | Low
Priority:        P1 | P2 | P3
Environment:     https://reqres.in · X-Reqres-Env: prod · Postman vX / Newman 6.x · <date, time UTC>
Run ID:          <value of X-Test-Run-Id header / runId variable>

Preconditions:
  1. ...

Steps to reproduce:
  1. Send  <METHOD> <URL>
     Headers: ...
     Body:    ...
  2. ...

Expected result:
  ...

Actual result:
  Status: ___
  Body:   ...

Evidence:        Screenshot / HTML report link / curl command (remove keys!)
Notes / impact:  Who is affected, security impact, workaround
```

## Severity guide

| Severity | Meaning | Example in this domain |
|---|---|---|
| **Critical** | Security breach or data loss | BOLA: one customer can change another customer's data; public key can delete products |
| **High** | Core function broken, no workaround | Cannot create products; PUT does not persist |
| **Medium** | Function wrong but workaround exists | `search` misses records; wrong pagination metadata |
| **Low** | Cosmetic / minor contract deviation | Error message wording, missing optional field |

> Tip: never paste real API keys or session tokens into a bug report. Replace them with `<MANAGE_KEY>` / `<TOKEN>`.
