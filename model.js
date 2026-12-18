import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
const dir = process.env.DATA_DIR || "data";
mkdirSync(dir, { recursive: true, mode: 0o700 });
export const db = new DatabaseSync(dir + "/finance.db");
db.exec("PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;");
if (!db.prepare("pragma user_version").get().user_version) {
  db.exec(readFileSync("001.sql", "utf8"));
  for (const row of [
    [
      "Personal Loan",
      "Cover personal expenses with monthly repayments.",
      "Income proof",
    ],
    [
      "Business Loan",
      "Fund equipment or working capital for your enterprise.",
      "Business records",
    ],
    ["Home Loan", "Plan the purchase of your home.", "Property papers"],
    [
      "Mortgage Loan",
      "Explore financing for real estate investments.",
      "Title papers",
    ],
    [
      "Car Loan",
      "Spread the cost of a vehicle across monthly payments.",
      "Dealer quotation",
    ],
    [
      "Corporate Loan",
      "Discuss larger funding needs for your company.",
      "Company accounts",
    ],
    ["Insurance", "Explore protection options.", "Policy details"],
    ["Credit Card", "Explore credit for everyday spending.", "Income proof"],
    [
      "Unsecured OD",
      "Manage cash flow with a flexible overdraft.",
      "Bank statements",
    ],
  ])
    db.prepare(
      "INSERT INTO products(name,description,proof) VALUES(?,?,?)",
    ).run(...row);
}
export const all = (sql, ...args) => db.prepare(sql).all(...args);
export const one = (sql, ...args) => db.prepare(sql).get(...args);
export const run = (sql, ...args) => db.prepare(sql).run(...args);
export const config = () => ({
  intro:
    "Our team helps individuals and businesses explore financing and guides them through each step of applying.",
  statuses:
    "Submitted,Under Review,Documents Required,Processing,Approved,Rejected,Disbursed",
  social: "Contact our Mumbai office for the latest updates.",
  alerts: "On",
  ...Object.fromEntries(
    all("select * from settings").map((x) => [x.key, x.value]),
  ),
});
export const types = [
  "PAN",
  "Masked Aadhaar",
  "Salary slip",
  "Bank statement",
  "Employment proof",
  "Business proof",
  "Address proof",
  "Other",
];
export const scope = (u) =>
  u.role === "Admin"
    ? "1"
    : u.role === "Employee"
      ? "u.agent=" + u.id
      : "u.id=" + u.id;
export const cases = (u) =>
  all(
    "select l.*,p.name productName,u.name from loans l join users u on l.uid=u.id join products p on p.id=l.product where " +
      scope(u) +
      " order by l.id desc",
  );
