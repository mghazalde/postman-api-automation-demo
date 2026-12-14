# Postman API Automation

Importable Postman collection and local environment, with separate folders for read and contract checks, the ordered product lifecycle and input validation.

Hands-on portfolio demo, built with AI assistance.

Each project has its own copy of the same in-memory Products API. The server binds to `127.0.0.1:3210` and seeds 13 synthetic products. Writes really change the in-memory state; restarting the server resets it. The suites check the demo's behavior, not a production service. No API key, external API, or browser is needed. The first dependency install needs internet access.

Run one project at a time because all three use port 3210. If the address is in use, stop the other demo before starting this one.

## Test cases

| # | API call(s) | Expected behavior |
|---|---|---|
| 1 | `GET /products?limit=10&skip=1` | List honors pagination and starts at the second seeded product. |
| 2 | `GET /products/1` | Returns the requested ID and validates the product JSON Schema. |
| 3 | `GET /products/search?q=phone` | Every returned title matches the search term. |
| 4 | `POST /products/add` | Creates a synthetic product and saves the assigned ID. |
| 5 | `GET /products/{id}` | Reads back the created product. |
| 6 | `PUT /products/{id}` | Returns the replacement title, price and category. |
| 7 | `PATCH /products/{id}` | Changes price and preserves title and category. |
| 8 | `GET /products/{id}` | Verifies the two updates persisted. |
| 9 | `DELETE /products/{id}` | Returns the removed product with the deletion flag. |
| 10 | `GET /products/{id}` | Returns 404 after deletion. |
| 11 | `GET /products/999999` | Unknown ID returns 404 and the expected error response. |
| 12 | `POST /products/add` | Negative price returns 400 and the expected error response. |

## Run from the terminal

Requires Node.js 22+, npm and a platform supported by Postman CLI. From this project directory:

```sh
npm ci
npm run mock
```

Leave the mock running. In another terminal, from the same project directory:

```sh
npm test
```

This runs the local collection with the official Postman CLI and run-event reporting turned off. Local YAML results go in `reports/`. No Postman login is needed for the CLI run.

To generate Allure results instead, run `npm run test:allure` while the mock is running. It runs the same official Postman CLI, maps the YAML assertion statuses to `reports/allure-results`, and preserves the CLI exit code. The conversion does not retain request or response headers or bodies. With Java and the Allure CLI installed, run `allure serve reports/allure-results` to open the report.

## Run from the Postman app

1. Start the mock (`node mock/server.cjs`).
2. Import both JSON files in `postman/` into the Postman desktop app.
3. Choose the **Local Products API** environment and run the entire collection in the listed order. The lifecycle folder passes its own created ID from request to request.
4. Stop the mock with Ctrl+C when done. If you interrupt the lifecycle, restart the mock to clear any leftover demo data.

## GitHub Actions and Allure

The workflow runs on pushes and pull requests targeting `main`, and can also be started manually. It tests only the loopback mock. No API credentials, browser install or external deployment are needed. The workflow builds an Allure HTML report and tries to upload it even if tests fail, provided the runner produced test results.

In **Actions**, open the run and download `postman-allure-report` under **Artifacts**. Artifacts are retained for 14 days. Extract the ZIP and serve the `allure-report` directory with `allure open allure-report` or a local HTTP server.
