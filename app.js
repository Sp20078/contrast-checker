import {
  buildQuery,
  evaluate,
  formatRatio,
  parseHex,
  readColors,
  toHex,
} from "./contrast.js";

const textPicker = document.getElementById("text-picker");
const textHex = document.getElementById("text-hex");
const bgPicker = document.getElementById("bg-picker");
const bgHex = document.getElementById("bg-hex");
const swapButton = document.getElementById("swap");
const errorMessage = document.getElementById("error");
const preview = document.getElementById("preview");
const ratioOutput = document.getElementById("ratio");

const cells = {
  normalAA: document.getElementById("normal-aa"),
  normalAAA: document.getElementById("normal-aaa"),
  largeAA: document.getElementById("large-aa"),
  largeAAA: document.getElementById("large-aaa"),
};

function setCell(cell, pass) {
  cell.textContent = pass ? "Pass" : "Fail";
  cell.className = pass ? "pass" : "fail";
}

function render() {
  const result = evaluate(textHex.value, bgHex.value);

  if (!result) {
    errorMessage.classList.remove("hidden");
    return;
  }

  errorMessage.classList.add("hidden");

  textPicker.value = result.text;
  bgPicker.value = result.background;
  preview.style.color = result.text;
  preview.style.backgroundColor = result.background;
  ratioOutput.textContent = formatRatio(result.ratio);

  setCell(cells.normalAA, result.grades.normalAA);
  setCell(cells.normalAAA, result.grades.normalAAA);
  setCell(cells.largeAA, result.grades.largeAA);
  setCell(cells.largeAAA, result.grades.largeAAA);

  updateUrl(result);
}

function updateUrl(result) {
  const query = buildQuery(result.text, result.background);
  if (!query) return;
  if (window.location.search === query) return;
  history.replaceState(null, "", window.location.pathname + query + window.location.hash);
}

textPicker.addEventListener("input", function () {
  textHex.value = textPicker.value;
  render();
});

bgPicker.addEventListener("input", function () {
  bgHex.value = bgPicker.value;
  render();
});

textHex.addEventListener("input", render);
bgHex.addEventListener("input", render);

function normalizeField(field) {
  const parsed = parseHex(field.value);
  if (parsed) field.value = toHex(parsed);
  render();
}

textHex.addEventListener("blur", function () {
  normalizeField(textHex);
});

bgHex.addEventListener("blur", function () {
  normalizeField(bgHex);
});

swapButton.addEventListener("click", function () {
  const text = parseHex(textHex.value);
  const background = parseHex(bgHex.value);
  if (!text || !background) return;

  textHex.value = toHex(background);
  bgHex.value = toHex(text);
  render();
});

const initial = readColors(window.location.search);
if (initial) {
  textHex.value = initial.text;
  bgHex.value = initial.background;
}

render();
