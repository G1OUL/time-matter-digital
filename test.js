import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import "./public/tools.js";
test("repayment", () => {
  assert.equal(calculate(1200, 0, 12), 100);
  assert.equal(Math.round(calculate(100000, 12, 12)), 8885);
});
test("customer, staff, messaging and document isolation", async (t) => {
  const origin = "http://localhost:43189",
    password = randomUUID();
  const server = spawn(process.execPath, ["server.js"], {
    stdio: "inherit",
    env: {
      ...process.env,
      SECRET: randomUUID(),
      PORT: "43189",
      ORIGIN: origin,
      DATA_DIR: "data/" + randomUUID(),
      ADMIN_EMAIL: "admin@example.org",
      ADMIN_PASSWORD: password,
    },
  });
  t.after(() => server.kill());
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(origin);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  const account = (name) => ({
    email: name + "@example.org",
    password,
    name,
    phone: "9000000000",
  });
  async function request(path, b, cookie = "", status = b ? 303 : 200) {
    const r = await fetch(origin + "/" + path, {
      method: b ? "POST" : "GET",
      headers: { origin, cookie },
      body: b instanceof FormData ? b : b ? new URLSearchParams(b) : undefined,
      redirect: "manual",
    });
    assert.equal(r.status, status, path);
    return r;
  }
  async function login(name) {
    return (await request("login", account(name))).headers
      .get("set-cookie")
      .split(";")[0];
  }
  const admin = await login("admin");
  await request("employee", account("agent"), admin);
  const agent = await login("agent");
  for (const n of ["first", "second"]) await request("register", account(n));
  const a = await login("first"),
    b = await login("second");
  await request(
    "apply",
    { product: 1, amount: 50000, income: 30000, gender: "Other", age: 30 },
    a,
  );
  const loan = { loan: 1, body: "private note" };
  await request("note", loan, agent, 400);
  await request("assign", { id: 3, agent: 2 }, admin);
  await request("note", loan, agent);
  await request("message", loan, b, 400);
  await request("status", { loan: 1, body: "Approved" }, a, 400);
  await request("request", { loan: 1, body: "Proof" }, agent);
  for (const c of [a, b, agent, admin]) {
    const text = await (await request("portal", null, c)).text();
    assert.equal(text.includes("private note"), [agent, admin].includes(c));
  }
  const data = new FormData();
  for (const [k, v] of Object.entries({
    loan: 1,
    kind: "Other",
    consent: "yes",
  }))
    data.set(k, v);
  data.set("file", new Blob(["invalid"], { type: "image/jpeg" }), "file.jpg");
  await request("upload", data, a, 400);
  const jpg = readFileSync("public/logo.jpg");
  data.set("file", new Blob([jpg], { type: "image/jpeg" }), "file.jpg");
  await request("upload", data, a);
  const doc = { loan: 1, doc: 1 };
  await request("link", doc, b, 400);
  const url = (await request("link", doc, agent)).headers
    .get("location")
    .slice(1);
  await request(url, null, b, 400);
  assert.deepEqual(
    Buffer.from(await (await request(url, null, agent)).arrayBuffer()),
    jpg,
  );
  await request("assign", { id: 3, agent: "" }, admin);
  await request(url, null, agent, 400);
  if (process.env.BROWSER_TEST) {
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({ channel: "msedge" });
    try {
      const page = await browser.newPage();
      for (const width of [375, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });

        for (const route of [
          "",
          "services",
          "contact",
          "about",
          "faq",
          "assistant",
          "eligibility",
          "emi",
        ]) {
          const response = await page.goto(origin + "/" + route);
          assert.equal(response.status(), 200);
          assert.equal(await page.locator("h1").count(), 1, route);
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            route + " " + width,
          );
          await page.evaluate(() =>
            Promise.all(
              [...document.images].map((img) => {
                img.loading = "eager";
                return img.decode();
              }),
            ),
          );
          if (route === "services")
            assert.equal(await page.locator(".servicePhoto").count(), 9);
        }

        await page.fill("[name=amount]", "1200");
        await page.fill("[name=term]", "12");
        await page.fill("[name=rate]", "0");
        assert.match(await page.innerText("output"), /100/);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
    } finally {
      await browser.close();
    }
  }
});
