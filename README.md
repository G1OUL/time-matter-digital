# Time Matter Digital Finance

Single-instance pilot. Use synthetic data until security, privacy, product and operational reviews are complete.

## Run locally

Use Node 24. From this directory in PowerShell run

```powershell
npm ci
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put the generated value in SECRET. Set ADMIN_EMAIL and a unique ADMIN_PASSWORD of 12–128 characters in .env. Start with `node --env-file=.env server.js` and open http://localhost:3000. Remove bootstrap credentials after the first start. Keep SECRET stable and backed up separately. Losing it makes existing files unreadable.

Sign in as administrator, create an employee, then register a customer in a separate browser. Assign the customer under Customers. Use New application, upload a synthetic JPEG, request a document from the employee account and check history. Staff-created accounts currently require manual password provisioning. Avoid using real credentials for demos.

## Architecture

Node renders HTML directly for a small client bundle, same-origin forms and server-side access checks. CSS and browser JavaScript need no bundler. SQLite keeps installation simple on one persistent machine. The first start runs 001.sql against DATA_DIR/finance.db. Profile and assignment fields live on users. Events combine status history, messages, notes, follow-ups, notifications and audit entries. Document rows hold authenticated encrypted blobs and consent timestamps. This design does not support horizontal scaling. Migrate to PostgreSQL, a private object store and distributed rate limiting before scaling.

## Verification

Run `npm run build` for syntax checks and `npm test` for formula and HTTP tests on port 43189. With Microsoft Edge installed set `$env:BROWSER_TEST='1'` before testing to include Playwright. Tests create isolated databases under ignored data folders. Expected denied requests print generic warnings. Browser checks cover the eight public pages, image loading, horizontal overflow and an EMI example. Manually verify all workflows including keyboard navigation, validation errors, mobile dashboards, file retention, integration outages and recovery before release.

## Publishing

Run inside the nested repository after authenticating with the intended owner.

```powershell
gh auth login -h github.com
gh repo create time-matter-digital-finance --private --source=. --remote=origin --push
```

In Render create a Blueprint from that repository using render.yaml. Confirm paid disk and runtime settings before provisioning. Set ORIGIN to the exact HTTPS site origin without trailing slash, bootstrap administrator credentials and a positive company-approved RETENTION_DAYS. Keep one instance. Ensure the disk is mounted at /var/data. Verify login, uploads, assignment changes, HTTPS and persistence after restart. Back up the database using SQLite online backup, encrypt backups and rehearse restoration. Never regenerate SECRET on redeploy. PORT is supplied by the host. PROXY defaults to 0. Only set 1 if a trusted proxy overwrites the last forwarded IP. Otherwise the request cap may be shared across visitors.

## Integrations

- Optional AI_KEY and AI_MODEL select an OpenAI chat completions model. Public questions go to the provider. The estimate explanation sends product and payment direction. Staff summaries send product, status and document categories/review states. No uploaded files are included. Review provider terms, consent and data handling before activation. Local guidance remains available without keys.
- Connect the professional Instagram account to the Facebook Page. Configure an approved Meta app with access to read Page posts and Instagram media. Provide the Page access token in META_TOKEN, Page ID in FB_ID, Instagram professional ID in IG_ID and supported Graph version including v prefix in META_VERSION. Confirm scopes and renew tokens in Meta. Use Refresh Meta posts in admin. Hourly refresh retains up to eight cached links and captions. The fallback text is editable. Test revoked tokens and deleted content before launch.
- Notifications are a recent activity feed. Follow-ups are dated history entries. Email, SMS and scheduled delivery adapters remain to be implemented. No credit bureau or identity provider is connected.

See [research, endpoints and security](docs/operations.md).
