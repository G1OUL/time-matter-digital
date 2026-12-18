# Source inventory

Reviewed the public [home page](https://timematterdigitalfinance.com/index.html), its /php/content.json overrides, [recruitment](https://timematterdigitalfinance.com/join_us.html) and [admin entry](https://timematterdigitalfinance.com/admin_login.html). No private areas accessed. The original logo is public/logo.jpg. The About link did not reveal a separate company history. The introductory text describes experienced support throughout financing.

The original lists 8898576593, support@timematterdigitalfinance.com and Office 212, second floor, E Wing, Kailash Industrial Complex, Parkside, Vikhroli West, Mumbai 400079. The nine service options are seeded in model.js. Confirm ₹50,000 minimum and 24–48 hour processing, rates, fees, terms, lender identity, registration, eligibility and document lists before publication. Document examples are illustrative. Application name, email and mobile come from the profile. Age, optional gender, income, product and amount are stored per case. No legacy records migrated.

Recruitment remains an external link for joining forms, references, qualifications, employment details and attachments. Preserve that URL on cutover or replace the link with an approved HR destination. Do not redirect it back to this app without migrating recruitment.

# HTTP interface

GET /, /services, /emi, /eligibility, /about, /contact, /faq, /assistant, /login, /apply?id=PRODUCT and /portal?search=TEXT&filter=STATUS return HTML. GET /download requires the session and signed id, t and s returned by POST /link. POST requests require matching Origin. Send URL-encoded fields except multipart upload. Successful mutations redirect with 303. Answers return HTML and invalid requests generally return 400.

| POST path | Fields | Access |
|---|---|---|
| /register, /customer, /employee | name, email, phone, password | Public registration, staff customer creation, admin employee creation respectively |
| /login, /logout | email and password for login | Public login, signed-in logout |
| /profile | id, name, email, phone | Own or managed |
| /apply | product, age, income, gender, amount | Customer |
| /upload | loan, file, kind, consent=yes | Owner |
| /link, /verify | loan, doc and body for verification | Scoped download, staff review |
| /message | loan, body | Scoped case users |
| /note, /follow, /status, /request | loan, body | Assigned staff or admin |
| /ask, /summary | question or loan respectively | Public question, staff case summary |
| /assign, /toggle | id and agent for assignment | Admin |
| /product | id, name, description, proof | Admin |
| /settings, /refresh | intro, social, statuses, alerts for settings | Admin |

# Release gates

- Have Indian privacy and financial compliance specialists approve notices, purpose-specific consent, lender disclosures, retention, deletion and grievance procedures. Verify the office and products with the company. No regulatory compliance certification is implied.
- Only use synthetic files until malware scanning, robust file decoding, masking enforcement and an authorized identity workflow are implemented. PDF and JPEG checks inspect declared type, size and boundary signatures only. Reviewed means manual document review. Downloads require current ownership or assignment and a session-bound 60-second signature.
- Passwords use salted scrypt. Sessions last eight hours. Add MFA, verified contact changes, password recovery, stronger abuse controls, secret rotation, immutable audit export and a security assessment before public access. Synchronous password hashing can block other requests under load.
- Files use AES-256-GCM. Require encrypted disks and restricted backups for other fields. Hourly cleanup clears file bytes after configured retention. Blank retention keeps files indefinitely. Metadata, histories and profiles need separate lifecycle and deletion procedures.
- No automated credit decisions. Monthly rate equals annual percentage divided by 1200. Monthly instalment equals principal times rate divided by one minus (one plus rate) raised to negative month count. At zero rate divide principal by months. Debt ratio includes existing monthly obligations and the proposed instalment. No official threshold is assumed.
