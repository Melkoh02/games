// Break a word into the given number of lines, keeping the longest line short.
function splitIntoLines(parts, lineCount) {
  if (lineCount === 1) return [parts.join("").trim()];
  let best = null;
  for (let i = 1; i <= parts.length - lineCount + 1; i += 1) {
    const lines = [parts.slice(0, i).join("").trim(), ...splitIntoLines(parts.slice(i), lineCount - 1)];
    const longest = Math.max(...lines.map((line) => line.length));
    if (!best || longest < best.longest) best = { lines, longest };
  }
  return best.lines;
}

// Fill an area with text, using whichever line count (up to three) lets it be drawn largest.
function fitText(el, area, value, maxSize = Infinity) {
  const parts = value.match(/[^\s・·]+[\s・·]*/g);
  let best = null;
  for (let lineCount = 1; lineCount <= Math.min(3, parts.length); lineCount += 1) {
    const lines = splitIntoLines(parts, lineCount);
    const longest = Math.max(...lines.map((line) => line.length));
    const text = lines.join("\n");
    const stretch = longest <= 6 ? "125%" : longest <= 10 ? "100%" : "80%";
    el.textContent = text;
    el.style.fontStretch = stretch;
    el.style.fontSize = "100px";
    const scale = Math.min(area.clientWidth / el.offsetWidth, area.clientHeight / el.offsetHeight);
    if (!best || scale > best.scale) best = { text, stretch, scale };
  }
  el.textContent = best.text;
  el.style.fontStretch = best.stretch;
  el.style.fontSize = `${Math.floor(Math.min(best.scale * 96, maxSize))}px`;
}

// Shrink text from its stylesheet size until its longest word fits the element.
function shrinkToFit(el) {
  el.style.fontSize = "";
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth && size > 12) {
    size *= 0.94;
    el.style.fontSize = `${size}px`;
  }
}
