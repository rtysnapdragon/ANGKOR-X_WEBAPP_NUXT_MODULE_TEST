export default (primary) => {
  const color = primary ?? getPrimaryColor();
  const luminance = getLuminance(color);
  return luminance;
};

function getPrimaryColor() {
  const element = document.createElement("div");
  element.className = "bg-primary";
  document.body.appendChild(element);
  const color = getComputedStyle(element).backgroundColor;
  document.body.removeChild(element);
  return color;
}

function getLuminance(rgb) {
  const rgbArray = rgb
    .replace(/rgba?\(|\s+|\)/g, "")
    .split(",")
    .slice(0, 3) // Get only R, G, B values
    .map(Number)
    .map((v) => v / 255) // Normalize to 0-1
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));

  return 0.2126 * rgbArray[0] + 0.7152 * rgbArray[1] + 0.0722 * rgbArray[2];
}
