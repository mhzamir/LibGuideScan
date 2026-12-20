// GuideScan: directory of US college research guide (LibGuides) sites
const $ = (id) => document.getElementById(id);
let ROWS = [];       // [institution, state, control, level, url, hosting, shared, evidence]
let VIEW = [];
let sortCol = 1, sortDir = 1;   // default: state, then institution
let stateChart = null, typeChart = null;

const STATE_NAMES = {AK:"Alaska",AL:"Alabama",AR:"Arkansas",AZ:"Arizona",CA:"California",CO:"Colorado",CT:"Connecticut",DC:"District of Columbia",DE:"Delaware",FL:"Florida",GA:"Georgia",HI:"Hawaii",IA:"Iowa",ID:"Idaho",IL:"Illinois",IN:"Indiana",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",MA:"Massachusetts",MD:"Maryland",ME:"Maine",MI:"Michigan",MN:"Minnesota",MO:"Missouri",MS:"Mississippi",MT:"Montana",NC:"North Carolina",ND:"North Dakota",NE:"Nebraska",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NV:"Nevada",NY:"New York",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",PR:"Puerto Rico",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VA:"Virginia",VT:"Vermont",WA:"Washington",WI:"Wisconsin",WV:"West Virginia",WY:"Wyoming"};

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function safeUrl(u) {
  return /^https?:\/\//i.test(u) ? u : "#";
}
function unique(i) {
  return [...new Set(ROWS.map(r => r[i]))].filter(Boolean).sort();
}
function fillSelect(id, values, label) {
  const sel = $(id);
  values.forEach(v => {
    const o = document.createElement("option");
    o.value = v; o.textContent = label ? label(v) : v;
    sel.appendChild(o);
  });
}

async function init() {
  try {
    const res = await fetch("data.json", {cache: "no-cache"});
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    ROWS = data.rows;
    $("updated").textContent = new Date(data.updated + "T12:00:00").toLocaleDateString("en-US", {year:"numeric", month:"short", day:"numeric"});
    fillSelect("state", unique(1), v => `${v} (${STATE_NAMES[v] || v})`);
    fillSelect("control", unique(2));
    fillSelect("level", unique(3));
    fillSelect("hosting", unique(5));
    readHash();
    ["q","state","control","level","hosting"].forEach(id => $(id).addEventListener("input", update));
    $("resetBtn").addEventListener("click", () => {
      ["q","state","control","level","hosting"].forEach(id => $(id).value = "");
      update();
    });
    document.querySelectorAll("th[data-sort]").forEach(th => th.addEventListener("click", () => {
      const c = th.dataset.sort === "i" ? 1 : Number(th.dataset.sort);
      if (c === sortCol) sortDir = -sortDir; else { sortCol = c; sortDir = 1; }
      update();
    }));
    document.querySelectorAll("[data-export]").forEach(b => b.addEventListener("click", () => exportRows(b.dataset.export)));
    update();
  } catch (e) {
    $("status").textContent = "Could not load the directory (" + e.message + ").";
    $("status").classList.add("error");
  }
}

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  ["q","state","control","level","hosting"].forEach(id => { if (p.get(id)) $(id).value = p.get(id); });
}
function writeHash() {
  const p = new URLSearchParams();
  ["q","state","control","level","hosting"].forEach(id => { if ($(id).value) p.set(id, $(id).value); });
  const h = p.toString();
  history.replaceState(null, "", h ? "#" + h : location.pathname);
}

function update() {
  const q = $("q").value.trim().toLowerCase();
  const f = {1: $("state").value, 2: $("control").value, 3: $("level").value, 5: $("hosting").value};
  VIEW = ROWS.filter(r => {
    for (const k in f) if (f[k] && r[k] !== f[k]) return false;
    if (q && !(r[0].toLowerCase().includes(q) || r[4].toLowerCase().includes(q) || (STATE_NAMES[r[1]] || "").toLowerCase() === q)) return false;
    return true;
  });
  VIEW.sort((a, b) => {
    const x = a[sortCol].localeCompare(b[sortCol]) || a[0].localeCompare(b[0]);
    return x * sortDir;
  });
  writeHash();
  renderStats();
  renderTable();
  renderCharts();
  renderCloud();
}

function renderStats() {
  const n = VIEW.length;
  const states = new Set(VIEW.map(r => r[1])).size;
  const pub = VIEW.filter(r => r[2] === "Public").length;
  const priv = VIEW.filter(r => r[2].startsWith("Private")).length;
  const two = VIEW.filter(r => r[3] === "2-year").length;
  const own = VIEW.filter(r => r[5] === "Custom domain").length;
  const card = (v, l) => `<div class="stat"><b>${v.toLocaleString()}</b><span>${l}</span></div>`;
  $("stats").innerHTML = card(n, "Guide sites shown") + card(states, "States and territories") +
    card(pub, "Public") + card(priv, "Private") + card(two, "2-year colleges") + card(own, "On their own domain");
  $("status").textContent = n === ROWS.length
    ? `Showing all ${ROWS.length.toLocaleString()} institutions.`
    : `Showing ${n.toLocaleString()} of ${ROWS.length.toLocaleString()} institutions.`;
  $("status").classList.remove("error");
}

function renderTable() {
  if (!VIEW.length) {
    $("tbody").innerHTML = `<tr><td colspan="8">No institutions match these filters.</td></tr>`;
    return;
  }
  $("tbody").innerHTML = VIEW.map((r, i) => {
    const host = r[4].replace(/^https?:\/\//i, "");
    return `<tr>
      <td>${i + 1}</td>
      <td>${esc(r[0])}${r[6] ? '<span class="tag">shared</span>' : ""}</td>
      <td title="${esc(STATE_NAMES[r[1]] || "")}">${esc(r[1])}</td>
      <td>${esc(r[2])}</td>
      <td>${esc(r[3])}</td>
      <td><a href="${esc(safeUrl(r[4]))}" target="_blank" rel="noopener noreferrer">${esc(host)}</a></td>
      <td>${esc(r[5])}</td>
      <td><a href="${esc(safeUrl(r[7]))}" target="_blank" rel="noopener noreferrer nofollow">page</a></td>
    </tr>`;
  }).join("");
}

function renderCharts() {
  if (typeof Chart === "undefined") return;
  const byState = {};
  VIEW.forEach(r => byState[r[1]] = (byState[r[1]] || 0) + 1);
  const states = Object.keys(byState).sort((a, b) => byState[b] - byState[a] || a.localeCompare(b));
  if (stateChart) stateChart.destroy();
  stateChart = new Chart($("stateChart"), {
    type: "bar",
    data: {labels: states, datasets: [{label: "Guide sites", data: states.map(s => byState[s]), backgroundColor: "#0f5e6e"}]},
    options: {maintainAspectRatio: false, plugins: {legend: {display: false}, tooltip: {callbacks: {title: (t) => STATE_NAMES[t[0].label] || t[0].label}}},
      scales: {x: {ticks: {autoSkip: false, font: {size: 10}}}, y: {beginAtZero: true, ticks: {precision: 0}}}}
  });
  const combos = {};
  VIEW.forEach(r => { const k = `${r[2]}, ${r[3]}`; combos[k] = (combos[k] || 0) + 1; });
  const keys = Object.keys(combos).sort((a, b) => combos[b] - combos[a]);
  const colors = ["#0f5e6e", "#0f7b6c", "#5aa9b8", "#9fd3c7", "#e0a458", "#c8553d", "#8d99ae", "#b8c4d0"];
  if (typeChart) typeChart.destroy();
  typeChart = new Chart($("typeChart"), {
    type: "doughnut",
    data: {labels: keys, datasets: [{data: keys.map(k => combos[k]), backgroundColor: keys.map((_, i) => colors[i % colors.length])}]},
    options: {maintainAspectRatio: false, plugins: {legend: {position: "right"}}}
  });
}

const STOP = new Set(("university college community colleges universities school schools institute institution of the and at in for a an " +
  "state technical technology library libraries law center campus system district county city area main health science sciences " +
  "medical medicine graduate studies seminary theological arts art academy online global international national american").split(" "));
let cloudTimer = null;
function renderCloud() {
  const box = $("wordCloud");
  if (typeof WordCloud === "undefined" || !box) return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => {
    const counts = {};
    VIEW.forEach(r => {
      const seen = new Set();
      r[0].replace(/\(.*?\)/g, " ").split(/[^A-Za-z\u00C0-\u017F'&.-]+/).forEach(w => {
        w = w.replace(/^[^A-Za-z\u00C0-\u017F]+|[^A-Za-z\u00C0-\u017F]+$/g, "");
        const k = w.toLowerCase();
        if (k.length < 3 || STOP.has(k) || seen.has(k)) return;
        seen.add(k);
        counts[k] = counts[k] || {n: 0, label: w};
        counts[k].n++;
      });
    });
    const list = Object.values(counts).sort((a, b) => b.n - a.n).slice(0, 80);
    box.innerHTML = "";
    if (!list.length) { box.innerHTML = '<div class="placeholder">No words to show for these filters.</div>'; return; }
    const max = list[0].n;
    const w = box.clientWidth || 600, h = box.clientHeight || 320;
    const scale = Math.min(w, h) / 6;
    const colors = ["#0f5e6e", "#0f7b6c", "#1d5fa8", "#5aa9b8", "#c8553d", "#e0a458"];
    WordCloud(box, {
      list: list.map(x => [x.label, x.n]),
      weightFactor: n => Math.max(11, scale * Math.sqrt(n / max)),
      fontFamily: "Arial, Helvetica, sans-serif",
      color: (word, weight) => colors[Math.round(weight) % colors.length],
      rotateRatio: 0, gridSize: 8, shrinkToFit: true, drawOutOfBound: false,
      hover: null, click: null
    });
  }, 150);
}

function exportRows(kind) {
  const header = ["Institution", "State", "Control", "Level", "Guide site", "Hosting", "Shared site", "Source page"];
  const data = [header, ...VIEW.map(r => r.slice(0, 8))];
  const name = "guidescan-" + new Date().toISOString().slice(0, 10);
  if (kind === "xlsx" && typeof XLSX !== "undefined") {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), "GuideScan");
    XLSX.writeFile(wb, name + ".xlsx");
    return;
  }
  const csv = data.map(row => row.map(v => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = "'" + s;          // guard against spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csv], {type: "text/csv;charset=utf-8"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

init();
