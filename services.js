import { db, run, all } from "./model.js";
const env = process.env;
export async function refresh() {
  if (!env.META_VERSION || !env.META_TOKEN) throw Error("Meta unavailable");
  let count = 0;
  for (const [id, endpoint] of [
    [env.IG_ID, "media?fields=caption,permalink"],
    [env.FB_ID, "posts?fields=message,permalink_url"],
  ]) {
    if (!id) continue;
    const r = await fetch(
      "https://graph.facebook.com/" +
        env.META_VERSION +
        "/" +
        id +
        "/" +
        endpoint +
        "&limit=4",
      {
        headers: { Authorization: "Bearer " + env.META_TOKEN },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!r.ok) continue;
    for (const p of (await r.json()).data) {
      const url = p.permalink || p.permalink_url;
      if (!/^https:\/\/([\w-]+\.)*(facebook|instagram)\.com\//i.test(url))
        continue;
      run(
        "insert or replace into posts values(?,?)",
        url,
        (p.caption || p.message || "View post").slice(0, 260),
      );
      count++;
    }
  }
  if (!count) throw Error("No posts");
  db.exec(
    "delete from posts where rowid not in (select rowid from posts order by rowid desc limit 8)",
  );
}
export async function answer(question, summary = false) {
  const products = all("select * from products");
  const instructions =
    "Explain affordability, DTI, these products and possible documents " +
    JSON.stringify(products) +
    ". Register, sign in, apply, then check dashboard requests. Use EMI calculator for estimates. Refer missing terms to support. Never approve, verify identity or request personal data. " +
    (summary ? "Summarise case and flag missing items only." : "");
  if (env.AI_KEY && env.AI_MODEL)
    try {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.AI_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: env.AI_MODEL,
          store: false,
          messages: [
            { role: "system", content: instructions },
            { role: "user", content: question },
          ],
        }),
        signal: AbortSignal.timeout(12000),
      });
      const text = (await r.json()).choices?.[0]?.message?.content;
      if (text) return text;
    } catch {}
  if (summary)
    return question + " — Check outstanding requests with the applicant.";
  return (
    products
      .filter((p) =>
        question.toLowerCase().includes(p.name.split(" ")[0].toLowerCase()),
      )
      .map((p) => p.description + " Ask about " + p.proof + ". ")
      .join("") +
    "Monthly obligations divided by income give your debt-to-income ratio. Include living expenses when planning repayments. Use the EMI calculator with your own rate. Register and sign in to apply. Check application history for document requests or message your agent. Contact support for terms."
  );
}
