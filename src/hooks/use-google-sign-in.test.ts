import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
const look = async (google: boolean) => {
  const ask = vi.fn(async () => Response.json({ external: { google } }));
  vi.stubGlobal("fetch", ask);
  const { useGoogleSignIn } = await import("./use-google-sign-in");
  const { result } = renderHook(() => useGoogleSignIn());
  await waitFor(() => expect(ask).toHaveBeenCalled());
  return result;
};
it("offers Google only when it is switched on", async () => {
  const on = await look(true);
  await waitFor(() => expect(on.current).toBe(true));
});
it("hides Google when it is switched off", async () => {
  const off = await look(false);
  await new Promise((r) => setTimeout(r, 20));
  expect(off.current).toBe(false);
});
