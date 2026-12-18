import { all, one, config, scope, cases, types } from "./model.js";
export const escape = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const e = escape;
const field = (k, label = k, value = "", type = "text", extra = "required") =>
  "<label>" +
  e(label) +
  '<input type="' +
  type +
  '" name="' +
  k +
  '" value="' +
  e(value) +
  '" ' +
  extra +
  "></label>";
const hidden = (k, v) =>
  '<input type=hidden name="' + k + '" value="' + e(v) + '">';
const select = (k, label, list, value) =>
  "<label>" +
  label +
  '<select name="' +
  k +
  '">' +
  list
    .map((x) => {
      const [id, name] = Array.isArray(x) ? x : [x, x];
      return (
        '<option value="' +
        e(id) +
        '" ' +
        (id == value ? "selected" : "") +
        ">" +
        e(name) +
        "</option>"
      );
    })
    .join("") +
  "</select></label>";
const form = (path, label, body = "") =>
  '<form method=post action="/' +
  path +
  '" ' +
  (path === "upload" ? 'enctype="multipart/form-data"' : "") +
  ">" +
  body +
  "<button>" +
  label +
  "</button></form>";
const box = (title, body) =>
  "<details><summary>" + e(title) + "</summary>" + body + "</details>";
const profile = (x = {}) =>
  field("name", "Full name", x.name) +
  field("email", "Email", x.email, "email") +
  field("phone", "Mobile", x.phone, "tel", 'required pattern="[0-9]{10}"');
const pass = field(
  "password",
  "Password · 12–128 characters",
  "",
  "password",
  "required minlength=12 maxlength=128",
);
const num = (k, label, min = 1, max = 1e11) =>
  field(k, label, "", "number", "required min=" + min + " max=" + max);
const products = () => all("select * from products");
const picker = (id) =>
  select(
    "product",
    "Product",
    products().map((p) => [p.id, p.name]),
    id,
  );
const help =
  "<section id=help><h2>Ask Time Matter</h2><p>Product and application help. Leave out personal and financial details. AI responses can contain errors.</p>" +
  form("ask", "Ask a question", field("question", "How can we help?")) +
  "</section>";

export const titles = {
  "": "Home",
  services: "Services",
  emi: "EMI calculator",
  eligibility: "Loan eligibility",
  about: "About",
  faq: "FAQs",
  contact: "Contact",
  assistant: "Assistant",
};
const photos = [
  "",
  "personal-loan",
  "business-loan",
  "home-loan",
  "mortgage",
  "car-loan",
  "corporate-loan",
  "insurance",
  "credit-card",
  "unsecured-od",
];
export const assets = [...photos.slice(1), "officephoto"].map(
  (name) => "photos/" + name + ".jpg",
);
const photo = (id) =>
  photos[id]
    ? '<img class=servicePhoto loading=lazy alt="" src="/photos/' +
      photos[id] +
      '.jpg">'
    : "";
function landing(path) {
  const c = config();
  switch (path) {
    case "services":
      return `<section id=services><small>OUR SERVICES</small><h1>Loans and other products</h1><div class=grid>${products()
        .map(
          (p) =>
            `<article class=product>${photo(p.id)}<small> / ${String(p.id).padStart(2, "0")}</small><h3>${e(p.name)}</h3><p>${e(p.description)}</p>${box("Documents & eligibility", "Examples to confirm with your agent include ID, address proof and " + e(p.proof) + ". Ask the team about income criteria and product terms.")}<a href="/apply?id=${p.id}">Apply ↗</a></article>`,
        )
        .join("")}</div></section>`;
    case "about":
      return `<section id=about><h1>About Time Matter</h1><p>${e(c.intro)}</p><div class=grid><div><h3>How it works</h3>Register, submit your details and follow document requests in your dashboard.</div><div><h3>Why choose us?</h3>Compare repayments before you apply and message your assigned agent throughout review.</div><div><h3>Social updates</h3>${e(c.social)}${all(
        "select * from posts",
      )
        .map(
          (p) => '<p><a href="' + e(p.url) + '">' + e(p.caption) + "</a></p>",
        )
        .join(
          "",
        )}</div></div><p><a class=btn href=/contact>Contact our team ↗</a></p></section>`;
    case "contact":
      return `<section class="hero contact"><div><h1>Contact us</h1><h3>Mumbai office</h3>Office 212, second floor, E Wing, Kailash Industrial Complex, Parkside, Vikhroli West, Mumbai 400079<p><a href=tel:8898576593>8898576593</a> · <a href=mailto:support@timematterdigitalfinance.com>support@timematterdigitalfinance.com</a></p><a href=https://timematterdigitalfinance.com/join_us.html>Join us · recruitment form ↗</a></div><img class=office width=1600 height=2133 src=/photos/officephoto.jpg alt="Time Matter office entrance in Mumbai"></section>`;
    case "faq":
      return `<section><h1>Frequently asked questions</h1>${box("What is the minimum loan?", "The original website lists ₹50,000. Confirm the current minimum for your product.") + box("How long does processing take?", "The published estimate is 24–48 hours. Timing and approval depend on review.") + box("What rate should I use?", "Enter an annual rate from your lender. Estimates exclude fees and insurance.")}<p><a href=/assistant>Ask another question →</a></p></section>`;
    case "assistant":
      return help.replace(
        "<h2>Ask Time Matter</h2>",
        "<h1>Ask Time Matter</h1>",
      );
    case "emi":
    case "eligibility":
      return `<section class=planner><article id=emi><small>01 &nbsp; / &nbsp; PLANNING TOOLS</small><h1>${titles[path]}</h1><form id=calc novalidate>
 ${num("amount", "Loan amount (₹)")}<div class=row>${field("rate", "Annual rate (%)", "", "number", "min=0 max=100 step=any required")}${num("term", "Tenure", 1, 600)}${select("unit", "Unit", ["Months", "Years"])}</div>
 
 <details id=estimate ${path === "eligibility" ? "open" : "hidden"}><summary>Estimate loan eligibility</summary>${picker()}${select("job", "Employment", ["Select", "Salaried", "Business owner", "Other"])}${num("income", "Monthly income (₹)")}${num("debt", "Monthly obligations (₹)", 0)}${field("score", "Credit score (optional)", "", "number", "min=300 max=900")}<p id=estimateText></p></details><output aria-live=polite>Enter a rate of your choice for an illustrative calculation.</output></form><div id=explain hidden>${form("ask", "Explain estimate with assistant", hidden("question", ""))}<small>Shares only product and whether payments exceed income.</small></div></article><aside><h3>Plan your repayments</h3><p>Enter your loan amount, an annual rate and the repayment period. The calculator uses a reducing balance and excludes fees.</p>${path === "emi" ? "<a href=/eligibility>Check affordability →</a>" : "<a href=/emi>EMI calculator →</a>"}<p><a href=/services>Browse products →</a></p></aside></section>`;
    default:
      return `<section class=hero><div><small>MUMBAI &nbsp; / &nbsp; TIME MATTER DIGITAL FINANCE</small><h1>Make room for<br>your <i>next move.</i></h1><p>From buying a car to growing a business, explore your options and see how repayments fit your budget.</p><a class=btn href=/apply>Apply for a loan ↗</a> <a href=/services>Explore services →</a></div>
 <figure><img src=/photos/home-loan.jpg alt="A model home beside wooden loan blocks"><figcaption><a href=/emi>Calculate your monthly EMI ↗</a></figcaption></figure></section>
<section class=shortcuts><a href=/services><small>01 / EXPLORE</small>Loan products ↗</a><a href=/eligibility><small>02 / PLAN</small>Check eligibility ↗</a><a href=/assistant><small>03 / SUPPORT</small>Ask Time Matter ↗</a></section>`;
  }
}
function navigation(path) {
  return ["", "services", "emi", "about", "faq", "contact"]
    .map(
      (key) =>
        `<a href="/${key}" ${key === path ? 'aria-current="page"' : ""}>${titles[key]}</a>`,
    )
    .join("");
}
function dashboard(u, q) {
  const admin = u.role === "Admin",
    staff = u.role !== "Customer",
    c = config();
  const customers = all(
    "select * from users u where role='Customer' and " + scope(u),
  );
  const agents = admin ? all("select * from users where role='Employee'") : [];
  const agent = one("select * from users where active and id=?", u.agent);
  const loans = cases(u),
    statuses = c.statuses.split(",");
  const events = all(
    "select e.*,a.role from events e join users a on a.id=e.actor join loans l on e.loan=l.id join users u on u.id=l.uid where " +
      scope(u) +
      (staff ? "" : " and kind not in ('note','Summary','Download')") +
      " order by e.id desc",
  );
  const line = (x) =>
    "<p>" +
    e(x.created) +
    " · #" +
    x.loan +
    " " +
    e(x.role) +
    " / " +
    e(x.kind) +
    " — " +
    e(x.body) +
    "</p>";
  const product = (p) =>
    form(
      "product",
      "Save product",
      hidden("id", p.id) +
        field("name", "Product", p.name) +
        field("description", "Feature", p.description) +
        field("proof", "Documents", p.proof),
    );
  return (
    "<h2>" +
    u.role +
    " dashboard</h2>" +
    form("logout", "Sign out") +
    (staff
      ? "<article>Customers " +
        customers.length +
        " · Applications " +
        loans.length +
        " · Pending " +
        loans.filter(
          (l) => !["Approved", "Rejected", "Disbursed"].includes(l.status),
        ).length +
        "<p>" +
        statuses
          .map((s) => e(s) + " " + loans.filter((l) => l.status === s).length)
          .join(" · ") +
        "</p></article>" +
        box("Add customer", form("customer", "Create", profile() + pass))
      : "<a class=btn href=/apply>New application</a> " +
        (agent
          ? '<a href="mailto:' +
            e(agent.email) +
            '">Contact ' +
            e(agent.name) +
            "</a>"
          : "Contact support while awaiting assignment.")) +
    (admin
      ? box(
          "Employees and performance",
          form("employee", "Add employee", profile() + pass) +
            agents
              .map((a) => {
                const ids = customers
                  .filter((x) => x.agent === a.id)
                  .map((x) => x.id);
                return (
                  "<h3>" +
                  e(a.name) +
                  "</h3>" +
                  ids.length +
                  " assigned · " +
                  loans.filter((l) => ids.includes(l.uid)).length +
                  " cases · " +
                  events.filter((x) => x.actor === a.id && x.kind === "status")
                    .length +
                  " status changes" +
                  form(
                    "toggle",
                    a.active ? "Disable" : "Enable",
                    hidden("id", a.id),
                  )
                );
              })
              .join(""),
        ) +
        box(
          "Website, statuses and notifications",
          form(
            "settings",
            "Save",
            field("intro", "About", c.intro) +
              field("statuses", "Statuses separated by commas", c.statuses) +
              field("social", "Social fallback", c.social) +
              select(
                "alerts",
                "Show activity notifications",
                ["On", "Off"],
                c.alerts,
              ),
          ) + form("refresh", "Refresh Meta posts"),
        ) +
        box("Edit products", products().map(product).join("") + product({})) +
        box(
          "Audit log",
          all("select * from events order by id desc limit 200")
            .map((x) => line({ ...x, role: "User " + x.actor }))
            .join(""),
        )
      : "") +
    box(
      staff ? "Customers" : "My profile",
      customers
        .map((x) =>
          box(
            x.name + " #" + x.id,
            '<a href="tel:' +
              e(x.phone) +
              '">Call</a> · <a href="mailto:' +
              e(x.email) +
              '">Email</a>' +
              form("profile", "Update", hidden("id", x.id) + profile(x)) +
              (admin
                ? form(
                    "assign",
                    "Assign",
                    hidden("id", x.id) +
                      select(
                        "agent",
                        "Agent",
                        [
                          ["", "Unassigned"],
                          ...agents
                            .filter((a) => a.active)
                            .map((a) => [a.id, a.name]),
                        ],
                        x.agent,
                      ),
                  )
                : ""),
          ),
        )
        .join("") || "No customers",
    ) +
    (c.alerts === "On"
      ? box(
          "Notifications · recent activity",
          events.slice(0, 15).map(line).join("") || "No updates",
        )
      : "") +
    "<h2>Applications</h2><form action=/portal>" +
    field(
      "search",
      "Customer, reference or product",
      q.get("search"),
      "search",
      "",
    ) +
    select("filter", "Status", ["All", ...statuses], q.get("filter")) +
    "<button>Filter</button></form>" +
    (loans
      .filter(
        (l) =>
          (!q.get("filter") ||
            q.get("filter") === "All" ||
            l.status === q.get("filter")) &&
          [l.id, l.name, l.productName]
            .join(" ")
            .toLowerCase()
            .includes((q.get("search") || "").toLowerCase()),
      )
      .map((l) => {
        const f = (path, label, body = "") =>
          form(path, label, hidden("loan", l.id) + body);
        return box(
          "#" +
            l.id +
            " · " +
            l.name +
            " · " +
            l.productName +
            " · " +
            l.status,
          "<p>Customer #" +
            l.uid +
            " · ₹" +
            l.amount +
            " · Age " +
            l.age +
            " " +
            e(l.gender) +
            " · Monthly income ₹" +
            l.income +
            "</p>" +
            (staff
              ? f(
                  "status",
                  "Update",
                  select("body", "Status", statuses, l.status),
                ) +
                f("note", "Save privately", field("body", "Internal note")) +
                f(
                  "request",
                  "Request documents",
                  field("body", "Missing documents"),
                ) +
                f(
                  "follow",
                  "Schedule follow-up",
                  field("body", "Follow-up date", "", "date"),
                ) +
                f("summary", "Summarise case")
              : "<p>Only upload requested files. Mask Aadhaar. Review here does not verify identity.</p>" +
                f(
                  "upload",
                  "Upload",
                  select("kind", "Document", types) +
                    field(
                      "file",
                      "PDF or JPEG up to 5 MiB",
                      "",
                      "file",
                      'required accept="application/pdf,image/jpeg"',
                    ) +
                    field(
                      "consent",
                      "I consent to storage and review for this application",
                      "yes",
                      "checkbox",
                    ),
                )) +
            all(
              "select id,kind,status,data is null expired from docs where loan=?",
              l.id,
            )
              .map(
                (d) =>
                  "<article>" +
                  e(d.kind) +
                  " · " +
                  e(d.status) +
                  (d.expired
                    ? " · Removed"
                    : f("link", "Download", hidden("doc", d.id)) +
                      (staff
                        ? f(
                            "verify",
                            "Save review",
                            hidden("doc", d.id) +
                              select("body", "Review", [
                                "Reviewed",
                                "Resubmit",
                              ]),
                          )
                        : "")) +
                  "</article>",
              )
              .join("") +
            f(
              "message",
              "Send",
              field("body", staff ? "Message customer" : "Message team"),
            ) +
            "<h3>History (UTC)</h3>" +
            events
              .filter((x) => x.loan === l.id)
              .map(line)
              .join(""),
        );
      })
      .join("") || "No matching applications") +
    help
  );
}
export function page(path, u, q) {
  const login =
    "<section class=grid><article><h2>Sign in</h2>" +
    (q.has("registered")
      ? "Account created. Sign in to continue."
      : "Customer, employee or administrator") +
    form("login", "Sign in", field("email", "Email", "", "email") + pass) +
    "</article><article><h2>Create account</h2>" +
    form("register", "Register", profile() + pass) +
    "</article></section>";
  const body = Object.hasOwn(titles, path)
    ? landing(path)
    : path === "portal"
      ? dashboard(u, q)
      : path === "apply" && u?.role === "Customer"
        ? "<article><h2>Apply · " +
          e(u.name) +
          "</h2>" +
          form(
            "apply",
            "Submit application",
            picker(q.get("id")) +
              num("age", "Age", 18, 120) +
              select("gender", "Gender", [
                "Prefer not to say",
                "Female",
                "Male",
                "Other",
              ]) +
              num("income", "Monthly income (₹)", 0) +
              num("amount", "Requested amount (₹)"),
          ) +
          "</article>"
        : u
          ? dashboard(u, q)
          : login;
  return `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><meta name="theme-color" content="#123e35"><link rel="manifest" href="/app.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png"><title>Time Matter Digital Finance | ${titles[path] || path}</title><link rel=stylesheet href=/style.css><script defer src=/tools.js></script><header><a href=/><img src=/logo.jpg alt="Time Matter Digital Finance"></a><button class=menuToggle type=button aria-expanded=false aria-controls=siteNav>Menu</button><nav id=siteNav aria-label="Main">${navigation(path)}</nav><a class=btn href=/portal>${u ? "Dashboard" : "Sign in"} ↗</a></header><main>${body}</main><footer><button type=button id=installApp hidden>Install app</button><b>Time Matter Digital Finance</b><a href=/eligibility>Eligibility</a><a href=/assistant>Assistant</a><a href=/contact>Contact us</a><a href=tel:8898576593>8898576593</a></footer></html>`;
}
