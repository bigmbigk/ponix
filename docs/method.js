"use strict";

(() => {
  const centers = {pen: [95, 66], tape1: [289, 70], orange: [131, 185], tape2: [319, 182]};
  const clouds = {
    pen: [[-24,-23],[-16,-18],[-10,-7],[-3,-5],[4,6],[11,9],[17,19],[23,22]],
    tape1: [[-4,-22],[2,-17],[-6,-9],[4,-4],[-2,2],[5,9],[0,15],[3,21]],
    orange: [[-15,6],[-12,-4],[-6,-13],[2,-15],[10,-6],[14,5],[6,8],[-3,4]],
    tape2: [[-23,24],[-17,15],[-10,12],[-4,2],[4,-6],[10,-8],[16,-18],[24,-22]]
  };
  let automatic = true;
  const playback = ["method-auto","method-step","method-next"].map($);
  const palette = Object.values(colors);
  const length = 6;
  const scatterPrior = 12000;
  let experts = [], points = [], mean, chosen, candidate, expand;
  let collection, batch, phase, timer, visible = false, running;
  const controls = taskIds.map((taskId, i) => {
    const button = document.createElement("button");
    button.textContent = `C${i + 1} · ${taskId}`;
    button.title = instructions[i];
    button.onclick = () => {
      start(i);
      window.gtag?.("event", "method_collection_selected", { collection_id: `C${i+1}`, task_id: taskId });
    };
    $("method-collections").append(button);
    return button;
  });

  function start(i) {
    clearTimeout(timer);
    collection = i;
    batch = 1;
    phase = 0;
    running = true;
    playback.forEach(button => button.disabled = false);
    controls.forEach((button, j) => {
      button.setAttribute("aria-pressed", i === j);
      button.disabled = true;
    });
    tick();
  }

  function generate() {
    const [x, y] = centers[robot[collection]];
    points = clouds[robot[collection]].map(([dx, dy], j) => [
      x + dx + 2 * Math.sin(batch + collection) + 1.6 * Math.cos(batch + j),
      y + dy + 2 * Math.cos(batch - collection) + 1.6 * Math.sin(batch - j)
    ]);
    mean = [0, 1].map(d => avg(points.map(p => p[d])));
  }

  function route() {
    // Minimizing the normalized squared distance maximizes the Gaussian score.
    const scores = experts.map(e => sum(mean.map((v,d) => (v-e.mu[d]) ** 2 * e.n / e.scatter[d])));
    candidate = scores.indexOf(Math.min(...scores));
    const e = experts[candidate];
    expand = !e || points.every(p =>
      sum(p.map((v,d) => (v-e.mu[d]) ** 2)) * e.n / (e.n + 1) > sum(e.scatter) / e.n);
  }

  function update() {
    chosen = expand ? experts.length : candidate;
    if (expand) experts.push({mu: [0,0], scatter: [scatterPrior, scatterPrior], plotCrossScatter: 0, n: 0});
    const e = experts[chosen];
    for (const p of points) {
      const deltaX = p[0] - e.mu[0];
      e.n++;
      p.forEach((v,d) => {
        const delta = v - e.mu[d];
        e.mu[d] += delta / e.n;
        e.scatter[d] += delta * (v - e.mu[d]);
      });
      e.plotCrossScatter += deltaX * (p[1] - e.mu[1]);
    }
  }

  function draw() {
    $("kernel-space").innerHTML = experts.map((e,i) => {
      // Show the isotropic initialization prior until the next update.
      const [xx, yy] = e.n === 8 ? [scatterPrior, scatterPrior] : e.scatter;
      const xy = e.n === 8 ? 0 : e.plotCrossScatter;
      const mid = (xx + yy) / 2;
      const offset = Math.hypot((xx - yy) / 2, xy);
      const rx = 2 * Math.sqrt((mid + offset) / e.n);
      const ry = 2 * Math.sqrt((mid - offset) / e.n);
      const angle = Math.atan2(2 * xy, xx - yy) * 90 / Math.PI;
      const color = palette[i % palette.length];
      const highlighted = phase === 2 && i === candidate;
      return `<ellipse cx="${e.mu[0]}" cy="${e.mu[1]}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${e.mu.join(" ")})" fill="${color}" fill-opacity="${highlighted ? .28 : .12}" stroke="${color}" stroke-width="${highlighted ? 5 : 2}"/><text x="${e.mu[0]+rx+3}" y="${e.mu[1]}" fill="${color}" font-size="13" font-weight="${highlighted ? 700 : 400}">E${i+1}</text>`;
    }).join("") + points.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#263445"/>`).join("") +
      (running && phase >= 2 ? `<path transform="translate(${mean.join(" ")})" d="M0 -6L6 0L0 6L-6 0Z" fill="white" stroke="#a61955" stroke-width="2"/>` : "");
    $("pool-members").innerHTML = experts.length ? experts.map((e,i) => {
      const x = 326 + (i - (experts.length - 1)/2) * 33;
      return `<g><circle cx="${x}" cy="272" r="13" fill="${palette[i % palette.length]}" opacity="${i === chosen ? 1 : .18}"/><text x="${x}" y="276" style="fill:${i === chosen ? "white" : "var(--ink)"}">E${i+1}</text></g>`;
    }).join("") : '<text x="326" y="277">Empty</text>';
  }

  function schedule() {
    clearTimeout(timer);
    if (visible && running && automatic) timer = setTimeout(advance, phase === 3 ? 1050 : 780);
  }
  function advance() {
    if (++phase === 4) {
      if (batch === length) {
        running = false;
        chosen = -1;
        points = [];
        renderFlow();
        playback.forEach(button => button.disabled = true);
        controls.forEach(b => b.disabled = false);
        $("route-step").textContent = `C${collection+1} complete`;
        $("route-detail").textContent = "Choose a collection above to continue with the current expert pool.";
        return;
      }
      batch++;
      phase = 0;
    }
    tick();
  }
  function tick() {
    let title, detail;
    if (phase === 0) {
      chosen = -1;
      points = [];
      title = "Feed mini-batch";
      detail = "The frozen VLM reads the images and instructions in this batch.";
    } else if (phase === 1) {
      generate();
      title = "Extract features";
      detail = "One VLM pass supplies action conditioning features and the routing embeddings Zₜ.";
    } else if (phase === 2) {
      route();
      title = "Score the batch mean and test for expansion";
      detail = candidate < 0 ? "The pool is empty. Initialize the first expert." :
        `E${candidate+1} scores highest at the diamond. ${expand ? "Every input would increase its spread. Add an expert." : "At least one input would preserve or reduce its spread. Reuse this expert."}`;
    } else {
      update();
      title = `${expand ? "Initialize" : "Update"} E${chosen+1} and attach its LoRA`;
      detail = "The expert incorporates this batch into its centroid and spread. Its LoRA adapts the action module to the demonstrated action chunks.";
    }
    $("method-batch").textContent = `C${collection+1} · Mini-batch ${batch} of ${length}`;
    $("batch-track").innerHTML = range(length).map(i => `<span class="${i < batch ? "fed" : ""}"></span>`).join("");
    $("route-step").textContent = title;
    $("route-detail").textContent = detail;
    renderFlow();
    schedule();
  }
  function renderFlow() {
    $("flow-lora-label").classList.toggle("active", phase === 3);
    $("flow-lora-arrow").classList.toggle("active", phase === 3);
    $("flow-input-label").classList.toggle("active", phase === 0);
    $("flow-input-arrow").classList.toggle("active", phase === 0);
    $("flow-embedding-label").classList.toggle("active", phase === 1);
    $("flow-selection-label").classList.toggle("active", phase === 2);
    ["vlm","router","pool","action"].forEach((id,i) =>
      $("flow-"+id).classList.toggle("active", [phase <= 1,phase === 2,phase === 3,phase === 3][i]));
    draw();
  }
  function setAuto(value) {
    automatic = value;
    $("method-auto").setAttribute("aria-pressed", value);
    schedule();
  }
  function trackPlayback(action) {
    window.gtag?.("event", "method_playback_control", {
      action, collection_id: `C${collection+1}`, batch_number: batch
    });
  }
  $("method-auto").onclick = () => { trackPlayback(automatic ? "pause" : "play"); setAuto(!automatic); };
  $("method-step").onclick = () => { trackPlayback("step"); setAuto(false); advance(); };
  $("method-next").onclick = () => {
    trackPlayback("next_batch");
    setAuto(false);
    if (phase === 3) advance();
    while (running && phase < 3) advance();
    if (running && batch === length) advance();
  };
  $("method-reset").onclick = () => { trackPlayback("reset"); experts = []; setAuto(true); start(0); };
  start(0);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe($("method").querySelector(".method-board"));
})();
