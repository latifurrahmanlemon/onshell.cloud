import { expect, it, vi } from "vitest";
import { bearerAuth, cookieAuth, createTransport } from "./transport.js";

const baseUrl = "https://example.test";
const expired = () => Response.json({ error: "unauthorized" }, { status: 401 });
const pair = { accessToken: "new", refreshToken: "replacement" };

function setup(refresh: () => Promise<Response>) {
  const load = vi.fn(() => ({ accessToken: "old", refreshToken: "original" }));
  const save = vi.fn((tokens: typeof pair) => {
    load.mockReturnValue(tokens);
  });
  const clear = vi.fn();
  const fetch: typeof globalThis.fetch = async (url, init) => {
    if (String(url).endsWith("/auth/refresh")) return refresh();
    return new Headers(init?.headers).get("authorization") === "Bearer new"
      ? Response.json({ ok: true })
      : expired();
  };
  const auth = bearerAuth({ baseUrl, fetch, load, save, clear });
  return {
    load,
    save,
    clear,
    client: createTransport({ baseUrl, auth, fetch }),
  };
}

it("recovers a lost rotation response and shares the retry across requests", async () => {
  const refresh = vi
    .fn(async () => Response.json(pair))
    .mockRejectedValueOnce(new Error("timeout"));
  const { client, save, clear } = setup(refresh);
  await Promise.all(
    ["/auth/me", "/hosts"].map((path) =>
      expect(client.request(path)).resolves.toEqual({ ok: true }),
    ),
  );
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenCalledTimes(1);
  expect(clear).not.toHaveBeenCalled();
});

it.each([502, 401, 429])(
  "keeps offline grants on proxy HTTP %i",
  async (status) => {
    const { client, clear } = setup(
      async () => new Response("proxy", { status }),
    );
    await expect(client.request("/desktop/offline")).rejects.toMatchObject({
      status: 503,
    });
    expect(clear).not.toHaveBeenCalled();
  },
);

it("clears credentials for an actual rejection", async () => {
  const { client, clear } = setup(async () =>
    Response.json({ error: "invalid_refresh_token" }, { status: 401 }),
  );
  await expect(client.request("/auth/me")).rejects.toMatchObject({
    status: 401,
  });
  expect(clear).toHaveBeenCalledOnce();
});

it("does not overwrite a newer login", async () => {
  const { client, load, save } = setup(async () => {
    load.mockReturnValue({ accessToken: "other", refreshToken: "other" });
    return Response.json(pair);
  });
  await expect(client.request("/auth/me")).rejects.toMatchObject({
    status: 409,
  });
  expect(save).not.toHaveBeenCalled();
});

it("does not redirect the browser to login on a renewal outage", async () => {
  const fetch: typeof globalThis.fetch = async (url) => {
    if (String(url).endsWith("/auth/refresh")) throw new Error("offline");
    return expired();
  };
  const auth = cookieAuth({ baseUrl, fetch });
  await expect(
    createTransport({ baseUrl, auth, fetch }).request("/auth/me"),
  ).rejects.toMatchObject({ status: 503 });
  await expect(auth.keepAlive()).resolves.toBe(false);
});
