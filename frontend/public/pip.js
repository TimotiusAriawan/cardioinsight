const heroCanvas = document.querySelector("#pip-hero");
const hero = heroCanvas.getContext("2d");
const outline = "#39251d";
const coral = "#e65d4c";
const rose = "#c84636";
const cream = "#fff0ca";
const teal = "#3a887c";
const heartShape = new Path2D("M150 197 C165 162 222 142 275 161 C325 136 389 164 410 220 C437 294 387 371 323 426 C301 446 275 430 247 412 C163 361 121 273 150 197 Z");
const vesselShapes = [
  { shape: new Path2D("M199 202 C195 158 195 113 189 73 C207 55 236 52 253 66 C250 108 261 146 267 171 Z"), fill: teal, end: [221, 65, 31, 10, -0.12] },
  { shape: new Path2D("M155 237 C149 201 138 165 121 139 C116 127 140 108 164 107 C176 126 194 163 203 187 Z"), fill: rose, end: [148, 124, 32, 11, -0.38] },
  { shape: new Path2D("M242 172 C240 128 257 112 278 98 L286 67 C294 56 314 59 321 69 L311 99 L325 102 L339 75 C355 67 367 76 368 90 L352 126 C351 145 361 167 373 193 Z"), fill: coral, end: [305, 66, 17, 6, 0.19] },
  { shape: new Path2D("M288 194 C307 172 352 149 396 119 C409 119 424 133 426 149 C403 183 385 195 382 233 Z"), fill: coral, end: [411, 134, 19, 8, 0.99] }
];
const waveGlove = new Path2D("M-12 -1 C-22 -11 -32 -21 -37 -34 C-40 -44 -30 -50 -22 -44 L-13 -34 L-16 -59 C-17 -70 -5 -75 1 -64 L7 -40 L12 -66 C15 -77 28 -75 29 -65 L25 -40 L38 -56 C45 -65 56 -57 51 -48 L37 -28 L52 -33 C63 -36 67 -25 57 -19 L38 -8 C36 8 24 13 10 9 C6 18 -9 16 -14 7 Z");
const hipGlove = new Path2D("M-12 -20 C-24 -22 -30 -10 -23 1 C-30 9 -25 22 -16 22 C-16 33 -3 34 3 27 C12 35 23 28 22 19 C33 17 33 3 25 -3 C25 -16 12 -22 4 -16 Z");
const shoeShape = new Path2D("M-40 13 C-43 6 -39 -7 -31 -11 C-19 -18 -9 -15 -1 -22 C4 -30 24 -30 33 -22 C38 -20 40 -7 41 6 C34 22 -27 23 -40 13 Z");
const soleShape = new Path2D("M-41 8 C-25 14 25 14 42 5 L42 15 C40 29 -32 33 -42 20 Z");
const mouthShape = new Path2D("M263 318 C288 331 326 327 352 307 C349 341 325 372 303 373 C285 374 272 352 263 318 Z");
const grain = document.createElement("canvas");
grain.width = 120;
grain.height = 120;
const grainContext = grain.getContext("2d");
for (let dot = 0; dot < 260; dot += 1) {
  const strength = dot % 3;
  grainContext.fillStyle = strength ? "#5b1e1629" : "#fff4d255";
  grainContext.fillRect((dot * 71) % 120, (dot * dot * 29 + dot) % 120, strength ? 1 : 1.5, 1);
}
const texture = hero.createPattern(grain, "repeat");

hero.lineCap = "round";
hero.lineJoin = "round";

function paint(shape, fill, width = 6) {
  hero.fillStyle = fill;
  hero.fill(shape);
  if (width) {
    hero.lineWidth = width;
    hero.strokeStyle = outline;
    hero.stroke(shape);
  }
}

function line(path, color = outline, width = 4) {
  hero.strokeStyle = color;
  hero.lineWidth = width;
  hero.stroke(new Path2D(path));
}

function ellipse(x, y, rx, ry, color, rotation = 0, stroke = 0) {
  const shape = new Path2D();
  shape.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  paint(shape, color, stroke);
}

function drawShoe(x, y, direction, tilt) {
  hero.save();
  hero.translate(x, y);
  hero.rotate(tilt);
  hero.scale(direction, 1);
  paint(shoeShape, cream);
  paint(soleShape, teal, 5);
  line("M-10 -16 Q0 -18 14 -9 M-2 -22 Q9 -24 21 -15", teal, 4);
  line("M-30 -3 Q-18 -11 -9 -8", "#fff8e4", 3);
  hero.restore();
}

function drawGlove(shape, x, y, angle, detail) {
  hero.save();
  hero.translate(x, y);
  hero.rotate(angle);
  paint(shape, cream, 5.5);
  line(detail, "#a7684b", 2.5);
  hero.restore();
}

function drawEye(x, y, size, tilt, blink) {
  hero.save();
  hero.translate(x, y);
  hero.rotate(tilt);
  if (blink < 0.16) {
    line("M-21 1 Q0 -8 21 1", outline, 5);
  } else {
    hero.scale(size, size * blink);
    ellipse(0, 0, 23, 42, cream, 0, 4);
    const pupil = new Path2D("M3 -34 C22 -32 25 3 15 30 Q6 46 -6 35 C-15 25 -17 15 -16 7 L0 -1 L-15 -9 C-13 -21 -7 -32 3 -34 Z");
    paint(pupil, outline, 0);
  }
  hero.restore();
}

function drawBadge() {
  ellipse(183, 234, 31, 31, teal, 0, 5);
  line("M159 236 L173 236 L180 226 L187 245 L195 230 L208 230", cream, 4);
  line("M163 219 Q176 204 190 207", "#84b7a2", 3);
}

function drawCharacter(time, motion) {
  hero.clearRect(0, 0, 560, 560);
  const entrance = motion ? Math.min(1, time / 1.85) : 1;
  const walking = Math.sin(entrance * Math.PI) * 1.65;
  const phase = time * 12;
  const idle = motion ? Math.sin(time * 2.05) : 0;
  const bob = -Math.abs(Math.sin(phase)) * walking * 8;
  const x = -225 * (1 - entrance) ** 1.7;
  const leftStride = Math.sin(phase) * walking * 22;
  const rightStride = -leftStride;
  const leftLift = Math.max(0, Math.cos(phase)) * walking * 14;
  const rightLift = Math.max(0, -Math.cos(phase)) * walking * 14;
  const footY = 488;
  const leftX = 212 + leftStride;
  const rightX = 331 + rightStride;

  hero.save();
  hero.translate(x, 0);
  ellipse(270, 518, 151 - idle * 4, 11, "#633a2350");
  line("M234 379 Q211 " + (432 + bob) + " " + leftX + " " + (footY - leftLift - 11), outline, 19);
  line("M295 391 Q323 " + (441 + bob) + " " + rightX + " " + (footY - rightLift - 10), outline, 19);
  drawShoe(leftX - 8, footY - leftLift, 1, leftStride / 120);
  drawShoe(rightX + 6, footY - rightLift, -1, rightStride / 120);

  hero.translate(275, 383);
  hero.rotate(idle * 0.022 + walking * Math.sin(phase) * 0.028);
  hero.scale(1 - idle * 0.021, 1 + idle * 0.026 - Math.abs(bob) * 0.002);
  hero.translate(-275, -383 + bob);
  const wave = motion ? Math.sin(time * 3.9) * 0.095 + Math.sin(phase) * walking * 0.12 : 0;
  const wristX = 454 + wave * 65;
  const wristY = 268 - wave * 76;
  line("M368 324 Q441 " + (339 + wave * 90) + " " + wristX + " " + wristY, outline, 19);
  line("M170 303 C107 284 86 334 136 363", outline, 19);
  drawGlove(waveGlove, wristX, wristY, wave * 2.7 - 0.13, "M-14 -25 Q-2 -24 2 -12 M13 -9 Q19 -20 32 -21");
  drawGlove(hipGlove, 139, 369, -0.28, "M-7 -2 Q-12 5 -9 13 M5 3 Q1 11 4 16");

  vesselShapes.forEach(({ shape, fill, end }) => {
    paint(shape, fill);
    ellipse(end[0], end[1], end[2], end[3], fill === teal ? "#24564c" : "#832e27", end[4], 4);
  });
  ellipse(351, 84, 15, 6, "#832e27", .28, 4);
  const bodyPaint = hero.createLinearGradient(140, 185, 368, 406);
  bodyPaint.addColorStop(0, "#f17b60");
  bodyPaint.addColorStop(.55, coral);
  bodyPaint.addColorStop(1, rose);
  paint(heartShape, bodyPaint, 7);
  hero.save();
  hero.clip(heartShape);
  hero.fillStyle = texture;
  hero.fillRect(120, 140, 325, 302);
  paint(new Path2D("M164 294 Q202 395 306 437 Q190 445 148 336 Z"), "#aa3a2e70", 0);
  hero.restore();
  line("M160 199 Q177 173 209 170 M284 168 Q324 153 351 169", "#ffc797", 4.5);
  line("M167 271 Q177 262 186 263 M172 278 Q187 268 195 270", "#994034", 2.7);
  drawBadge();

  const blinkCycle = motion ? time % 5.05 : 1;
  const blink = blinkCycle > 4.79 ? Math.max(.02, 1 - Math.sin((blinkCycle - 4.79) / .26 * Math.PI)) : 1;
  line("M228 219 Q239 204 256 213 M306 203 Q319 184 337 199", outline, 6);
  drawEye(247, 263, 1, -0.26, blink);
  drawEye(327, 249, .97, -0.23, blink);
  line("M209 307 Q217 299 228 299 M349 281 Q360 279 365 287", outline, 3);
  paint(mouthShape, "#4c221b", 4);
  hero.save();
  hero.clip(mouthShape);
  ellipse(313, 361, 22, 13, "#f68a7a", -.22);
  hero.restore();
  line("M290 381 Q305 388 322 379", "#683229", 3);
  hero.restore();
}

const toyCanvas = document.querySelector("#pip-vinyl");
const toy = toyCanvas.getContext("2d");
const toyAngle = document.querySelector("#toy-angle");
const toySpin = document.querySelector("#toy-spin");
const toySheet = new Image();
let toyAuto = true;
let angle = 0;
let nextTurn = 0;
let toyVisible = false;
let heroVisible = true;
let renderedToy = -1;
let elapsed = 0;
let lastFrame = 0;
let previousMotion;
toySheet.src = "/pip-vinyl-turntable.webp";

function drawToy(frame) {
  if (!toySheet.complete || !toySheet.naturalWidth || renderedToy === frame) return;
  renderedToy = frame;
  const cellWidth = toySheet.naturalWidth / 4;
  const cellHeight = toySheet.naturalHeight / 2;
  toy.clearRect(0, 0, 440, 440);
  const shadow = toy.createRadialGradient(220, 393, 8, 220, 393, 142);
  shadow.addColorStop(0, "#6c391e62");
  shadow.addColorStop(1, "#6c391e00");
  toy.save();
  toy.translate(0, 350);
  toy.scale(1, 0.12);
  toy.fillStyle = shadow;
  toy.fillRect(0, 240, 440, 300);
  toy.restore();
  toy.drawImage(toySheet, (frame % 4) * cellWidth, Math.floor(frame / 4) * cellHeight, cellWidth, cellHeight, 15, 13, 410, 410);
}

function syncSpin() {
  toySpin.setAttribute("aria-pressed", String(toyAuto));
  toySpin.textContent = toyAuto ? "Jeda putaran" : "Putar figur";
}

toyAngle.addEventListener("input", () => {
  toyAuto = false;
  angle = Number(toyAngle.value);
  drawToy(angle / 45);
  syncSpin();
});
toySpin.addEventListener("click", () => {
  toyAuto = !toyAuto;
  nextTurn = performance.now() + 620;
  syncSpin();
});
toySheet.addEventListener("load", () => drawToy(angle / 45));

const canvasVisibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.target === heroCanvas) heroVisible = entry.isIntersecting;
    if (entry.target === toyCanvas) toyVisible = entry.isIntersecting;
  }
});
canvasVisibility.observe(heroCanvas);
canvasVisibility.observe(toyCanvas);

function animateMascots(now) {
  const playing = !document.documentElement.classList.contains("motion-off");
  const delta = lastFrame ? Math.min(.05, (now - lastFrame) / 1000) : 0;
  lastFrame = now;
  if (heroVisible && (playing || playing !== previousMotion)) {
    if (playing) elapsed += delta;
    drawCharacter(elapsed, playing);
    previousMotion = playing;
  }
  if (toyVisible && toyAuto && playing && now >= nextTurn) {
    if (nextTurn) angle = (angle + 45) % 360;
    toyAngle.value = angle;
    drawToy(angle / 45);
    toyCanvas.animate([{ opacity: 0.89 }, { opacity: 1 }], { duration: 170, easing: "ease-out" });
    nextTurn = now + 620;
  }
  requestAnimationFrame(animateMascots);
}

function installPipIcon() {
  const icon = document.createElement("canvas");
  icon.width = icon.height = 64;
  const context = icon.getContext("2d");
  context.drawImage(heroCanvas, 134, 50, 291, 350, 6, 0, 52, 62);
  const picture = icon.toDataURL("image/png");
  const favicon = document.createElement("link");
  favicon.rel = "icon";
  favicon.href = picture;
  document.head.append(favicon);

  for (const mark of document.querySelectorAll(".brand-mark")) {
    const image = new Image();
    image.alt = "";
    image.src = picture;
    mark.replaceChildren(image);
  }
}

drawCharacter(0, false);
installPipIcon();
requestAnimationFrame(animateMascots);