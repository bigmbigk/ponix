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
  all: "Three-seed mean",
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
function csv(name, rows) {
  const body = rows
    .map((row) =>
      row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", body], { type: "text/csv" }),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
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
const modes = ["real", "half", "p-split"],
  methods = ["gk_adp", "tail", "rer", "seq"];
const palette = ["#a61955", "#2878b5", "#208577", "#7951b0"];
const findings = [
  "At the last checkpoint, the robot succeeds in 117 of 120 trials. Compare the two tape collections at stage 6 to see how routing differs under identical wording.",
  "Across 24 backbone–suite settings, PONIX averages 67.9% acquisition success and 66.9% AUC. TAIL averages 66.4% on both measures. TAIL receives task IDs. RER stores examples for replay. Seq adapts sequentially. A new task can change the average even if performance on earlier tasks holds steady.",
  "Stages 1–10 introduce ten tasks. Stages 11–20 revisit them in order with new wording and disjoint demonstrations. PONIX uses 10 experts on three suites and 11 on Goal. TAIL treats each wording as a task ID and uses 20. Both training prompts are shown together. Each task has one evaluation score per checkpoint.",
];
let mode,
  model,
  suite,
  seed,
  method,
  pin,
  focus,
  real,
  split,
  n,
  L,
  order,
  grid,
  hist,
  shown;
function filter(title, items, value, change) {
  const l = document.createElement("label"),
    s = document.createElement("select");
  l.append(title, s);
  items.forEach((k) => s.add(new Option(label(k), k)));
  s.value = items.includes(value) ? value : items[0];
  s.onchange = () => change(s.value);
  $("filters").append(l);
  return s.value;
}
function state() {
  return { mode, model, suite, seed, method, stage: pin + 1, task: focus + 1 };
}
function link(v, anchor) {
  const url = new URL(location.href);
  url.search = new URLSearchParams(v);
  url.hash = anchor;
  return url.href;
}
function init(v = {}) {
  mode = modes.includes(v.mode) ? v.mode : "real";
  real = mode === "real";
  split = mode === "p-split";
  buttons("modes", modes, mode, (m) => init({ mode: m }));
  $("finding").textContent = findings[modes.indexOf(mode)];
  $("filters").replaceChildren();
  model = "smolvla";
  suite = "real";
  seed = "1000";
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
    seed = filter(
      "Evaluation seed",
      split ? ["1000"] : ["all", "1000", "2000", "3000"],
      v.seed,
      (seed) => init({ ...state(), seed }),
    );
    method = filter("Heatmap method", methods, v.method, (method) =>
      init({ ...state(), method }),
    );
  }
  n = real ? 6 : names[suite].length;
  L = split ? n * 2 : n;
  order = real ? [0, 3, 2, 4, 1, 5] : range(n);
  pin = range(L).includes(+v.stage - 1) ? +v.stage - 1 : split ? n : L - 1;
  focus = range(n).includes(+v.task - 1) ? +v.task - 1 : -1;
  grid = range(L).map((i) =>
    order.reduce((row, t) => {
      if (t <= i) row[t] = cell(i, t);
      return row;
    }, {}),
  );
  hist = training[real ? "real" : [mode, model, suite].join("/")];
  $("physical").hidden = !real;
  $("units").textContent = real
    ? "20 trials per collection. Expert share averages chunk fractions equally across trials."
    : "Success (%) · 50 episodes per seed" +
      (seed === "all"
        ? " · mean ± sample SD across evaluation seeds on one training run. Expert shares average seeds equally."
        : ". Expert shares count action chunks.");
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
    indices = seed === "all" ? [0, 1, 2] : [+seed / 1000 - 1],
    shares = [];
  for (const k of indices)
    for (const [id, x] of raw.e[k])
      shares[id - 1] = (shares[id - 1] || 0) + x / indices.length;
  const c = { shares };
  for (const m of methods) c[m] = indices.map((k) => 2 * raw[m][k]);
  return c;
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
              (c ? fmt(x) : "—") +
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
  render();
  e.currentTarget
    .querySelector('[data-task="' + t + '"]')
    .focus({ preventScroll: true });
}
$("detail").onclick = selectTask;
$("matrix").onclick = (e) => {
  const b = e.target.closest("[data-stage]");
  if (b) show((pin = +b.dataset.stage));
  else selectTask(e);
};
$("matrix").onpointerover = (e) => {
  const b = e.target.closest("[data-stage]");
  if (b) show(+b.dataset.stage);
};
$("matrix").onpointerleave = () => show(pin);
let X;
function draw() {
  const w = $("chart").clientWidth,
    Y = (x) => 184 - x * 1.55;
  X = (i) => 40 + (i * (w - 58)) / (L - 1);
  const pooled = real && focus < 0;
  const series = pooled
    ? ["pen", "orange", "tape1", "tape2"]
    : real
      ? [methods[0]]
      : methods;
  let svg =
    '<svg viewBox="0 0 ' +
    w +
    ' 228" role="img" aria-label="Success rate by stage"><g font-size="12" fill="#647184">';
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
      const a = pooled
        ? order.filter((t) => robot[t] === m && row[t]).map((t) => row[t])
        : focus < 0
          ? Object.values(row)
          : row[focus]
            ? [row[focus]]
            : [];
      return a.length
        ? [[X(i), Y(avg(a.map((c) => avg(c[pooled ? methods[0] : m]))))]]
        : [];
    });
    svg +=
      '<polyline fill="none" stroke="' +
      (pooled ? colors[m] : palette[j]) +
      '" stroke-width="2.5" points="' +
      points.join(" ") +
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
      .join("");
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
  tip.innerHTML =
    "<b>Stage " +
    (i + 1) +
    " · " +
    label(method) +
    '</b><div style="columns:' +
    Math.ceil(keys(grid[i]).length / 10) +
    '">' +
    order
      .filter((t) => grid[i][t])
      .map(
        (t) =>
          "<div>" +
          task(t) +
          " &nbsp; " +
          fmt(avg(grid[i][t][method])) +
          "%</div>",
      )
      .join("") +
    "</div>";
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
$("chart").onclick = (e) => show((pin = chartStage(e)));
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
  const series = real ? [methods[0]] : methods;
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
              u = avg(a),
              sd = Math.sqrt(sum(a.map((x) => (x - u) ** 2)) / 2);
            return (
              "<td>" +
              fmt(u) +
              "%" +
              (real
                ? " (" + Math.round(u / 5) + "/20)"
                : seed === "all"
                  ? " ± " + fmt(sd)
                  : "") +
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
  if (real)
    $("outcomes").innerHTML = table(
      ["Collection", "Trial", "Outcome", "Chunks", "Expert share"],
      Object.values(grid[i]).flatMap((c) =>
        c.rows.map((r) =>
          rowHtml([
            task(r[1]),
            r[2],
            r[3] ? "Success" : "Failure",
            r[4],
            shareText(r.slice(5).map((x) => 100 * x)),
          ]),
        ),
      ),
    );
}
$("share").onclick = () => copy(link(state(), "results"));
$("trialcsv").onclick = () =>
  csv("physical-trials", [
    [
      "Stage",
      "Collection",
      "Trial",
      "Success",
      "Chunks",
      "E1 fraction",
      "E2 fraction",
      "E3 fraction",
      "E4 fraction",
    ],
    ...trials.map(([i, t, ...rest]) => [i + 1, t + 1, ...rest]),
  ]);
$("export").onclick = () => {
  const rows = [
    [
      "Stage",
      "Task",
      "Method",
      "Seed",
      "Successes",
      "Episodes",
      "Expert share (%)",
    ],
  ];
  grid.forEach((row, i) =>
    keys(row).forEach((t) => {
      if (real)
        rows.push([
          i + 1,
          +t + 1,
          "PONIX",
          "",
          Math.round(row[t].gk_adp[0] / 5),
          20,
          shareText(row[t].shares),
        ]);
      else {
        const raw = results[mode][model][suite][i][t];
        for (const m of methods)
          raw[m].forEach((v, k) => {
            if (seed === "all" || +seed === (k + 1) * 1000)
              rows.push([
                i + 1,
                +t + 1,
                label(m),
                (k + 1) * 1000,
                v,
                50,
                m === "gk_adp"
                  ? raw.e[k].map(([id, x]) => "E" + id + " " + x).join(" / ")
                  : "",
              ]);
          });
      }
    }),
  );
  csv([mode, model, suite].join("-"), rows);
};
function historyPlot() {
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
  $("traincsv").onclick = () =>
    csv("training-" + suite, [
      ["Interval end", "Experts", "Expert", "Batches"],
      ...hist.flatMap(([step, count, a]) => a.map((r) => [step, count, ...r])),
    ]);
}
const titles = [
  "Task information and exemplar use",
  "Acquisition, retention and expert counts",
  "Paraphrased revisit performance",
  "Scatter-prior sensitivity",
  "Batch-size sensitivity",
  "Euclidean routing thresholds",
  "Optimization and policy settings",
  "Simulation budgets",
  "LIBERO task order",
  "Meta-World task order",
  "Final success rate",
  "Revisit demonstration counts",
  "Robot curriculum",
  "Robot execution settings",
  "Physical successes and trials",
  "Physical expert share (%)",
  "GR00T modality and scatter prior",
  "π₀ modality and scatter prior",
  "SmolVLA modality and scatter prior",
  "LIBERO Euclidean routing",
  "Meta-World Euclidean routing",
  "Persistent storage (MiB)",
  "Training latency (ms)",
  "Inference latency (ms)",
  "Inference repetitions (ms)",
  "Routing cost (ms)",
  "Controlled execution paths",
  "CLARE performance",
  "CLARE standard allocation",
  "CLARE final storage (MiB)",
  "CLARE revisit allocation",
  "CLARE revisit storage by round",
  "CLARE inference latency",
];
const notes = {
  2: "Mean ± sample SD across three evaluation seeds. SR and AUC are percentages, NBT is in percentage points and |E| counts experts.",
  3: "SmolVLA · seed 1000. |E| counts experts.",
  4: "Experts (conflict score) for λ = 0.01, 0.05, 0.1 and 0.2.",
  5: "Experts (conflict score) for batch sizes 64–512 at λ = 0.1. GR00T on LIBERO Spatial at 512 has conflict 0.00027 ± 0.00031, rounded to zero.",
  6: "Number of initialized experts. ≥100 marks the stopping limit.",
  22: "Persistent tensor sizes exclude the shared backbone and training state. RER includes an estimated 5,000-example replay buffer.",
  31: "Assignments are percentages grouped by the visit that initialized the adapter. Storage is in MiB.",
};
function normalized(i) {
  const rows = tables[i - 1].map((r) => r.slice());
  if ([2, 11, 3].includes(i)) {
    const out = [],
      splitTable = i === 3,
      offset = splitTable ? 1 : 2,
      count = i === 2 ? 4 : i === 3 ? 5 : 1;
    for (const block of splitTable
      ? [rows]
      : [rows.slice(0, 15), rows.slice(15)]) {
      let modelName = "SmolVLA";
      for (const r of block.slice(splitTable ? 2 : 3)) {
        if (!splitTable && r[0]) modelName = r[0];
        for (let k = offset; k < r.length; k += count)
          out.push([
            modelName,
            r[offset - 1],
            block[0][k] + (splitTable ? "" : " " + block[1][k]),
            ...r.slice(k, k + count),
          ]);
      }
    }
    return [
      [
        "Model",
        "Method",
        "Suite",
        ...rows[splitTable ? 1 : 2].slice(offset, offset + count),
      ],
      ...out,
    ];
  }
  if (i === 9 || i === 10)
    return [
      ["Suite", "Task", "Instruction"],
      ...keys(names)
        .filter((s) => s !== "real" && s.startsWith("libero") === (i === 9))
        .flatMap((s) => names[s].map(([v], j) => [label(s), j + 1, v])),
    ];
  if (i === 22)
    return [
      [
        "Model",
        "Suite",
        ...rows[2].slice(1).map((x, j) => rows[1][j + 1] + " " + x),
      ],
      ...[0, 8, 16].flatMap((k) =>
        rows.slice(k + 3, k + 8).map((r) => [rows[k][0], ...r]),
      ),
    ];
  if ([6, 17, 18, 19, 26].includes(i)) {
    const top = rows.shift();
    rows[0] = rows[0].map((x, j) => (top[j] + " " + x).trim());
  }
  for (let j = 2; j < rows.length; j++)
    if (!rows[j][0]) rows[j][0] = rows[j - 1][0];
  return rows;
}
const figNames = {
  1: "Pseudo-task-free stream",
  2: "PONIX overview",
  3: "Robot task success",
  4: "SmolVLA modality ablation",
  33: "Robot task demonstrations",
  34: "Robot training assignments",
  35: "CLARE standard assignment origins",
  36: "CLARE standard storage growth",
  37: "CLARE revisit assignment origins",
  38: "CLARE revisit reuse breakdown",
  39: "CLARE revisit storage growth",
};
function figureView(i) {
  const [, kind, model, suite] = figures[i].split("-");
  return { mode: kind === "split" ? "p-split" : "half", model, suite };
}
const entries = titles.map((name, i) => [
  "t" + (i + 1),
  "Table " + (i + 1) + " · " + name,
]);
for (const id of keys(figures)) {
  const v = figureView(id);
  entries.push([
    "f" + id,
    "Figure " +
      id +
      " · " +
      (figNames[id] ||
        [label(v.mode), label(v.model), label(v.suite)].join(" · ")),
  ]);
}
function index(want) {
  const match = entries.filter(([, name]) =>
    name.toLowerCase().includes($("search").value.trim().toLowerCase()),
  );
  $("paper").replaceChildren(
    ...match.map(([id, name]) => new Option(name, id)),
  );
  if (match.some(([id]) => id === want)) $("paper").value = want;
  reference();
}
$("search").oninput = () => index($("paper").value);
$("paper").onchange = reference;
function reference() {
  const id = $("paper").value,
    i = +id.slice(1),
    box = $("reference");
  if (!id) {
    box.textContent = "No matching reference.";
    return;
  }
  box.innerHTML =
    '<div class="row"><button id="refcopy">Copy reference link</button></div>';
  $("refcopy").onclick = () => copy(link({ ref: id }, "appendix"));
  let rows,
    note = "",
    heat = false;
  if (id[0] === "t") {
    rows = normalized(i);
    note =
      notes[i] ||
      (i >= 17 && i <= 19
        ? "Initialized experts (training conflict score), mean ± sample SD across three replay seeds."
        : "");
  } else if (i === 4) {
    rows = [
      ["Modality", "LIBERO Spatial · 10 tasks", "Robot · 4 tasks"],
      ["Vision", "1 (9)", "4 (0)"],
      ["Language", "10 (0)", "3 (1)"],
      ["Vision + language", "10 (0)", "4 (0)"],
    ];
    note = "Initialized experts (training conflict score) at λ = 0.1.";
  } else if (i === 35 || i === 37) {
    const sets = origins[i === 35 ? 0 : 1],
      width = Object.values(sets)[0][0].length;
    rows = [
      [
        "Method",
        "Suite",
        "Visit",
        ...range(width).map((j) => "Origin " + (j + 1)),
      ],
      ...Object.entries(sets).flatMap(([key, a]) =>
        a.map((r, j) => [
          ...key.split("/"),
          j + 1,
          ...r.map((x) => fmt(x * 100)),
        ]),
      ),
    ];
    heat = true;
    note = "Training assignment share (%) by adapter initialization visit.";
  } else if (i === 36 || i === 39) {
    rows = [
      ["LIBERO suite", "Method", "Visit", "Storage (MiB)"],
      ...storage[i === 36 ? 0 : 1].map((r) => [
        ...r.slice(0, 3),
        Number(r[3].toFixed(4)),
      ]),
    ];
    note =
      "Cumulative learned tensors, including routing statistics. Shared backbone and training state excluded.";
  } else if (i === 38) {
    rows = normalized(31).map((r) => [...r.slice(0, 2), ...r.slice(3, 6)]);
    note = "Assignment shares (%) on revisits by initialization group.";
  } else {
    const target =
      { 1: "setup", 2: "method", 33: "demos", 34: "train" }[i] || "results";
    const v = i >= 5 && i <= 32 ? figureView(i) : { mode: "real" };
    const a = document.createElement("a");
    a.href = link({ ...v, ref: id }, target);
    a.textContent = "Open interactive view →";
    a.onclick = (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      init(v);
      if (i === 34) $("train").open = true;
      $(target).scrollIntoView();
    };
    box.firstChild.append(a);
    return;
  }
  const [head, ...data] = rows;
  if (id === "f36" || id === "f39") storagePlot(box, data);
  box.insertAdjacentHTML(
    "beforeend",
    "<p>" +
      note +
      ' Click a column heading to sort.</p><label>Filter rows<input id="rowfilter" type="search" placeholder="Search values"></label><div class="scroll" id="refrows"></div>',
  );
  const download = document.createElement("button");
  download.textContent = "Download CSV";
  box.firstChild.append(download);
  let col = -1,
    dir = 1;
  function paint() {
    const filtered = data.filter((r) =>
      r.join(" ").toLowerCase().includes($("rowfilter").value.toLowerCase()),
    );
    if (col >= 0)
      filtered.sort((a, b) => {
        const x = parseFloat(String(a[col]).replaceAll(",", "")),
          y = parseFloat(String(b[col]).replaceAll(",", ""));
        return (
          dir *
          (Number.isFinite(x) && Number.isFinite(y)
            ? x - y
            : String(a[col]).localeCompare(String(b[col]), undefined, {
                numeric: true,
              }))
        );
      });
    download.onclick = () => csv(id, [head, ...filtered]);
    $("refrows").innerHTML = table(
      head.map(
        (x, j) =>
          '<button data-col="' +
          j +
          '">' +
          esc(x) +
          (col === j ? (dir === 1 ? " ▴" : " ▾") : "") +
          "</button>",
      ),
      filtered.map((r) =>
        id === "f4" || id === "f38"
          ? "<tr>" +
            r
              .map((x, j) => {
                const bar = id === "f4" ? j > 0 : j > 1;
                const percent =
                  id === "f4"
                    ? (100 * parseFloat(x)) / (j === 1 ? 10 : 4)
                    : Number(x);
                return (
                  "<td>" +
                  esc(x) +
                  (bar
                    ? '<i class="bar" style="width:' + percent + '%"></i>'
                    : "") +
                  "</td>"
                );
              })
              .join("") +
            "</tr>"
          : heat
            ? "<tr>" +
              r
                .map(
                  (x, j) =>
                    '<td style="' +
                    (j >= 3 ? tint(x) : "") +
                    '">' +
                    esc(x) +
                    "</td>",
                )
                .join("") +
              "</tr>"
            : rowHtml(r),
      ),
    );
    $("refrows")
      .querySelectorAll("button")
      .forEach(
        (b, j) =>
          (b.onclick = () => {
            dir = col === j ? -dir : 1;
            col = j;
            paint();
          }),
      );
  }
  $("rowfilter").oninput = paint;
  paint();
}
const params = Object.fromEntries(new URLSearchParams(location.search));
init(params);
index(params.ref || "t2");
if (location.hash === "#train") $("train").open = true;
window.addEventListener("resize", () => {
  draw();
  historyPlot();
});
function storagePlot(box, data) {
  const wrap = document.createElement("div");
  wrap.innerHTML =
    '<label>Plot suite<select></select></label><div></div><input type="range" min="1" aria-label="Storage visit"><p></p>';
  box.append(wrap);
  const choice = wrap.querySelector("select"),
    plot = wrap.querySelector("div"),
    slider = wrap.querySelector("input"),
    info = wrap.querySelector("p");
  for (const key of new Set(data.map((r) => r[0])))
    choice.add(new Option("LIBERO " + key, key));
  function paint() {
    const rows = data.filter((r) => r[0] === choice.value),
      N = Math.max(...rows.map((r) => r[2])),
      max = Math.ceil(Math.max(...rows.map((r) => r[3])));
    const w = Math.max(260, plot.clientWidth),
      x = (i) => 48 + ((i - 1) * (w - 66)) / (N - 1),
      y = (v) => 170 - (145 * v) / max;
    let svg =
      '<svg viewBox="0 0 ' +
      w +
      ' 200" role="img" aria-label="Storage by visit" style="width:100%;cursor:crosshair"><g font-size="12"><text x="0" y="14">MiB</text>';
    for (const v of [0, max / 2, max])
      svg +=
        '<text x="0" y="' +
        (y(v) + 4) +
        '">' +
        v +
        '</text><path stroke="#ddd" d="M48 ' +
        y(v) +
        "H" +
        x(N) +
        '"/>';
    for (const i of [1, N / 2, N])
      svg += '<text x="' + x(i) + '" y="192">' + i + "</text>";
    for (const [j, m] of ["PONIX", "CLARE"].entries()) {
      const points = rows
        .filter((r) => r[1] === m)
        .map((r) => [x(r[2]), y(r[3])]);
      svg +=
        '<polyline fill="none" stroke="' +
        palette[j] +
        '" stroke-width="3" points="' +
        points.join(" ") +
        '"/>';
    }
    plot.innerHTML = svg + '<path stroke="#263445" d="M0 20V175"/></g></svg>';
    slider.max = N;
    slider.value = N;
    slider.oninput = () => {
      const i = +slider.value;
      plot
        .querySelector("path:last-child")
        .setAttribute("transform", "translate(" + x(i) + ")");
      info.innerHTML =
        "Visit " +
        i +
        " · " +
        rows
          .filter((r) => r[2] === i)
          .map(
            (r) =>
              '<b style="color:' +
              palette[r[1] === "PONIX" ? 0 : 1] +
              '">' +
              r[1] +
              " " +
              r[3] +
              " MiB</b>",
          )
          .join(" · ");
    };
    plot.onpointermove = (e) => {
      slider.value =
        1 +
        Math.round(
          (((e.clientX - plot.getBoundingClientRect().left) * w) /
            plot.clientWidth -
            x(1)) /
            (x(2) - x(1)),
        );
      slider.oninput();
    };
    slider.oninput();
  }
  choice.onchange = paint;
  paint();
}
$("matrix").onkeydown = (e) => {
  const b = e.target.closest("[data-stage]");
  if (!b || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  pin = Math.max(
    0,
    Math.min(L - 1, +b.dataset.stage + (e.key === "ArrowLeft" ? -1 : 1)),
  );
  show(pin);
  $("matrix")
    .querySelector('button[data-stage="' + pin + '"]')
    .focus();
};
