function calculate(p, rate, n) {
  const r = rate / 1200;
  return r ? (p * r) / -Math.expm1(-n * Math.log1p(r)) : p / n;
}
if (typeof document === "undefined") globalThis.calculate = calculate;
else {
  if ("serviceWorker" in navigator && /^(https?:)$/.test(location.protocol)) {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(() => console.warn("Offline mode unavailable"));
  }
  const install = document.querySelector("#installApp");
  if (install) {
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      install.hidden = false;
      install.onclick = async () => {
        install.hidden = true;
        await event.prompt();
      };
    });
    window.addEventListener("appinstalled", () => (install.hidden = true));
  }
  const menu = document.querySelector(".menuToggle");
  if (menu) {
    const header = menu.closest("header");
    const setOpen = (open) => menu.setAttribute("aria-expanded", String(open));
    header.classList.add("enhanced");
    matchMedia("(max-width:960px)").addEventListener("change", () =>
      setOpen(false),
    );
    window.addEventListener("pageshow", () => setOpen(false));
    menu.addEventListener("click", () =>
      setOpen(menu.getAttribute("aria-expanded") !== "true"),
    );
    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        menu.getAttribute("aria-expanded") === "true"
      ) {
        setOpen(false);
        menu.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (!header.contains(event.target) || event.target.closest("a"))
        setOpen(false);
    });
    header.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !header.contains(event.relatedTarget))
        setOpen(false);
    });
  }
  for (const image of document.querySelectorAll(".servicePhoto")) {
    const hideBrokenPhoto = () => (image.hidden = true);
    image.addEventListener("error", hideBrokenPhoto);
    if (image.complete && !image.naturalWidth) hideBrokenPhoto();
  }
  const calc = document.querySelector("#calc");
  const money = (v) =>
    v.toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });
  if (calc) {
    const el = calc.elements,
      out = calc.querySelector("output"),
      note = document.querySelector("#estimateText");
    const estimate = document.querySelector("#estimate");
    if (estimate.hidden)
      for (const input of estimate.querySelectorAll("input,select"))
        input.disabled = true;
    calc.onsubmit = (event) => event.preventDefault();
    calc.oninput = () => {
      const val = (k) => +el[k].value;
      const valid = (k) => el[k].checkValidity();
      const p = val("amount"),
        n = val("term") * (el.unit.value === "Years" ? 12 : 1);
      const explain = document.querySelector("#explain");
      explain.hidden = true;
      note.textContent =
        "Enter income, employment and obligations, including zero if applicable. Indicative only.";
      if (!["amount", "term", "rate"].every(valid) || n > 600) {
        out.textContent =
          "Enter a positive amount, annual rate (0–100%) and up to 600 months.";
        return;
      }
      const emi = calculate(p, val("rate"), n),
        total = emi * n;
      out.innerHTML =
        "<small>MONTHLY EMI</small><strong>" +
        money(emi) +
        "</strong>Principal " +
        money(p) +
        " · Interest " +
        money(total - p) +
        '<progress max="' +
        total +
        '" value="' +
        p +
        '" aria-label="Principal share"></progress>Total repayment ' +
        money(total);
      if (estimate.hidden) return;
      const missing = ["income", "debt", "score"].filter(
        (k) => !valid(k) || !el[k].value,
      );
      if (!el.job.selectedIndex) missing.push("employment");
      if (missing.length && missing.some((x) => x !== "score")) {
        note.textContent = "Missing or invalid — " + missing.join(", ");
        return;
      }
      const pay = emi + val("debt"),
        balance = val("income") - pay;
      explain.hidden = !explain.querySelector("form");
      explain.querySelector("input").value =
        "Explain affordability for " +
        el.product.selectedOptions[0].text +
        ". Payments " +
        (balance < 0 ? "exceed" : "do not exceed") +
        " income. Explain DTI, expenses and tenure.";
      note.textContent =
        "Payments including existing debt use " +
        ((100 * pay) / val("income")).toFixed(1) +
        "% of income. " +
        (balance < 0 ? "Shortfall " : "Remaining before living costs ") +
        money(Math.abs(balance)) +
        ". Higher income or smaller payments reduce this ratio. Explore " +
        el.product.selectedOptions[0].text +
        (el.job.selectedIndex === 2 ? " or business funding" : "") +
        ". " +
        (missing.length
          ? "Credit score omitted. "
          : "Score is self-reported and excluded. ") +
        "Illustration only. No bureau access or credit decision.";
    };
  }
  window.addEventListener("pageshow", () => {
    for (const b of document.querySelectorAll("button[data-label]"))
      b.textContent = b.dataset.label;
  });
  if (calc && location.hash === "#estimate")
    document.querySelector("#estimate").open = true;
  for (const form of document.forms)
    if (form.method === "post")
      form.addEventListener("submit", () => {
        const button = form.querySelector("button");
        button.dataset.label = button.textContent;
        button.textContent = "Working…";
      });
}
