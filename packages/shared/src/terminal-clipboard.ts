export const OSC52_MAX_BYTES = 1_000_000;
export type OscClipboard = { kind: "write"; text: string } | { kind: "query"; selection: string } | { kind: "invalid" };
export function parseOsc52(data: string): OscClipboard {
  const separator = data.indexOf(";");
  if (separator < 0) return { kind: "invalid" };
  const selection = data.slice(0, separator);
  if (!/^[cps0-7]*$/.test(selection)) return { kind: "invalid" };
  const payload = data.slice(separator + 1);
  if (payload === "?") return { kind: "query", selection: selection || "c" };
  if (payload.length > Math.ceil(OSC52_MAX_BYTES / 3) * 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(payload)) return { kind: "invalid" };
  try {
    const binary = atob(payload);
    if (binary.length > OSC52_MAX_BYTES) return { kind: "invalid" };
    return { kind: "write", text: new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0))) };
  } catch { return { kind: "invalid" }; }
}
/** Clipboard queries never reveal existing local clipboard data to the remote. */
export function osc52EmptyReply(selection: string) { return `\x1b]52;${selection};\x1b\\`; }
