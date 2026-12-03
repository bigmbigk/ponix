"use strict";
const $ = (id) => document.getElementById(id);
const keys = Object.keys,
  range = (n) => Array.from({ length: n }, (_, i) => i);
const sum = (a) => a.reduce((x, y) => x + y, 0),
  avg = (a) => sum(a) / a.length;
const fmt = (x) => Number(x.toFixed(1));
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const labels = {
  real: "Real robot",
  half: "Simulation",
  "p-split": "Paraphrased revisit",
  groot: "GR00T",
  pi0: "π₀",
  smolvla: "SmolVLA",
  gk_adp: "PONIX",
  tail: "TAIL",
  rer: "RER",
  seq: "Seq",
  pen: "Pen",
  orange: "Orange",
  tape1: "Open bowl",
  tape2: "Closed lid",
};
function label(x) {
  return (
    labels[x] ||
    (/^[a-z_]+\d*$/.test(x)
      ? x.startsWith("libero")
        ? x.replace("libero_", "LIBERO ")
        : "Meta-World " + x.replace("_", " ")
      : x)
  );
}
function buttons(id, items, current, select) {
  $(id).replaceChildren(
    ...items.map((x) => {
      const b = document.createElement("button");
      b.textContent = labels[x] || x;
      b.setAttribute("aria-pressed", x === current);
      b.onclick = () => select(x);
      return b;
    }),
  );
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    $("status").textContent = "Copied";
    setTimeout(() => ($("status").textContent = ""), 1800);
  } catch {
    prompt("Copy this text", value);
  }
}
for (const author of document.querySelectorAll(".authors a")) {
  author.addEventListener("click", () => {
    window.gtag?.("event", "author_clicked", { author_name: author.textContent.trim() });
  });
}
$("copy").onclick = () => copy($("bib").textContent);
const robot = ["pen", "tape1", "orange", "pen", "orange", "tape2"];
const instructions = tables[12].slice(1).map((r) => r[3]);
const taskIds = ["T1", "T2", "T3", "T1", "T3", "T4"];
const colors = {
  pen: "#1768a3",
  tape1: "#c77824",
  orange: "#00775c",
  tape2: "#8c4397",
};
const collectionNotes = [
  "First pen collection.",
  "Place the dispenser in the open bowl.",
  "First orange collection.",
  "C1 → C4 · Same pen task, new instruction.",
  "C3 → C5 · Same orange task and instruction.",
  "C2 → C6 · Same instruction. Open the lid before placing the tape roll.",
];
const batches = [0, 0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5];
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (playing && isIntersecting)
      target.play().catch(() => {
        target.controls = true;
      });
    else target.pause();
  }
});
function motion() {
  observer.disconnect();
  $("motion").textContent = playing ? "Pause demos" : "Play demos";
  $("stream")
    .querySelectorAll("video")
    .forEach((v) => {
      v.muted = true;
      observer.observe(v);
    });
}
$("motion").onclick = () => {
  playing = !playing;
  motion();
};
function clip(i) {
  const key = robot[i];
  return (
    '<video muted loop playsinline preload="none" aria-label="' +
    label(key) +
    ' demonstration" poster="media/robot-' +
    key +
    '.jpg" src="media/' +
    key +
    '.mp4"></video>'
  );
}
function renderSetup() {
  const dots = "<i></i>".repeat(8);
  const relations = [
    [1, 4, 10, "Different instructions · same task", colors.pen],
    [2, 6, 66, "Same instruction · different tasks", "#000"],
    [3, 5, 38, "Repeated instruction · same task", colors.orange],
  ];
  const connectors = relations
    .map(
      ([start, end, top, description, color]) =>
        `<div class="connector" data-pair="${start}-${end}" style="left:${((start - 0.5) / 6) * 100}%;width:${((end - start) / 6) * 100}%;top:${top + 16}px;--stroke:${color}"><span>C${start} ↔ C${end} · ${description}</span></div>`,
    )
    .join("");
  document.querySelectorAll(".collection-relationships").forEach(row => {
    row.innerHTML = connectors;
  });
  $("collections").innerHTML = robot
    .map(
      (key, i) =>
        `<div class="collection" style="--task:${colors[key]}"><b class="identity">C${i + 1} · ${taskIds[i]}</b>${clip(i)}<q>${instructions[i]}</q><p class="note">${collectionNotes[i]}</p></div>`,
    )
    .join("");
  $("batches").innerHTML = batches
    .map(
      (_, j) =>
        `<button class="batch" aria-label="Batch ${j + 1}">${dots}</button>`,
    )
    .join("");
  const choices = $("batches").querySelectorAll("button");
  const learnerDescription = $("visibility").textContent;
  $("oracle").onclick = () => {
    const reveal = $("oracle").getAttribute("aria-pressed") === "false";
    $("oracle").setAttribute("aria-pressed", reveal);
    $("visibility").textContent = reveal
      ? "Oracle annotations reveal the underlying task in each batch. Follow the colors to see how long a task persists and when it returns."
      : learnerDescription;
    choices.forEach((button, j) => {
      const collection = batches[j];
      button.style.setProperty(
        "--task",
        reveal ? colors[robot[collection]] : "#151515",
      );
      const oracleLabel = `C${collection + 1} · ${taskIds[collection]}`;
      button.dataset.label = reveal ? oracleLabel : "";
      button.setAttribute(
        "aria-label",
        "Batch " + (j + 1) + (reveal ? ", " + oracleLabel : ""),
      );
    });
  };
  function sample(j) {
    choices.forEach((button, k) =>
      button.setAttribute("aria-pressed", k === j),
    );
    const i = batches[j];
    $("sample").innerHTML =
      clip(i) +
      `<div><small>Batch ${j + 1}</small><h3>“${instructions[i]}”</h3></div>`;
    motion();
  }
  choices.forEach((button, j) => (button.onclick = () => sample(j)));
  sample(0);
}
renderSetup();
const modes = ["half", "p-split", "real"],
  methods = ["gk_adp", "tail", "rer", "seq"];
const palette = ["#a61955", "#208577", "#2878b5", "#c49a00"];
const findings = {
  real: "Using SmolVLA on an SO-101 arm, PONIX succeeded in 117 of 120 trials at the final checkpoint. It distinguished the two tape tasks despite their identical instruction (C2 and C6). On revisits, it reused the orange-task expert when the instruction stayed the same (C3 and C5) and the pen-task expert when the instruction changed (C1 and C4).",
  half: "Across 24 backbone–suite settings, PONIX averages 67.9% acquisition success and 66.9% AUC. TAIL averages 66.4% on both measures. A new task can change the average even if performance on earlier tasks holds steady.",
  "p-split": "Stages 1–10 introduce ten tasks. Stages 11–20 revisit them in order with different instruction and disjoint demonstrations. PONIX uses 10 experts on three suites and 11 on Goal. TAIL treats each wording as a task ID and uses 20. Both training instructions are shown together. Each task has one evaluation score per checkpoint.",
};
let mode,
  model,
  suite,
  method,
  pin,
  focus,
  real,
  split,
  n,
  L,
  order,
  grid,
  shown;
function trackResult(event, params = {}) {
  window.gtag?.("event", event, { results_view: label(mode), backbone: model, suite, ...params });
}
function filter(title, items, value, change, container = "filters") {
  const l = document.createElement("label"),
    s = document.createElement("select");
  l.append(title, s);
  items.forEach((k) => s.add(new Option(label(k), k)));
  s.value = items.includes(value) ? value : items[0];
  s.onchange = () => {
    change(s.value);
    trackResult("results_filter_changed", { filter_name: title, filter_value: s.value });
  };
  $(container).append(l);
  return s.value;
}
function state() {
  return { mode, model, suite, method, stage: pin + 1, task: focus + 1 };
}
function init(v = {}) {
  mode = modes.includes(v.mode) ? v.mode : modes[0];
  real = mode === "real";
  split = mode === "p-split";
  buttons("modes", modes, mode, m => {
    init({ mode: m });
    trackResult("results_view_selected");
  });
  $("baseline-access").hidden = real;
  $("tail-access").textContent = split
    ? "Uses each distinct instruction as a task ID to select its adapter."
    : "Selects a separate adapter for each oracle task ID.";
  $("finding").textContent = findings[mode];
  $("filters").replaceChildren();
  $("heatmap-filters").replaceChildren();
  model = "smolvla";
  suite = "real";
  method = methods[0];
  if (!real) {
    model = filter(
      "Backbone",
      keys(results[mode]),
      v.model || "smolvla",
      (model) => init({ ...state(), model }),
    );
    suite = filter(
      "Suite",
      keys(results[mode][model]),
      v.suite || "libero_goal",
      (suite) => init({ ...state(), suite, stage: null, task: null }),
    );
    method = filter("Heatmap method", methods, v.method,
      method => init({ ...state(), method }), "heatmap-filters");
  }
  n = real ? 6 : names[suite].length;
  L = split ? n * 2 : n;
  order = range(n);
  pin = range(L).includes(+v.stage - 1) ? +v.stage - 1 : split ? n : L - 1;
  focus = range(n).includes(+v.task - 1) ? +v.task - 1 : -1;
  grid = range(L).map((i) =>
    order.reduce((row, t) => {
      if (t <= i) row[t] = cell(i, t);
      return row;
    }, {}),
  );
  $("train").hidden = !real;
  $("units").textContent = real
    ? "20 trials per collection. Expert share averages chunk fractions equally across trials."
    : split
      ? "Success (%) over 50 episodes per task and checkpoint, using one evaluation seed."
      : "Success (%) is the mean ± sample SD across three evaluation seeds on the same trained checkpoint, with 50 episodes per task and seed. Expert shares average the seeds equally.";
  render();
  historyPlot();
}
function cell(i, t) {
  if (real) {
    const rows = trials.filter((r) => r[0] === i && r[1] === t);
    return {
      gk_adp: [avg(rows.map((r) => r[3])) * 100],
      shares: range(4).map((j) => avg(rows.map((r) => r[5 + j])) * 100),
      rows,
    };
  }
  const raw = results[mode][model][suite][i][t],
    indices = range(raw.gk_adp.length),
    shares = [];
  for (const k of indices)
    for (const [id, x] of raw.e[k])
      shares[id - 1] = (shares[id - 1] || 0) + x / indices.length;
  const c = { shares };
  for (const m of methods) c[m] = indices.map((k) => 2 * raw[m][k]);
  return c;
}
function sampleSD(values, mean) {
  return Math.sqrt(sum(values.map(x => (x - mean) ** 2)) / (values.length - 1));
}
function rateText(values) {
  const mean = avg(values);
  return values.length > 1 ? fmt(mean) + " ± " + fmt(sampleSD(values, mean)) : String(fmt(mean));
}
function task(t) {
  return real ? "C" + (t + 1) + " · " + label(robot[t]) : "T" + (t + 1);
}
function shareText(a) {
  return a
    .map((x, j) => (x ? "E" + (j + 1) + " " + (fmt(x) || "<0.1") + "%" : ""))
    .filter(Boolean)
    .join(" · ");
}
function taskBtn(t) {
  return (
    '<button data-task="' +
    t +
    '" aria-pressed="' +
    (t === focus) +
    '">' +
    task(t) +
    "</button>"
  );
}
function table(headers, rows) {
  return (
    "<table><thead><tr>" +
    headers.map((x) => "<th>" + x + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows.join("") +
    "</tbody></table>"
  );
}
function rowHtml(a) {
  return "<tr>" + a.map((v) => "<td>" + esc(v) + "</td>").join("") + "</tr>";
}
function tint(x) {
  return (
    "background:hsl(334 74% " +
    (98 - x * 0.605) +
    "%);color:" +
    (x >= 77 ? "white" : "#10182b")
  );
}
function render() {
  const stages = range(L);
  $("matrix").innerHTML = table(
    [
      label(method),
      ...stages.map(
        (i) =>
          '<button data-stage="' +
          i +
          '" aria-label="Stage ' +
          (i + 1) +
          '">' +
          (i + 1) +
          "</button>",
      ),
    ],
    order.map(
      (t) =>
        "<tr><th>" +
        taskBtn(t) +
        "</th>" +
        stages
          .map((i) => {
            const c = grid[i][t],
              x = c && avg(c[method]);
            return (
              '<td data-stage="' +
              i +
              '" style="' +
              (c ? tint(x) : "background:#eee") +
              '">' +
              (c ? rateText(c[method]) : "—") +
              "</td>"
            );
          })
          .join("") +
        "</tr>",
    ),
  );
  shown = -1;
  draw();
  show(pin);
}
function selectTask(e) {
  const b = e.target.closest("[data-task]");
  if (!b) return;
  const t = +b.dataset.task;
  focus = focus === t ? -1 : t;
  trackResult("results_task_selected", { task_number: t + 1, action: focus < 0 ? "clear" : "focus", source_panel: e.currentTarget.id });
  render();
  e.currentTarget
    .querySelector('[data-task="' + t + '"]')
    .focus({ preventScroll: true });
}
$("detail").onclick = selectTask;
$("matrix").onclick = (e) => {
  const b = e.target.closest("[data-stage]");
  if (b) pinStage(+b.dataset.stage, "heatmap");
  else selectTask(e);
};
$("matrix").onpointerover = (e) => {
  const b = e.target.closest("[data-stage]");
  if (b) show(+b.dataset.stage);
};
$("matrix").onpointerleave = () => show(pin);
let X;
function stageRates(row, m, pooled) {
  const tasks = pooled ? order.filter(t => robot[t] === m) : focus < 0 ? order : [focus];
  const cells = tasks.map(t => row[t]).filter(Boolean);
  if (!cells.length) return [];
  const key = pooled ? methods[0] : m;
  return cells[0][key].map((_, k) => avg(cells.map(c => c[key][k])));
}
function draw() {
  const w = $("chart").clientWidth,
    Y = (x) => 184 - x * 1.55;
  X = (i) => 40 + (i * (w - 58)) / (L - 1);
  const pooled = real && focus < 0;
  $("chart-title").textContent = focus >= 0
    ? `Success on ${task(focus)} by training stage`
    : real ? "Success by task and training stage" : "Average success over seen tasks by training stage";
  const series = pooled
    ? ["pen", "orange", "tape1", "tape2"]
    : real
      ? [methods[0]]
      : methods;
  let svg =
    '<svg viewBox="0 0 ' +
    w +
    ' 228" role="img" aria-labelledby="chart-title"><g font-size="12" fill="#647184">';
  for (const y of [0, 25, 50, 75, 100])
    svg +=
      '<text x="0" y="' +
      (Y(y) + 4) +
      '">' +
      y +
      '%</text><path stroke="#dde1e9" d="M40 ' +
      Y(y) +
      "H" +
      X(L - 1) +
      '"/>';
  for (const i of range(L))
    if (
      (i % Math.ceil((L * 24) / w) === 0 && X(L - 1) - X(i) > 18) ||
      i === L - 1
    )
      svg +=
        '<text text-anchor="middle" x="' +
        X(i) +
        '" y="209">' +
        (i + 1) +
        "</text>";
  if (split)
    svg +=
      '<path stroke="#8792aa" stroke-dasharray="4 4" d="M' +
      X(n - 0.5) +
      ' 19V184"/><text x="' +
      X(n) +
      '" y="14">Revisit →</text>';
  svg += '<path id="guide" stroke="#263445" d="M0 20V190"/>';
  series.forEach((m, j) => {
    const points = grid.flatMap((row, i) => {
      const perSeed = stageRates(row, m, pooled);
      if (!perSeed.length) return [];
      const mean = avg(perSeed);
      return [[X(i), Y(mean), perSeed.length > 1 ? sampleSD(perSeed, mean) : 0]];
    });
    if (!real && !split) {
      for (const [x, y, sd] of points) {
        const delta = sd * 1.55;
        svg += `<path stroke="${palette[j]}" opacity=".55" d="M${x} ${y-delta}v${2*delta}"/>`;
      }
    }
    svg +=
      '<polyline fill="none" stroke="' +
      (pooled ? colors[m] : palette[j]) +
      '" stroke-width="2.5" points="' +
      points.map(([x,y]) => x + "," + y).join(" ") +
      '"/>' +
      points
        .map(
          ([x, y]) =>
            '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="3" fill="' +
            (pooled ? colors[m] : palette[j]) +
            '"/>',
        )
        .join("");
  });
  $("chart").innerHTML = svg + "</g></svg>";
  $("guide").setAttribute(
    "transform",
    "translate(" + X(shown < 0 ? pin : shown) + ")",
  );
  $("legend").innerHTML =
    (focus < 0
      ? real
        ? "Pooled by task"
        : "Mean over seen tasks"
      : task(focus)) +
    " · " +
    series
      .map(
        (m, j) =>
          '<span><i style="background:' +
          (pooled ? colors[m] : palette[j]) +
          '"></i> ' +
          label(m) +
          "</span>",
      )
      .join("") + (mode === "half" ? " · Error bars show ±1 sample SD across evaluation seeds." : "");
}
const tip = document.createElement("aside");
tip.hidden = true;
document.body.append(tip);
function chartStage(e) {
  return Math.max(
    0,
    Math.min(
      L - 1,
      Math.round(
        (e.clientX - $("chart").getBoundingClientRect().left - X(0)) /
          (X(1) - X(0)),
      ),
    ),
  );
}
$("chart").onpointermove = (e) => {
  const i = chartStage(e);
  show(i);
  if (e.pointerType !== "mouse") return;
  tip.hidden = false;
  if (real && focus < 0) {
    const pooled = [...new Set(robot.slice(0, i + 1))].map((key) => {
      const rows = order
        .filter((t) => robot[t] === key && grid[i][t])
        .flatMap((t) => grid[i][t].rows);
      return (
        label(key) +
        " · " +
        fmt(avg(rows.map((r) => r[3])) * 100) +
        "% (" +
        sum(rows.map((r) => r[3])) +
        "/" +
        rows.length +
        ")"
      );
    });
    tip.innerHTML =
      "<b>Stage " + (i + 1) + " · pooled by task</b><br>" + pooled.join("<br>");
  } else {
    const heading = focus < 0 ? "Mean over seen tasks" : task(focus);
    const rows = (real ? [methods[0]] : methods).map(m => {
      const values = stageRates(grid[i], m, false);
      return `<div>${label(m)} · ${values.length ? rateText(values) + "%" : "—"}</div>`;
    });
    tip.innerHTML = `<b>Stage ${i + 1} · ${heading}</b>${rows.join("")}`;
  }
  tip.style.left =
    Math.max(4, Math.min(e.clientX + 15, innerWidth - tip.offsetWidth - 8)) +
    "px";
  tip.style.top =
    Math.max(4, Math.min(e.clientY + 15, innerHeight - tip.offsetHeight - 8)) +
    "px";
};
$("chart").onpointerleave = () => {
  tip.hidden = true;
  show(pin);
};
function pinStage(i, source) {
  show((pin = i));
  trackResult("results_stage_pinned", { stage_number: i + 1, source_panel: source });
}
$("chart").onclick = e => pinStage(chartStage(e), "chart");
for (const summary of document.querySelectorAll("#results details > summary")) {
  summary.addEventListener("click", () => trackResult("results_panel_toggled", {
    source_panel: summary.parentElement.id === "train" ? "training" : "heatmap",
    action: summary.parentElement.open ? "close" : "open"
  }));
}
$("interval").onchange = e => trackResult("results_interval_selected", {
  interval_number: Number(e.target.value) + 1
});
function show(i) {
  if (shown === i) return;
  shown = i;
  $("guide").setAttribute("transform", "translate(" + X(i) + ")");
  $("matrix")
    .querySelectorAll("[data-stage]")
    .forEach((b) => {
      const on = +b.dataset.stage === i;
      if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", on);
      else b.classList.toggle("active", on);
    });
  const t = focus < 0 ? i % n : focus;
  $("stage").textContent =
    "Stage " +
    (i + 1) +
    " · " +
    (i + 1) * (split ? 2.5 : 5) +
    "k updates · trained " +
    task(i % n);
  $("words").innerHTML = (
    real ? [instructions[t]] : names[suite][t].slice(0, split ? 2 : 1)
  )
    .map(
      (word, j) =>
        "<div><b>" +
        task(t) +
        (split
          ? " · " + (j ? "Revisit" : "Original") + " " + (t + 1 + j * n)
          : "") +
        "</b> — " +
        esc(word) +
        "</div>",
    )
    .join("");
  const series = real ? [methods[0]] : ["tail", "rer", "seq", "gk_adp"];
  $("detail").innerHTML = table(
    ["Task", ...series.map(label), "PONIX expert share"],
    order.map((t) => {
      const c = grid[i][t];
      return (
        "<tr><th>" +
        taskBtn(t) +
        "</th>" +
        series
          .map((m) => {
            if (!c) return "<td>—</td>";
            const a = c[m],
              u = avg(a);
            return (
              "<td>" +
              rateText(a) + "%" +
              (real ? " (" + Math.round(u / 5) + "/20)" : "") +
              '<i class="bar" style="width:' +
              u +
              "%;background:" +
              palette[methods.indexOf(m)] +
              '"></i></td>'
            );
          })
          .join("") +
        "<td>" +
        (c ? esc(shareText(c.shares)) : "—") +
        "</td></tr>"
      );
    }),
  );

}
function historyPlot() {
  if (!real) return;
  const hist = training.real;
  const canvas = $("history"),
    slider = $("interval"),
    experts = hist.at(-1)[1];
  const w = $("chart").clientWidth,
    h = experts * 19;
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "#f3f5f8";
  ctx.fillRect(32, 0, w - 32, h);
  ctx.fillStyle = "#263445";
  ctx.font = "12px sans-serif";
  for (let j = 1; j <= experts; j++) ctx.fillText("E" + j, 0, j * 19 - 4);
  const end = hist.at(-1)[0],
    x = (step) => 32 + ((w - 32) * step) / end;
  hist.forEach(([step, count, a], i) => {
    const prev = i ? hist[i - 1][0] : 0,
      total = sum(a.map((r) => r[1]));
    for (const [j, v] of a) {
      ctx.fillStyle = "rgba(166,25,85," + v / total + ")";
      ctx.fillRect(x(prev), (j - 1) * 19, x(step) - x(prev) + 0.4, 18);
    }
  });
  slider.min = 0;
  slider.max = hist.length - 1;
  slider.value = slider.max;
  slider.oninput = () => {
    const i = +slider.value,
      [step, count, a] = hist[i];
    $("histinfo").textContent =
      "Updates " +
      (i ? hist[i - 1][0] + 1 : 1) +
      "–" +
      step +
      " · " +
      count +
      " experts initialized · " +
      a.map(([id, v]) => "E" + id + " received " + v + " batches").join(" · ");
  };
  canvas.onpointermove = (e) => {
    slider.value = hist.findIndex(
      (r) => x(r[0]) >= e.clientX - canvas.getBoundingClientRect().left,
    );
    slider.oninput();
  };
  slider.oninput();

}
const params = Object.fromEntries(new URLSearchParams(location.search));
init(params);
if (location.hash === "#train") $("train").open = true;
window.addEventListener("resize", () => {
  draw();
  historyPlot();
});
