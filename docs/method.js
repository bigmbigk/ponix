"use strict";

(() => {
  const centers = {pen: [95, 66], tape1: [289, 70], orange: [131, 185], tape2: [319, 182]};
  const palette = Object.values(colors);
  const length = 6;
  let experts = [], points = [], mean, chosen, candidate, expand;
  let collection, batch, phase, timer, visible = false, running;
  const controls = robot.map((task, i) => {
    const button = document.createElement("button");
    button.textContent = `C${i + 1} · ${label(task)}`;
    button.title = instructions[i];
    button.onclick = () => start(i);
    $("method-collections").append(button);
    return button;
  });

  function start(i) {
    clearTimeout(timer);
    collection = i;
    batch = 1;
    phase = 0;
    running = true;
    controls.forEach((button, j) => {
      button.setAttribute("aria-pressed", i === j);
      button.disabled = true;
    });
    tick();
  }

  function generate() {
    const [x, y] = centers[robot[collection]];
    points = range(8).map(j => {
      const angle = j * Math.PI / 4 + batch * .7;
      const width = batch === 1 ? 9 : 21;
      return [x + 4 * Math.sin(batch + collection) + width * Math.cos(angle),
        y + 3 * Math.cos(batch - collection) + 9 * Math.sin(angle)];
    });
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
    if (expand) experts.push({mu: [0,0], scatter: [3000,3000], n: 0});
    const e = experts[chosen];
    for (const p of points) {
      e.n++;
      p.forEach((v,d) => {
        const delta = v - e.mu[d];
        e.mu[d] += delta / e.n;
        e.scatter[d] += delta * (v - e.mu[d]);
      });
    }
  }

  function draw() {
    $("kernel-space").innerHTML = experts.map((e,i) => {
      const [rx,ry] = e.scatter.map(s => 2 * Math.sqrt(s/e.n));
      const color = palette[i % palette.length];
      return `<ellipse cx="${e.mu[0]}" cy="${e.mu[1]}" rx="${rx}" ry="${ry}" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-width="2"/><text x="${e.mu[0]+rx+3}" y="${e.mu[1]}" fill="${color}" font-size="13">E${i+1}</text>`;
    }).join("") + points.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#263445"/>`).join("") +
      (phase >= 2 ? `<path transform="translate(${mean.join(" ")})" d="M0 -6L6 0L0 6L-6 0Z" fill="white" stroke="#a61955" stroke-width="2"/>` : "");
    $("expert-list").innerHTML = experts.length ? experts.map((e,i) =>
      `<span class="${i === chosen ? "selected" : ""}" style="--expert:${palette[i % palette.length]}">E${i+1}</span>`).join("") : "Expert pool is empty";
  }

  function schedule() {
    clearTimeout(timer);
    if (visible && running) timer = setTimeout(advance, phase === 3 ? 1050 : 780);
  }
  function advance() {
    if (++phase === 4) {
      if (batch === length) {
        running = false;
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
    ["vlm","router","pool","action"].forEach((id,i) =>
      $("flow-"+id).classList.toggle("active", [phase <= 1,phase === 2,phase === 3,phase === 3][i]));
    draw();
    schedule();
  }
  $("method-reset").onclick = () => { experts = []; start(0); };
  start(0);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe($("method").querySelector(".method-board"));
})();
