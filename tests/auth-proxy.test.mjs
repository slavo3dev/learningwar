import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { mock, test } from "node:test";
import { NextRequest } from "next/server.js";

registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier === "next/server" ? "next/server.js" : specifier,
      context,
    );
  },
});

let user = null;
let refreshedCookies = [];
mock.module("@supabase/ssr", {
  exports: {
    createServerClient(_url, _key, { cookies }) {
      return {
        auth: {
          async getUser() {
            if (refreshedCookies.length > 0) {
              cookies.setAll(refreshedCookies, {
                "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
                Expires: "0",
                Pragma: "no-cache",
              });
            }
            return { data: { user } };
          },
        },
      };
    },
  },
});

const { updateSession } = await import("../lib/supabase/middleware.ts");

test("the homepage stays visible to signed-out visitors", async () => {
  user = null;
  refreshedCookies = [];
  const response = await updateSession(new NextRequest("https://example.com/"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
});

test("signed-in visitors go from the homepage to the dashboard with refreshed cookies", async () => {
  user = { id: "user-1" };
  refreshedCookies = [
    {
      name: "session",
      value: "refreshed",
      options: { path: "/", httpOnly: true, sameSite: "lax" },
    },
  ];
  const response = await updateSession(new NextRequest("https://example.com/"));
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "https://example.com/dashboard");
  assert.equal(
    response.headers.get("cache-control"),
    "private, no-cache, no-store, must-revalidate, max-age=0",
  );
  assert.equal(response.headers.get("pragma"), "no-cache");
  assert.equal(response.headers.get("expires"), "0");
  assert.deepEqual(response.cookies.get("session"), {
    name: "session",
    value: "refreshed",
    path: "/",
    httpOnly: true,
    sameSite: "lax",
  });
});

test("a refreshed session retains cache headers without a redirect", async () => {
  user = { id: "user-1" };
  refreshedCookies = [
    { name: "session", value: "refreshed", options: { path: "/" } },
  ];
  const response = await updateSession(
    new NextRequest("https://example.com/dashboard"),
  );
  assert.equal(response.status, 200);
  assert.equal(response.cookies.get("session")?.value, "refreshed");
  assert.equal(
    response.headers.get("cache-control"),
    "private, no-cache, no-store, must-revalidate, max-age=0",
  );
});

test("auth pages and dashboard keep their existing access rules", async () => {
  refreshedCookies = [];
  user = { id: "user-1" };
  const signIn = await updateSession(
    new NextRequest("https://example.com/auth/sign-in"),
  );
  assert.equal(signIn.headers.get("location"), "https://example.com/dashboard");
  assert.equal(signIn.headers.get("cache-control"), "private, no-store");

  const callback = await updateSession(
    new NextRequest("https://example.com/auth/callback?code=example"),
  );
  assert.equal(callback.status, 200);
  assert.equal(callback.headers.get("location"), null);

  user = null;
  refreshedCookies = [
    { name: "session", value: "", options: { path: "/", maxAge: 0 } },
  ];
  const dashboard = await updateSession(
    new NextRequest("https://example.com/dashboard"),
  );
  assert.equal(
    dashboard.headers.get("location"),
    "https://example.com/auth/sign-in?redirectedFrom=%2Fdashboard",
  );
  assert.equal(dashboard.cookies.get("session")?.maxAge, 0);
  assert.equal(dashboard.headers.get("pragma"), "no-cache");
  assert.equal(dashboard.headers.get("expires"), "0");
});
