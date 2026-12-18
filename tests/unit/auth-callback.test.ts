import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "../../src/app/auth/callback/route";

const auth = vi.hoisted(() => ({
  verifyOtp: vi.fn(), exchangeCodeForSession: vi.fn(), onAuthStateChange: vi.fn(), unsubscribe: vi.fn(),
}));
vi.mock("@/lib/supabase/env", () => ({ configured: true }));
vi.mock("@/lib/supabase/server", () => ({ server: async () => ({ auth }) }));

const callback = (query: string) => GET(new NextRequest("http://127.0.0.1:3000/auth/callback" + query));

beforeEach(() => {
  vi.resetAllMocks();
  auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: auth.unsubscribe } } });
});

it("sends a successful recovery code to the password update form", async () => {
  auth.exchangeCodeForSession.mockImplementation(async () => {
    auth.onAuthStateChange.mock.calls[0][0]("PASSWORD_RECOVERY");
    return { error: null };
  });
  const response = await callback("?code=fixture-code");
  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("/auth?mode=update");
  expect(auth.unsubscribe).toHaveBeenCalledOnce();
});

it("keeps the regular sign-in callback and failed-link handling", async () => {
  auth.exchangeCodeForSession.mockResolvedValueOnce({ error: null })
    .mockResolvedValueOnce({ error: new Error("Invalid code") });
  expect((await callback("?code=fixture-code")).headers.get("location")).toBe("/dashboard");
  expect((await callback("?code=expired")).headers.get("location")).toBe("/auth?error=link");
});

it("preserves the recovery token hash flow", async () => {
  auth.verifyOtp.mockResolvedValue({ error: null });
  expect((await callback("?token_hash=fixture-token&type=recovery")).headers.get("location")).toBe("/auth?mode=update");
  expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: "fixture-token", type: "recovery" });
});
