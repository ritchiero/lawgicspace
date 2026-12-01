/* Lawgic Space: configurador de la pagina (horario + formacion) y enlace con el recorrido 3D. */
(function () {
  const PLANS = { medio: { label: "Medio día", horas: 5, precio: 15000 }, dia: { label: "Día completo", horas: 12, precio: 30000 } };
  const FORMS = { sillas: { label: "Auditorio", seats: 50 }, mesas: { label: "Workshop", seats: 48 }, herradura: { label: "Herradura", seats: 24 } };
  const space = window.__space;
  if (space && space.configs) for (const key in FORMS) if (space.configs[key]) FORMS[key].seats = space.configs[key].seats;
  const state = { plan: "medio", form: "sillas" };
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
  const money = (n) => "$" + n.toLocaleString("en-US") + " MXN";
  const stage = $("#stage");

  // ---------- galeria con pestanas; el 3D es una pestana mas
  function showTab(id) {
    for (const p of $$(".panel")) p.dataset.on = p.dataset.panel === id ? "1" : "0";
    for (const b of $$("[data-tab]")) { const on = b.dataset.tab === id; b.dataset.on = on ? "1" : "0"; b.setAttribute("aria-selected", on); }
    if (id === "3d" && space) space.resize();
  }
  for (const b of $$("[data-tab]")) b.addEventListener("click", () => showTab(b.dataset.tab));
  const see = (zone) => { showTab("3d"); if (space) space.goTo(zone); if (stage.getBoundingClientRect().top < 0 || stage.getBoundingClientRect().bottom > innerHeight) stage.scrollIntoView({ block: "center" }); };
  for (const b of $$("[data-see]")) b.addEventListener("click", () => see(b.dataset.see));
  // el visor avisa su modo para acomodar el minimapa
  new MutationObserver(() => { stage.dataset.mode = document.body.dataset.mode || "iso"; }).observe(document.body, { attributes: true, attributeFilter: ["data-mode"] });

  // ---------- plantas pequenas de cada formacion, a escala del salon (10.36 x 11.03 m)
  function plan(svg, key) {
    const k = 17, ox = 16, oy = 12, W = 11.03, D = 10.36;
    const r = (x, y, w, h, fill, rx) => `<rect x="${(ox + x * k).toFixed(1)}" y="${(oy + y * k).toFixed(1)}" width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}" rx="${rx || 1}" fill="${fill}"/>`;
    let out = `<rect x="${ox}" y="${oy}" width="${W * k}" height="${D * k}" rx="6" fill="#fff" stroke="#dcdad1"/>`;
    out += r(W / 2 - 3.95, 0.05, 7.9, 0.6, "#a9793f", 2) + r(W / 2 - 2.5, 0.12, 5, 0.28, "#0f3a33", 1) + r(W / 2 - 3, 0.66, 6, 2, "#d9b78a", 2);
    const seat = (x, y) => r(x - 0.2, y - 0.2, 0.4, 0.4, "#17181a", 2);
    const yc = W / 2;
    if (key === "sillas") for (let i = 0; i < 5; i++) for (const s0 of [yc - 0.7 - 3.1, yc + 0.7]) for (let n = 0; n < 5; n++) out += seat(s0 + n * 0.62 + 0.31, D - 1.25 - i * 1.0 - 0.25);
    if (key === "mesas") for (let i = 0; i < 4; i++) for (const s0 of [yc - 0.6 - 4.4, yc + 0.6]) for (let n = 0; n < 3; n++) {
      const x = s0 + n * 1.5, y = D - 1.0 - i * 1.4;
      out += r(x, y - 0.93, 1.4, 0.35, "#6d6f6a", 1) + seat(x + 0.35, y - 0.25) + seat(x + 1.05, y - 0.25);
    }
    if (key === "herradura") {
      const by = D - 2.05;
      for (let n = 0; n < 6; n++) { const x = yc - 4.2 + n * 1.4; out += r(x, by - 0.35, 1.4, 0.35, "#6d6f6a", 1) + seat(x + 0.35, by + 0.33) + seat(x + 1.05, by + 0.33); }
      for (const sg of [-1, 1]) for (let n = 0; n < 3; n++) {
        const y = by - 0.35 - (n + 1) * 1.4, x = sg < 0 ? yc - 4.2 : yc + 4.2 - 0.35;
        out += r(x, y, 0.35, 1.4, "#6d6f6a", 1) + seat(x + (sg < 0 ? -0.33 : 0.68), y + 0.35) + seat(x + (sg < 0 ? -0.33 : 0.68), y + 1.05);
      }
    }
    svg.innerHTML = out;
  }
  for (const svg of $$("[data-plan-of]")) plan(svg, svg.dataset.planOf);

  // ---------- estado
  function render() {
    const p = PLANS[state.plan], f = FORMS[state.form];
    for (const b of $$("[data-plan]")) b.setAttribute("aria-pressed", b.dataset.plan === state.plan);
    for (const b of $$("[data-form]")) b.setAttribute("aria-pressed", b.dataset.form === state.form);
    for (const el of $$("[data-seats]")) el.firstChild.nodeValue = FORMS[el.dataset.seats].seats;
    for (const el of $$("[data-seats-text]")) el.textContent = FORMS[el.dataset.seatsText].seats + " LUGARES";
    $("#bar-sel").innerHTML = "<b>" + p.label + "</b> · " + p.horas + " horas · <b>" + f.label + "</b> [" + f.seats + "]";
    $("#bar-price").textContent = money(p.precio);
    message();
  }
  function message() {
    const p = PLANS[state.plan], f = FORMS[state.form];
    const fecha = $("#f-fecha").value, nombre = $("#f-nombre").value.trim();
    const lines = ["Hola, quiero reservar Lawgic Space.", "", "Horario: " + p.label + " (" + p.horas + " horas), " + money(p.precio), "Formación: " + f.label + ", " + f.seats + " lugares"];
    if (fecha) { const [y, m, d] = fecha.split("-"); lines.push("Fecha tentativa: " + d + "/" + m + "/" + y); }
    if (nombre) lines.push("Nombre o empresa: " + nombre);
    $("#f-texto").value = lines.join("\n");
  }
  for (const b of $$("[data-plan]")) b.addEventListener("click", () => { state.plan = b.dataset.plan; render(); });
  for (const b of $$("[data-form]")) b.addEventListener("click", () => {
    state.form = b.dataset.form; render();
    if (space) { space.setConfig(state.form); see("salon"); }
  });

  // ---------- solicitud: arma el mensaje y lo copia; no envia nada
  const sheet = $("#sheet");
  let opener = null;
  const open = (e) => { opener = e.currentTarget; message(); sheet.dataset.on = "1"; $("#f-note").textContent = "Copia el mensaje y envíalo al equipo de Lawgic."; $("#f-fecha").focus(); };
  const close = () => { sheet.dataset.on = "0"; if (opener) opener.focus(); };
  for (const b of $$("[data-open]")) b.addEventListener("click", open);
  for (const b of $$("[data-close]")) b.addEventListener("click", close);
  sheet.addEventListener("click", (e) => { if (e.target === sheet) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && sheet.dataset.on === "1") close(); });
  $("#f-fecha").addEventListener("input", message);
  $("#f-nombre").addEventListener("input", message);
  $("#f-copy").addEventListener("click", async () => {
    const t = $("#f-texto");
    try { await navigator.clipboard.writeText(t.value); $("#f-note").textContent = "Copiado. Pégalo en tu mensaje al equipo de Lawgic."; }
    catch (error) { t.focus(); t.select(); $("#f-note").textContent = "No pude copiar automáticamente. El texto ya está seleccionado: cópialo con Ctrl o Cmd + C."; }
  });
  render();
})();
