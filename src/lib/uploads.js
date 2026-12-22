export function decodeFile(value, allowed) {
  if (typeof value !== "string" || value.length > 700000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const bytes = Buffer.from(value, "base64");
  if (bytes.length < 8 || bytes.length > 512 * 1024 || bytes.toString("base64") !== value) return null;
  let type;
  if (bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) type = "image/png";
  else if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) type = "image/jpeg";
  else if (bytes.subarray(0, 5).toString() === "%PDF-") type = "application/pdf";
  return allowed.includes(type) ? { bytes, type } : null;
}
