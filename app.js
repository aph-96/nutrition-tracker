const $ = (id) => document.getElementById(id),
  keys = ["protein", "calories", "carbs", "fat", "fibre"],
  labels = ["Protein", "Calories", "Carbs", "Fat", "Fibre"],
  units = ["g", " kcal", "g", "g", "g"];
const defaults = {
  protein: 115,
  calories: 2100,
  carbs: 265,
  fat: 65,
  fibre: 25,
  water: 2000,
  bottle: 1000,
  caffeine: 400,
};
let db;
try {
  db = JSON.parse(localStorage.getItem("nutrition-v1"));
} catch {}
db = db || {
  goals: { ...defaults },
  foods: [],
  meals: [],
  days: {},
  backup: null,
};
function migrate(x) {
  x.goals = { ...defaults, ...x.goals };
  x.caffeineSources ??= [
    { id: "monster", name: "Monster Ultra White (500ml)", mg: 150 },
  ];
  for (const d of Object.values(x.days)) d.caffeine ??= [];
  return x;
}
db = migrate(db);
const uid = () =>
  crypto.randomUUID?.() || Date.now().toString(36) + Math.random();
const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
let homeCategory = "All",
  homeQuery = "";
let date = dateKey(),
  page = "Home",
  draft = [],
  editing = null,
  mealEdit = null;
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const day = () =>
  (db.days[date] ??= { entries: [], water: [], caffeine: [], creatine: false });
function persist() {
  localStorage.setItem("nutrition-v1", JSON.stringify(db));
}
function go(p) {
  page = p;
  render();
  window.scrollTo(0, 0);
}
function changeDate(n) {
  let d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  date = dateKey(d);
  render();
}
const fmt = (n) => (n == null ? "—" : String(Math.round(n * 10) / 10));
const calc = (f, a = f.amount) =>
  Object.fromEntries(
    keys.map((k) => [k, f[k] == null ? null : (f[k] * a) / f.basis]),
  );
function totals(entries) {
  return Object.fromEntries(
    keys.map((k) => [k, entries.reduce((s, e) => s + (e.values[k] ?? 0), 0)]),
  );
}
function info(v) {
  return (
    keys
      .filter((k) => v[k] != null)
      .map((k) => `${fmt(v[k])}${units[keys.indexOf(k)]} ${k}`)
      .join(" · ") || "Nutrition unknown"
  );
}
function log(name, values, amount, estimated = false) {
  day().entries.push({
    id: uid(),
    name,
    values,
    amount,
    estimated,
    group: $("group")?.value || "Other",
  });
  persist();
  go("Home");
}
function group() {
  return (
    '<label>Meal<select id="group">' +
    ["Breakfast", "Lunch", "Dinner", "Snack", "Other"]
      .map((x) => `<option>${x}</option>`)
      .join("") +
    "</select></label>"
  );
}
function ring(k, t, c) {
  let i = keys.indexOf(k),
    g = db.goals[k];
  return `<div><div class="ring" style="--c:${c};--p:${Math.min(100, (t / g) * 100)}%"><div><strong>${fmt(t)}</strong><small>/ ${g}${units[i]}</small></div></div><center>${labels[i]}</center></div>`;
}
function home() {
  let d = day(),
    t = totals(d.entries),
    w = d.water.reduce((a, b) => a + b, 0);
  return `<div class="row"><button onclick="changeDate(-1)">‹</button><input style="width:auto;margin:0" type="date" value="${date}" onchange="date=this.value||dateKey();render()"><button onclick="changeDate(1)">›</button></div><section><div class="grid">${ring("protein", t.protein, "#6ee7b7")}${ring("calories", t.calories, "#6ee7b7")}</div>${keys
    .slice(2)
    .map(
      (k) =>
        `<p>${k} <small>${fmt(t[k])} / ${db.goals[k]}g</small><progress value="${t[k]}" max="${db.goals[k]}"></progress></p>`,
    )
    .join(
      "",
    )}${d.entries.some((e) => keys.some((k) => e.values[k] == null)) ? "<small>Totals include known values only; some nutrients are missing.</small>" : ""}</section>${homeLibrary()}<div class="grid hydration"><section><h3>💧 Water</h3><strong>${fmt(w / 1000)} L</strong><small>of ${fmt(db.goals.water / 1000)} L</small><progress value="${w}" max="${db.goals.water}"></progress><div class="water-actions"><button onclick="water(db.goals.bottle)">+ Full refill</button><button onclick="water(db.goals.bottle/2)">+ Half refill</button><button onclick="customWater()">Custom</button><button onclick="day().water.pop();persist();render()">Undo</button></div></section>${caffeineCard(d)}</div><section><label><input type="checkbox" ${d.creatine ? "checked" : ""} onchange="day().creatine=this.checked;persist()"> Creatine taken today</label></section><button class="primary" onclick="editing=null;go('Calculate')">+ Add food</button><button onclick="go('Foods')">Saved foods</button><button onclick="go('Meals')">Saved meals</button><section><h2>Food log</h2>${d.entries.map((e) => `<article><div class="row"><b>${esc(e.name)}</b><small>${esc(e.group)}</small></div><small>${esc(e.amount)} ${e.estimated ? "· Estimated" : ""}</small><p>${info(e.values)}</p><button onclick="editEntry('${e.id}')">Edit</button><button onclick="removeEntry('${e.id}')">Delete</button></article>`).join("") || "<small>No food logged yet.</small>"}<button onclick="copyYesterday()">Copy yesterday’s food</button></section>`;
}
function water(n) {
  if (n > 0 && Number.isFinite(n)) {
    day().water.push(n);
    persist();
    render();
  }
}
function customWater() {
  water(Number(prompt("Water in ml")));
}
function removeEntry(id) {
  if (confirm("Delete entry?")) {
    day().entries = day().entries.filter((e) => e.id !== id);
    persist();
    render();
  }
}
function copyYesterday() {
  let d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() - 1);
  let e = db.days[dateKey(d)]?.entries || [];
  if (e.length && confirm("Add all yesterday’s food to this day?")) {
    day().entries.push(...e.map((x) => ({ ...x, id: uid() })));
    persist();
    render();
  }
}
function editEntry(id) {
  let e = day().entries.find((x) => x.id === id);
  let n = prompt("Food name", e.name);
  if (n === null) return;
  let vals = {};
  for (let k of keys) {
    let v = prompt(k + " (blank = unknown)", e.values[k] ?? "");
    if (v === null) return;
    if (v !== "" && (!Number.isFinite(+v) || +v < 0))
      return alert("Invalid value");
    vals[k] = v === "" ? null : +v;
  }
  e.name = n;
  e.values = vals;
  persist();
  render();
}
function calculator() {
  let f = editing || {
    name: "",
    amount: 100,
    basis: 100,
    unit: "g",
    state: "As sold",
  };
  return `<section><h2>Food calculator</h2><label>Name<input id="fname" value="${esc(f.name)}"></label><div class="grid"><label>Amount eaten<input id="amount" type="number" min="0.01" step="any" value="${f.amount}"></label><label>Unit<select id="unit">${["g", "ml", "items", "slices", "scoops", "portions"].map((x) => `<option ${f.unit === x ? "selected" : ""}>${x}</option>`).join("")}</select></label></div><label>Preparation<select id="state">${["As sold", "Raw / dry", "Cooked"].map((x) => `<option ${f.state === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Label values are for this amount (same unit)<input id="basis" type="number" min="0.01" step="any" value="${f.basis}"></label><small>Use 100 for per 100g/ml, or 1 for per item. Match the label’s raw/cooked state to your measurement.</small><div class="grid">${keys.map((k, i) => `<label>${labels[i]} (${units[i].trim()})<input id="${k}" type="number" min="0" step="any" placeholder="Unknown" value="${f[k] ?? ""}"></label>`).join("")}</div><label><input id="estimated" type="checkbox"> Estimated portion</label>${categoryFields(f)}${group()}<p id="result"></p><button class="primary" onclick="submitFood('log')">Log food</button><button onclick="submitFood('save')">Save to My Foods</button><button onclick="submitFood('both')">Save & log</button><button onclick="editing=null;render()">Clear</button></section>`;
}
function readFood() {
  let f = {
    id: editing?.id || uid(),
    name: $("fname").value.trim(),
    amount: +$("amount").value,
    basis: +$("basis").value,
    unit: $("unit").value,
    state: $("state").value,
    categories: readCategories(),
  };
  for (let k of keys) f[k] = $(k).value === "" ? null : +$(k).value;
  return f;
}
function valid(f) {
  return (
    f.name &&
    f.amount > 0 &&
    f.basis > 0 &&
    keys.every((k) => f[k] == null || (Number.isFinite(f[k]) && f[k] >= 0))
  );
}
function preview() {
  let f = readFood();
  $("result").textContent = f.basis > 0 && f.amount > 0 ? info(calc(f)) : "";
}
function submitFood(mode) {
  let f = readFood();
  if (!valid(f))
    return alert("Enter a name, positive amounts and valid nutrition values.");
  if (mode !== "log") {
    db.foods = db.foods.filter((x) => x.id !== f.id);
    db.foods.push(f);
    persist();
  }
  editing = null;
  if (mode !== "save")
    log(
      f.name,
      calc(f),
      `${f.amount} ${f.unit} · ${f.state}`,
      $("estimated").checked,
    );
  else go("Foods");
}
function foods() {
  return `<h2>My Foods</h2><button onclick="openQuickImport()">Import JSON</button><button onclick="editing=null;go('Calculate')">+ New food</button><input placeholder="Search foods" oninput="filterCards(this.value)">${group()}<section>${db.foods.map((f) => `<article data-search="${esc(f.name.toLowerCase())}"><b>${esc(f.name)}</b>${categoryButton(f, "foods")}<p><small>${f.amount} ${esc(f.unit)} · ${esc(f.state)} · ${info(calc(f))}</small></p><button onclick="quick('${f.id}')">Quick add</button><button onclick="quick('${f.id}',true)">Adjust portion</button><button onclick="editing=db.foods.find(x=>x.id==='${f.id}');go('Calculate')">Edit</button><button onclick="del('foods','${f.id}')">Delete</button></article>`).join("") || "No saved foods yet."}</section>`;
}
function filterCards(q) {
  document
    .querySelectorAll("[data-search]")
    .forEach((e) => (e.hidden = !e.dataset.search.includes(q.toLowerCase())));
}
function quick(id, adjust = false) {
  let f = db.foods.find((x) => x.id === id),
    a = adjust ? Number(prompt(`Amount (${f.unit})`, f.amount)) : f.amount;
  if (a > 0) log(f.name, calc(f, a), `${a} ${f.unit} · ${f.state}`, adjust);
}
function del(type, id) {
  if (confirm("Delete saved item? Existing logs are kept.")) {
    db[type] = db[type].filter((x) => x.id !== id);
    persist();
    render();
  }
}
function meals() {
  return `<h2>My Meals</h2><button onclick="openQuickImport()">Import JSON</button>${group()}<section>${db.meals.map((m) => `<article><b>${esc(m.name)}</b>${categoryButton(m, "meals")}<p>${info(mealValues(m, 1))} per portion</p><button onclick="logMeal('${m.id}')">Log portion</button><button onclick="loadMeal('${m.id}')">Edit</button><button onclick="del('meals','${m.id}')">Delete</button></article>`).join("") || "No saved meals yet."}</section><section><h3>${mealEdit ? "Edit" : "Create"} meal</h3><label>Name<input id="mname" value="${esc(mealEdit?.name || "")}"></label><label>Batch portions<input id="portions" type="number" min="0.1" step="any" value="${mealEdit?.portions || 1}"></label>${categoryFields(mealEdit)}<label>Ingredient<select id="ingredient">${db.foods.map((f) => `<option value="${f.id}">${esc(f.name)} (${esc(f.unit)})</option>`).join("")}</select></label><button onclick="addIngredient()">Add ingredient</button>${draft.map((f, i) => `<article>${esc(f.name)} · ${f.amount} ${esc(f.unit)} <button onclick="draft.splice(${i},1);keepMeal();render()">Remove</button><small>${info(calc(f))}</small></article>`).join("")}<button class="primary" onclick="saveMeal()">Save meal</button><button onclick="draft=[];mealEdit=null;render()">Clear</button><p><small>Save ingredients in My Foods first. Amounts are for the whole batch.</small></p></section>`;
}
function keepMeal() {
  mealEdit = {
    ...mealEdit,
    name: $("mname").value,
    portions: +$("portions").value,
    categories: readCategories(),
  };
}
function addIngredient() {
  let f = db.foods.find((x) => x.id === $("ingredient").value);
  if (!f) return alert("Save a food first.");
  let a = Number(prompt(`Batch amount (${f.unit})`, f.amount));
  if (a > 0) {
    keepMeal();
    draft.push({ ...f, amount: a });
    render();
  }
}
function mealValues(m, a) {
  return Object.fromEntries(
    keys.map((k) => [
      k,
      m.ingredients.some((f) => f[k] == null)
        ? null
        : (m.ingredients.reduce((s, f) => s + calc(f)[k], 0) * a) / m.portions,
    ]),
  );
}
function saveMeal() {
  keepMeal();
  if (!mealEdit.name.trim() || !(mealEdit.portions > 0) || !draft.length)
    return alert("Enter a name, portions and ingredients.");
  let m = { ...mealEdit, id: mealEdit.id || uid(), ingredients: draft };
  db.meals = db.meals.filter((x) => x.id !== m.id);
  db.meals.push(m);
  draft = [];
  mealEdit = null;
  persist();
  render();
}
function loadMeal(id) {
  mealEdit = db.meals.find((x) => x.id === id);
  draft = mealEdit.ingredients.map((x) => ({ ...x }));
  render();
}
function logMeal(id) {
  let m = db.meals.find((x) => x.id === id),
    a = Number(prompt("Portions eaten", 1));
  if (a > 0) log(m.name, mealValues(m, a), `${a} portion(s)`);
}
function history() {
  let dates = Object.keys(db.days)
    .filter((d) => {
      let x = db.days[d];
      return (
        x.entries.length || x.water.length || x.caffeine?.length || x.creatine
      );
    })
    .sort()
    .reverse();
  let week = dates.filter((d) => {
    let diff =
      (new Date(dateKey() + "T12:00:00") - new Date(d + "T12:00:00")) /
      86400000;
    return diff >= 0 && diff < 7 && db.days[d].entries.length;
  });
  return `<h2>History</h2><section><h3>Last 7 days — logged food days only</h3>${keys.map((k) => `<p>${k}: ${week.length ? fmt(week.reduce((s, d) => s + totals(db.days[d].entries)[k], 0) / week.length) : "—"}</p>`).join("")}<small>Known values only; ${week.length} logged days.</small></section>${dates.map((d) => `<section onclick="date='${d}';go('Home')"><b>${d}</b><p>${info(totals(db.days[d].entries))}</p><small>Water ${db.days[d].water.reduce((a, b) => a + b, 0)}ml · Caffeine ${caffeineTotal(db.days[d])}mg · Creatine ${db.days[d].creatine ? "✓" : "—"}</small></section>`).join("")}`;
}
function caffeineTotal(d) {
  return (d.caffeine || []).reduce((a, b) => a + b.mg, 0);
}
let cafChoice = "monster",
  cafServing = "1";
function caffeineCard(d) {
  let total = caffeineTotal(d),
    sources = db.caffeineSources;
  if (!sources.some((x) => x.id === cafChoice))
    cafChoice =
      sources.find((x) => x.id === "monster")?.id || sources[0]?.id || "";
  return `<section class="caffeine"><h3>⚡ Caffeine</h3><strong>${fmt(total)} mg</strong><small>Limit: ${db.goals.caffeine} mg</small><progress value="${total}" max="${db.goals.caffeine}"></progress>${total > db.goals.caffeine ? '<small class="danger">Above daily limit</small>' : ""}<select aria-label="Caffeine source" id="cafSource" onchange="cafChoice=this.value">${sources.map((x) => `<option value="${esc(x.id)}" ${x.id === cafChoice ? "selected" : ""}>${esc(x.id === "monster" ? "Monster Ultra White" : x.name)} (${x.mg}mg)</option>`).join("")}</select><div class="caf-actions"><button ${sources.length ? "" : "disabled"} onclick="addCaffeine()">+ Add</button><button onclick="openCaffeine()" aria-label="Caffeine options">Options</button></div></section>`;
}
function openCaffeine() {
  let dialog = $("cafDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "cafDialog";
    document.body.append(dialog);
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }
  dialog.innerHTML = `<div class="row"><h2>Caffeine options</h2><button onclick="$('cafDialog').close()" aria-label="Close">✕</button></div><label>Serving size<select id="cafPortion" onchange="cafServing=this.value"><option value="1" ${cafServing === "1" ? "selected" : ""}>Full serving</option><option value="0.5" ${cafServing === "0.5" ? "selected" : ""}>Half serving</option></select></label><button onclick="$('cafDialog').close();addCaffeine()">Log selected serving</button><button onclick="customCaffeine();openCaffeine()">Custom amount</button><button onclick="$('cafDialog').close();go('Settings')">Manage sources</button><h3>Today's caffeine log</h3>${
    day()
      .caffeine.map(
        (x, i) =>
          `<article><small>${esc(x.name)} · ${fmt(x.mg)}mg · ${esc(x.time || "")}</small><button onclick="day().caffeine.splice(${i},1);persist();render();openCaffeine()">Remove</button></article>`,
      )
      .join("") || "<small>No caffeine logged.</small>"
  }`;
  if (!dialog.open) dialog.showModal();
}
function recordCaffeine(name, mg) {
  if (!name || !Number.isFinite(mg) || mg <= 0)
    return alert("Enter a positive caffeine amount.");
  day().caffeine.push({
    name,
    mg,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  });
  persist();
  render();
}
function addCaffeine() {
  let x = db.caffeineSources.find((x) => x.id === $("cafSource").value);
  if (x) {
    let portion = Number(cafServing);
    cafServing = "1";
    recordCaffeine(x.name, x.mg * portion);
  }
}
function customCaffeine() {
  let name = prompt("Drink or supplement name");
  if (!name) return;
  recordCaffeine(name, Number(prompt("Caffeine in mg")));
}
function caffeineSettings() {
  return `<section><h2>Saved caffeine sources</h2><small>Check the packaging for caffeine per serving. Use 0.5 servings for half.</small>${db.caffeineSources.map((x, i) => `<article>${esc(x.name)} · ${x.mg}mg <button onclick="editCaffeine(${i})">Edit</button><button onclick="db.caffeineSources.splice(${i},1);persist();render()">Delete</button></article>`).join("")}<button onclick="editCaffeine(-1)">+ Add source</button></section>`;
}
function editCaffeine(i) {
  let x = db.caffeineSources[i],
    name = prompt("Source name", x?.name || "");
  if (!name) return;
  let mg = Number(prompt("Caffeine per serving (mg)", x?.mg || ""));
  if (!Number.isFinite(mg) || mg <= 0) return alert("Enter a positive amount.");
  let item = { id: x?.id || uid(), name, mg };
  if (x) db.caffeineSources[i] = item;
  else db.caffeineSources.push(item);
  persist();
  render();
}
function settings() {
  return `<section><h2>Daily goals</h2>${Object.keys(defaults)
    .map(
      (k) =>
        `<label>${k}<input type="number" min="1" id="goal-${k}" value="${db.goals[k]}"></label>`,
    )
    .join(
      "",
    )}<button onclick="saveGoals()">Save goals</button></section>${caffeineSettings()}<section><h2>Backups</h2><p>Last export: ${esc(db.backup || "Never")}</p><button onclick="exportData()">Export JSON</button><label>Import backup (replaces current data)<input type="file" accept=".json" onchange="importData(this.files[0])"></label><small>Data is stored on this browser only. Export regularly.</small></section>`;
}
function saveGoals() {
  let g = {};
  for (let k in defaults) {
    g[k] = +$("goal-" + k).value;
    if (!(g[k] > 0)) return alert("Goals must be positive.");
  }
  db.goals = g;
  persist();
  render();
}
function exportData() {
  db.backup = new Date().toISOString();
  persist();
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }),
  );
  a.download = "nutrition-backup-" + dateKey() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  render();
}
async function importData(file) {
  if (!file) return;
  try {
    let x = JSON.parse(await file.text());
    if (
      !x.goals ||
      !Array.isArray(x.foods) ||
      !Array.isArray(x.meals) ||
      !x.days ||
      !Object.keys(defaults)
        .filter((k) => k !== "caffeine" || k in x.goals)
        .every((k) => Number.isFinite(x.goals[k]) && x.goals[k] > 0) ||
      !x.foods.every(valid) ||
      !Object.values(x.days).every(
        (d) =>
          Array.isArray(d.entries) &&
          Array.isArray(d.water) &&
          d.entries.every((e) => e.values && typeof e.name === "string"),
      )
    )
      throw Error();
    if (confirm("Replace all current data with this backup?")) {
      db = migrate(x);
      persist();
      render();
    }
  } catch {
    alert("Invalid backup file. Current data unchanged.");
  }
}
function navIcon(i) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${['<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>', '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2"/>', '<path d="M6 3h12v18l-6-4-6 4z"/>', '<path d="M3 10h18M5 10v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-8M9 6h6M12 3v3M2 13h3m14 0h3"/>', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>', '<circle cx="12" cy="12" r="3"/><path d="m10 2-1 3-3 1-3 1 1 4-1 4 3 1 3 1 1 5h4l1-5 3-1 3-1-1-4 1-4-3-1-3-1-1-3z"/>'][i]}</svg>`;
}
function render() {
  $("backHome").hidden = page === "Home";
  $("main").innerHTML = {
    Home: home,
    Calculate: calculator,
    Foods: foods,
    Meals: meals,
    History: history,
    Settings: settings,
  }[page]();
  $("nav").innerHTML = [
    "Home",
    "Calculate",
    "Foods",
    "Meals",
    "History",
    "Settings",
  ]
    .map(
      (p, i) =>
        `<button class="${p === page ? "active" : ""}" ${p === page ? 'aria-current="page"' : ""} onclick="go('${p}')">${navIcon(i)}<span>${p}</span></button>`,
    )
    .join("");
  if (page === "Calculate") {
    $("main").oninput = preview;
    preview();
  } else $("main").oninput = null;
}
render();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./service-worker.js").catch(console.warn);

// Additive library import; never replaces daily logs or settings.
let importPlan = null;
function parseQuickImport(raw) {
  const x = JSON.parse(raw);
  if (
    !x ||
    x.type !== "nutrition-library" ||
    x.version !== 1 ||
    !Array.isArray(x.foods) ||
    !Array.isArray(x.meals) ||
    (!x.foods.length && !x.meals.length)
  )
    throw Error(
      "Expected nutrition-library version 1 with foods and meals arrays.",
    );
  const norm = (s) => s.trim().toLowerCase();
  const names = new Map(db.foods.map((f) => [norm(f.name), f]));
  const newFoods = [],
    newMeals = [],
    skipped = [],
    seen = new Set();
  const positive = (n) => typeof n === "number" && Number.isFinite(n) && n > 0;
  for (const f of x.foods) {
    if (
      !f ||
      typeof f.name !== "string" ||
      !f.name.trim() ||
      !positive(f.amount) ||
      !positive(f.basis) ||
      !["g", "ml", "items", "slices", "scoops", "portions"].includes(f.unit) ||
      !["As sold", "Raw / dry", "Cooked"].includes(f.state) ||
      !keys.every(
        (k) =>
          f[k] == null ||
          (typeof f[k] === "number" && Number.isFinite(f[k]) && f[k] >= 0),
      )
    )
      throw Error("Invalid food: " + (f?.name || "unnamed"));
    const n = norm(f.name);
    if (seen.has(n)) throw Error("Duplicate food in JSON: " + f.name);
    seen.add(n);
    if (names.has(n)) {
      skipped.push("Food: " + f.name);
      continue;
    }
    const item = {
      id: uid(),
      name: f.name.trim(),
      amount: f.amount,
      basis: f.basis,
      unit: f.unit,
      state: f.state,
      categories: cleanCategories(f.categories),
      ...Object.fromEntries(keys.map((k) => [k, f[k] ?? null])),
    };
    newFoods.push(item);
    names.set(n, item);
  }
  const mealNames = new Set(db.meals.map((m) => norm(m.name)));
  for (const m of x.meals) {
    if (
      !m ||
      typeof m.name !== "string" ||
      !m.name.trim() ||
      !positive(m.portions) ||
      !Array.isArray(m.ingredients) ||
      !m.ingredients.length
    )
      throw Error("Invalid meal: " + (m?.name || "unnamed"));
    const ingredients = m.ingredients.map((i) => {
      if (!i || typeof i.food !== "string" || !positive(i.amount))
        throw Error("Invalid ingredient in " + m.name);
      const f = names.get(norm(i.food));
      if (!f) throw Error("Missing food: " + i.food);
      if (i.unit !== f.unit)
        throw Error(
          "Unit mismatch for " + i.food + "; saved unit is " + f.unit,
        );
      return { ...f, amount: i.amount };
    });
    if (mealNames.has(norm(m.name))) {
      skipped.push("Meal: " + m.name);
      continue;
    }
    mealNames.add(norm(m.name));
    newMeals.push({
      id: uid(),
      name: m.name.trim(),
      portions: m.portions,
      categories: cleanCategories(m.categories),
      ingredients,
    });
  }
  return { newFoods, newMeals, skipped };
}
function openQuickImport() {
  let d = $("quickImport");
  if (!d) {
    d = document.createElement("dialog");
    d.id = "quickImport";
    document.body.append(d);
  }
  importPlan = null;
  d.innerHTML = `<div class="row"><h2>Import food / meal JSON</h2><button onclick="$('quickImport').close()">✕</button></div><p><small>Paste JSON from ChatGPT. Existing names are kept; nothing is logged automatically.</small></p><label>JSON<textarea id="quickJson" rows="8" placeholder="Paste JSON here" oninput="importPlan=null;$('confirmQuick').disabled=true;$('quickPreview').textContent=''" ></textarea></label><button onclick="previewQuickImport()">Preview</button><div id="quickPreview" aria-live="polite"></div><button id="confirmQuick" class="primary" disabled onclick="commitQuickImport()">Save to library</button>`;
  d.showModal();
}
function previewQuickImport() {
  try {
    importPlan = parseQuickImport($("quickJson").value);
    let p = importPlan;
    $("quickPreview").innerHTML =
      `<p>${p.newFoods.length} new foods · ${p.newMeals.length} new meals</p>` +
      p.newFoods
        .map(
          (f) =>
            `<article>${esc(f.name)}<p>${info(calc(f))} per ${f.amount} ${esc(f.unit)}</p></article>`,
        )
        .join("") +
      p.newMeals
        .map(
          (m) =>
            `<article>${esc(m.name)}<p>${info(mealValues(m, 1))} per portion</p></article>`,
        )
        .join("") +
      (p.skipped.length
        ? `<p>Existing items kept (meals use saved food values): ${esc(p.skipped.join(", "))}</p>`
        : "");
    $("confirmQuick").disabled = !(p.newFoods.length || p.newMeals.length);
  } catch (e) {
    importPlan = null;
    $("quickPreview").textContent = e.message;
    $("confirmQuick").disabled = true;
  }
}
function commitQuickImport() {
  if (!importPlan) return;
  const p = importPlan;
  db.foods.push(...p.newFoods);
  db.meals.push(...p.newMeals);
  persist();
  importPlan = null;
  $("quickImport").close();
  render();
  alert(
    "Saved " +
      p.newFoods.length +
      " foods and " +
      p.newMeals.length +
      " meals.",
  );
}

function mealCategories() {
  return ["Breakfast", "Lunch", "Dinner", "Snack"];
}
function cleanCategories(v) {
  return Array.isArray(v)
    ? mealCategories().filter((c) =>
        v.some(
          (x) => typeof x === "string" && x.toLowerCase() === c.toLowerCase(),
        ),
      )
    : [];
}
function categoryFields(item) {
  return `<fieldset class="category-fields"><legend>Saved categories (optional)</legend>${mealCategories()
    .map(
      (c) =>
        `<label><input type="checkbox" data-category="${c}" ${cleanCategories(item?.categories).includes(c) ? "checked" : ""}> ${c}</label>`,
    )
    .join("")}</fieldset>`;
}
function readCategories() {
  return [...document.querySelectorAll("input[data-category]:checked")].map(
    (e) => e.dataset.category,
  );
}
function categoryButton(item, type) {
  return `<p class="category-line"><small>${esc(cleanCategories(item.categories).join(" · ") || "Uncategorised")}</small> <button onclick="editCategories('${type}', '${esc(item.id)}')">Categories</button></p>`;
}
function editCategories(type, id) {
  let item = db[type].find((x) => x.id === id);
  if (!item) return;
  let d = $("categoryDialog");
  if (!d) {
    d = document.createElement("dialog");
    d.id = "categoryDialog";
    document.body.append(d);
  }
  d.innerHTML = `<h2>${esc(item.name)}</h2>${categoryFields(item)}<button class="primary" id="saveCategories">Save categories</button><button onclick="$('categoryDialog').close()">Cancel</button>`;
  $("saveCategories").onclick = () => {
    item.categories = [
      ...d.querySelectorAll("input[data-category]:checked"),
    ].map((e) => e.dataset.category);
    persist();
    d.close();
    if (page === "Home") refreshHomeLibrary();
    else render();
  };
  d.showModal();
}
function homeLibrary() {
  return `<section class="home-library"><h2>Quick log</h2><input id="homeSearch" type="search" placeholder="Search foods and meals…" value="${esc(homeQuery)}" oninput="homeQuery=this.value;refreshHomeLibrary()"><div id="homeTabs">${homeTabs()}</div><div id="homeItems">${homeItems()}</div></section>`;
}
function homeTabs() {
  return ["All", ...mealCategories(), "Uncategorised"]
    .map(
      (c) =>
        `<button class="${homeCategory === c ? "primary" : ""}" aria-pressed="${homeCategory === c}" onclick="homeCategory='${c}';refreshHomeLibrary()">${c}</button>`,
    )
    .join("");
}
function homeItems() {
  let q = homeQuery.trim().toLowerCase();
  return (
    ["meals", "foods"]
      .flatMap((type) =>
        db[type]
          .filter((x) => {
            let cats = cleanCategories(x.categories);
            return q
              ? x.name.toLowerCase().includes(q)
              : homeCategory === "All" ||
                  (homeCategory === "Uncategorised"
                    ? !cats.length
                    : cats.includes(homeCategory));
          })
          .map(
            (x) =>
              `<article><b>${esc(x.name)}</b><small>${type === "meals" ? "Meal" : "Food"} · ${esc(cleanCategories(x.categories).join(", ") || "Uncategorised")}</small><p>${info(type === "meals" ? mealValues(x, 1) : calc(x))}</p><button class="primary" onclick="homeLog('${type}','${esc(x.id)}')">Log</button><button onclick="editCategories('${type}','${esc(x.id)}')">Categories</button></article>`,
          ),
      )
      .join("") ||
    "<small>No matching items. Use All or assign categories to saved items.</small>"
  );
}
function refreshHomeLibrary() {
  $("homeTabs").innerHTML = homeTabs();
  $("homeItems").innerHTML = homeItems();
}
function homeLog(type, id) {
  let x = db[type].find((f) => f.id === id);
  if (!x) return;
  let d = $("homeLogDialog");
  if (!d) {
    d = document.createElement("dialog");
    d.id = "homeLogDialog";
    document.body.append(d);
  }
  let selected = mealCategories().includes(homeCategory)
    ? homeCategory
    : cleanCategories(x.categories)[0] || "Breakfast";
  d.innerHTML = `<h2>${esc(x.name)}</h2><label>Amount (${type === "meals" ? "portions" : esc(x.unit)})<input id="homeAmount" type="number" min="0.01" step="any" value="${type === "meals" ? 1 : x.amount}"></label><label>Log under<select id="group">${[...mealCategories(), "Other"].map((c) => `<option ${c === selected ? "selected" : ""}>${c}</option>`).join("")}</select></label><button class="primary" id="confirmHomeLog">Log food</button><button onclick="$('homeLogDialog').close()">Cancel</button>`;
  $("confirmHomeLog").onclick = () => {
    let a = Number($("homeAmount").value);
    if (!Number.isFinite(a) || a <= 0) return alert("Enter a positive amount.");
    let g = $("group").value;
    day().entries.push({
      id: uid(),
      name: x.name,
      values: type === "meals" ? mealValues(x, a) : calc(x, a),
      amount:
        type === "meals" ? `${a} portion(s)` : `${a} ${x.unit} · ${x.state}`,
      estimated: false,
      group: g,
    });
    persist();
    d.close();
    d.innerHTML = "";
    render();
  };
  d.addEventListener(
    "close",
    () => {
      if (!d.open) d.innerHTML = "";
    },
    { once: true },
  );
  d.showModal();
}
