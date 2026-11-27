import { expect, it } from "vitest";
import { parseOsc52, osc52EmptyReply, OSC52_MAX_BYTES } from "./terminal-clipboard.js";
const encoded = (s: string) => Buffer.from(s).toString("base64");
it("decodes UTF-8 clipboard writes well beyond 512 characters", () => {
 const text = "বাংলা Claude output 🌍\n".repeat(1000);
 expect(parseOsc52(`c;${encoded(text)}`)).toEqual({kind:"write",text});
});
it("bounds decoded bytes and rejects malformed data", () => {
 expect(parseOsc52(`c;${encoded("a".repeat(OSC52_MAX_BYTES))}`).kind).toBe("write");
 expect(parseOsc52(`c;${encoded("a".repeat(OSC52_MAX_BYTES+1))}`).kind).toBe("invalid");
 for (const value of ["bad", "c;%%%", "x;YWJj", "c;/w=="]) expect(parseOsc52(value).kind).toBe("invalid");
});
it("handles clearing and refuses to expose the existing clipboard to queries", () => {
 expect(parseOsc52("c;")).toEqual({kind:"write",text:""});
 expect(parseOsc52(";?")).toEqual({kind:"query",selection:"c"});
 expect(osc52EmptyReply("c")).toBe("\x1b]52;c;\x1b\\");
});
