export default (color) => {
  return convertColor(color);
};

function convertColor(value) {
  if (typeof value === "string") {
    value = value.trim();

    // Handle hex: #fff, #ffffff, or #00000010
    if (value.startsWith("#")) {
      let hex = value.slice(1);
      if (hex.length === 3) {
        hex = hex
          .split("")
          .map((c) => c + c)
          .join("");
      }
      if (hex.length === 6 || hex.length === 8) {
        const bigint = parseInt(hex.slice(0, 6), 16);
        const r = (bigint >> 16) & 255;
        const g = (bigint >> 8) & 255;
        const b = bigint & 255;
        if (hex.length === 8) {
          const a = parseInt(hex.slice(6, 8), 16) / 255;
          return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
        }
        return `rgb(${r}, ${g}, ${b})`;
      }
      throw new Error("Invalid HEX format");
    }

    // Handle rgb/rgba string
    const rgbMatch = value.match(/^rgba?\(([^)]+)\)$/i);
    if (rgbMatch) {
      const parts = rgbMatch[1].split(",").map(Number);
      if (parts.length < 3 || parts.length > 4) {
        throw new Error("Invalid RGB(A) format");
      }
      const [r, g, b, a] = parts;
      if ([r, g, b].some((v) => isNaN(v) || v < 0 || v > 255)) {
        throw new Error("RGB values must be between 0 and 255");
      }
      return a !== undefined
        ? `rgba(${r}, ${g}, ${b}, ${a})`
        : `rgb(${r}, ${g}, ${b})`;
    }

    throw new Error("Unsupported color format");
  }

  // Object to HEX
  if (typeof value === "object" && value !== null) {
    const { r, g, b, a } = value;
    if ([r, g, b].some((v) => typeof v !== "number")) {
      throw new Error("Invalid RGB object");
    }
    const toHex = (x) => x.toString(16).padStart(2, "0");
    const hex = "#" + toHex(r) + toHex(g) + toHex(b);
    return a !== undefined ? hex + toHex(Math.round(a * 255)) : hex;
  }

  throw new Error("Input must be a hex string, rgb(a) string, or RGB object");
}
