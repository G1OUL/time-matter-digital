import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
  createCipheriv,
  createDecipheriv,
  createHmac,
} from "node:crypto";
import { one, all, run, config, cases, scope, types } from "./model.js";
import { page, escape, titles, assets } from "./views.js";
import { refresh, answer } from "./services.js";
const env = process.env,
  port = env.PORT || 3000,
  origin = env.ORIGIN || "http://localhost:" + port;
if (
  !env.SECRET ||
  env.SECRET.length < 32 ||
  (env.NODE_ENV === "production" && !env.ORIGIN?.startsWith("https://"))
)
  throw Error("Set SECRET and ORIGIN");
const hash = (s) => createHash("sha256").update(s).digest();
const key = hash(env.SECRET),
  random = () => randomBytes(32).toString("hex");
function check(ok) {
  if (!ok) throw Error("Invalid");
}
function password(p, s = random()) {
  check(p?.length >= 12 && p.length <= 128);
  return s + ":" + scryptSync(p, s, 64).toString("hex");
}
function account(b, role, agent = null) {
  check(b.name && /^\S+@\S+\.\S+$/.test(b.email) && /^\d{10}$/.test(b.phone));
  return run(
    "insert into users(name,email,phone,password,role,agent) values(?,?,?,?,?,?)",
    b.name,
    b.email.toLowerCase(),
    b.phone,
    password(b.password),
    role,
    agent,
  ).lastInsertRowid;
}
if (!one("select id from users where role='Admin'") && env.ADMIN_EMAIL)
  account(
    {
      name: "Administrator",
      phone: "8898576593",
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    },
    "Admin",
  );
function cleanup() {
  run("delete from sessions where expires<?", Date.now());
  if (+env.RETENTION_DAYS > 0)
    run(
      "update docs set data=null where data is not null and consent<datetime('now',?)",
      "-" + Number(env.RETENTION_DAYS) + " days",
    );
}
cleanup();
setInterval(cleanup, 3600000);
setInterval(
  () => refresh().catch(() => console.warn("Feed unavailable")),
  3600000,
);
const limits = new Map();
setInterval(() => limits.clear(), 60000);
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const html = (s) => {
    res.setHeader("Content-Type", "text/html;charset=utf-8");
    res.end(s);
  };
  const go = (url = "/portal") => {
    res.writeHead(303, { Location: url });
    res.end();
  };
  try {
    const url = new URL(req.url, origin),
      path = url.pathname.slice(1);
    const mime = new Map([
      ...assets.map((name) => [name, "image/jpeg"]),
      ["logo.jpg", "image/jpeg"],
      ["icon-192.png", "image/png"],
      ["icon-512.png", "image/png"],
      ["app.webmanifest", "application/manifest+json"],
      ["sw.js", "text/javascript"],
      ["style.css", "text/css"],
      ["tools.js", "text/javascript"],
    ]);
    if (mime.has(path)) {
      res.setHeader("Content-Type", mime.get(path));
      return res.end(readFileSync("public/" + path));
    }
    const token = hash(
      req.headers.cookie?.match(/(?:^|; )sid=(\w+)/)?.[1] || "",
    ).toString("hex");
    const user = () =>
      one(
        "select u.* from sessions s join users u on uid=u.id where token=? and expires>? and active=1",
        token,
        Date.now(),
      );
    const sign = (id, t) =>
      createHmac("sha256", key)
        .update(token + ":" + id + ":" + t)
        .digest("hex");
    const audit = (u, loan, kind, body) =>
      run(
        "insert into events(actor,loan,kind,body) values(?,?,?,?)",
        u.id,
        loan,
        kind,
        body,
      );
    if (req.method === "GET") {
      const u = user();
      if (path === "download") {
        const { id, t, s } = Object.fromEntries(url.searchParams);
        check(u && +t > Date.now() && s === sign(id, t));
        const d = one("select * from docs where id=?", id);
        check(d?.data && cases(u).some((l) => l.id === d.loan));
        const a = Buffer.from(d.data),
          c = createDecipheriv("aes-256-gcm", key, a.subarray(0, 12));
        c.setAAD(Buffer.from(d.loan + ":" + d.kind));
        c.setAuthTag(a.subarray(12, 28));
        const plain = Buffer.concat([c.update(a.subarray(28)), c.final()]);
        audit(u, d.loan, "Download", String(d.id));
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="document.' + d.mime + '"',
        );
        return res.end(plain);
      }
      if (path === "portal" && !u) return go("/login");
      if (
        !Object.hasOwn(titles, path) &&
        !["login", "portal", "apply"].includes(path)
      ) {
        res.statusCode = 404;
        return html("Page unavailable");
      }
      return html(page(path, u, url.searchParams));
    }
    check(req.method === "POST" && req.headers.origin === origin);
    const ip =
      env.PROXY === "1"
        ? req.headers["x-forwarded-for"]?.split(",").at(-1)
        : req.socket.remoteAddress;
    limits.set(ip, (limits.get(ip) || 0) + 1);
    check(limits.get(ip) <= 40);
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      check(size <= (path === "upload" ? 5300000 : 20000));
      chunks.push(chunk);
    }
    const b = Object.fromEntries(
      await new Response(Buffer.concat(chunks), {
        headers: { "Content-Type": req.headers["content-type"] },
      }).formData(),
    );
    for (const [k, v] of Object.entries(b))
      check(
        (k === "file" && path === "upload") ||
          (typeof v === "string" && v.length <= 1200),
      );
    if (path === "register") {
      account(b, "Customer");
      return go("/login?registered=1");
    }
    if (path === "login") {
      const a = one(
        "select * from users where email=? and active=1",
        b.email.toLowerCase(),
      );
      const candidate = password(b.password, a?.password.split(":")[0]);
      check(
        a && timingSafeEqual(Buffer.from(candidate), Buffer.from(a.password)),
      );
      const sid = random();
      run(
        "insert into sessions values(?,?,?)",
        hash(sid).toString("hex"),
        a.id,
        Date.now() + 28800000,
      );
      res.setHeader(
        "Set-Cookie",
        "sid=" +
          sid +
          "; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800" +
          (origin.startsWith("https:") ? "; Secure" : ""),
      );
      return go();
    }
    const result = (msg) =>
      html(
        '<meta charset=utf-8><meta name=viewport content="width=device-width"><link rel=stylesheet href=/style.css><main><h2>Time Matter</h2><p>' +
          escape(msg) +
          '</p><a href="/">Home</a> · <a href="/portal">Dashboard</a> · <a href="/contact">Contact us</a></main>',
      );
    if (path === "ask") return result(await answer(b.question));
    const u = user();
    check(u);
    const admin = u.role === "Admin",
      staff = u.role !== "Customer";
    if (path === "logout") {
      run("delete from sessions where token=?", token);
      return go("/");
    }
    if (path === "customer" || path === "employee") {
      check(staff && (admin || path === "customer"));
      const id = account(
        b,
        path === "customer" ? "Customer" : "Employee",
        admin ? null : u.id,
      );
      audit(u, null, "Created", String(id));
    } else if (path === "profile") {
      check(
        one("select id from users u where id=? and " + scope(u), b.id) &&
          b.name &&
          /^\d{10}$/.test(b.phone) &&
          /^\S+@\S+\.\S+$/.test(b.email),
      );
      run(
        "update users set name=?,phone=?,email=? where id=?",
        b.name,
        b.phone,
        b.email.toLowerCase(),
        b.id,
      );
      audit(u, null, "Profile", b.id);
    } else if (path === "apply") {
      const valid = (x, min, max) =>
        Number.isSafeInteger(+x) && +x >= min && +x <= max;
      check(
        !staff &&
          valid(b.age, 18, 120) &&
          valid(b.amount, 1, 1e11) &&
          valid(b.income, 0, 1e11) &&
          b.gender.length < 30,
      );
      const id = run(
        "insert into loans(uid,product,amount,age,gender,income,status) values(?,?,?,?,?,?,'Submitted')",
        u.id,
        b.product,
        +b.amount,
        +b.age,
        b.gender,
        +b.income,
      ).lastInsertRowid;
      audit(u, id, "Status", "Submitted");
    } else if (
      [
        "upload",
        "link",
        "verify",
        "status",
        "note",
        "message",
        "follow",
        "summary",
        "request",
      ].includes(path)
    ) {
      const l = cases(u).find((x) => x.id === +b.loan);
      check(l);
      if (path === "upload") {
        check(
          !staff &&
            types.includes(b.kind) &&
            b.consent === "yes" &&
            b.file.size <= 5242880,
        );
        const data = Buffer.from(await b.file.arrayBuffer());
        check(
          user() &&
            one(
              "select count(*) n from docs where loan=? and data is not null",
              l.id,
            ).n < 20,
        );
        const mime =
          data.toString("ascii", 0, 5) === "%PDF-" && data.includes("%%EOF")
            ? "pdf"
            : data.toString("hex", 0, 3) === "ffd8ff" &&
                data.toString("hex", data.length - 2) === "ffd9"
              ? "jpg"
              : null;
        check(
          mime &&
            b.file.type === (mime === "pdf" ? "application/pdf" : "image/jpeg"),
        );
        const iv = randomBytes(12),
          c = createCipheriv("aes-256-gcm", key, iv);
        c.setAAD(Buffer.from(l.id + ":" + b.kind));
        const crypt = Buffer.concat([c.update(data), c.final()]);
        run(
          "insert into docs(loan,kind,mime,data) values(?,?,?,?)",
          l.id,
          b.kind,
          mime,
          Buffer.concat([iv, c.getAuthTag(), crypt]),
        );
        audit(u, l.id, "Upload", b.kind);
      } else if (path === "link" || path === "verify") {
        const d = one(
          "select id,kind from docs where loan=? and id=? and data is not null",
          l.id,
          b.doc,
        );
        check(d);
        if (path === "link") {
          const t = Date.now() + 60000;
          return go("/download?id=" + d.id + "&t=" + t + "&s=" + sign(d.id, t));
        }
        check(staff && ["Reviewed", "Resubmit"].includes(b.body));
        run("update docs set status=? where id=?", b.body, d.id);
        audit(u, l.id, "Document", d.kind + " " + b.body);
      } else {
        check(staff || path === "message");
        if (path === "summary") {
          audit(u, l.id, "Summary", "Requested");
          return result(
            await answer(
              l.productName +
                " / " +
                l.status +
                " / Documents " +
                all("select kind,status from docs where loan=?", l.id)
                  .map((d) => d.kind + " " + d.status)
                  .join(", "),
              true,
            ),
          );
        }
        check(b.body?.trim());
        if (path === "status" || path === "request") {
          const status = path === "request" ? "Documents Required" : b.body;
          check(config().statuses.split(",").includes(status));
          run("update loans set status=? where id=?", status, l.id);
        }
        audit(u, l.id, path, b.body);
      }
    } else {
      check(admin);
      if (path === "assign") {
        check(
          !b.agent ||
            one(
              "select id from users where role='Employee' and active and id=?",
              b.agent,
            ),
        );
        run(
          "update users set agent=? where id=? and role='Customer'",
          b.agent || null,
          b.id,
        );
      } else if (path === "toggle") {
        run(
          "update users set active=1-active where role='Employee' and id=?",
          b.id,
        );
        run("delete from sessions where uid=?", b.id);
      } else if (path === "product") {
        check(b.name && b.description && b.proof);
        run(
          "insert into products values(?,?,?,?) on conflict(id) do update set name=excluded.name,description=excluded.description,proof=excluded.proof",
          b.id || null,
          b.name,
          b.description,
          b.proof,
        );
      } else if (path === "settings") {
        check(
          ["Submitted", "Documents Required"].every((x) =>
            b.statuses.split(",").includes(x),
          ),
        );
        for (const k of Object.keys(config()))
          run("insert or replace into settings values(?,?)", k, b[k]);
      } else if (path === "refresh") await refresh();
      else check(false);
      audit(u, null, path, b.id || "Updated");
    }
    go();
  } catch (e) {
    res.statusCode = 400;
    console.warn("Request failed", e.code || e.name);
    html(
      '<p>Request could not be completed. Check access, credentials, form values or integration settings.</p><a href="/">Home</a> | <a href="/portal">Dashboard</a>',
    );
  }
}).listen(port, env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
