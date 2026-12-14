import assert from "node:assert/strict";
import { test } from "node:test";
import { handleRequest } from "./index.ts";
import { MemoryKv } from "./memory-kv.ts";
import type { Env } from "./types.ts";

const env = (): Env => ({ FEED: new MemoryKv(), ALERT_WEBHOOK_SECRET: "s3cret", ALERT_GITHUB_TOKEN: "tok" });
const payload = { name: "activity-feed errors", text: "Error rate high", data: { error: "TypeError: x" } };

function fakeGithub() {
  const issues: Array<{ title: string; body: string; labels: string[] }> = [];
  const impl = (async (url: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      issues.push(JSON.parse(String(init.body)));
      return new Response("{}", { status: 201 });
    }
    return new Response(JSON.stringify(issues), { status: 200 });
  }) as unknown as typeof fetch;
  return { issues, impl };
}

const post = (secret?: string, body: unknown = payload) =>
  new Request("https://w.example/alert", {
    method: "POST",
    headers: secret ? { "cf-webhook-auth": secret } : {},
    body: JSON.stringify(body),
  });

test("rejects missing or wrong secret and creates no issue", async () => {
  const gh = fakeGithub();
  assert.equal((await handleRequest(post(), env(), gh.impl)).status, 401);
  assert.equal((await handleRequest(post("wrong"), env(), gh.impl)).status, 401);
  const noSecret: Env = { FEED: new MemoryKv(), ALERT_GITHUB_TOKEN: "tok" };
  assert.equal((await handleRequest(post("anything"), noSecret, gh.impl)).status, 401);
  assert.equal(gh.issues.length, 0);
});

test("creates one labelled issue with fenced payload; duplicate creates none", async () => {
  const gh = fakeGithub();
  const first = await handleRequest(post("s3cret"), env(), gh.impl);
  assert.equal(first.status, 201);
  assert.equal(gh.issues.length, 1);
  assert.deepEqual(gh.issues[0].labels, ["factory", "factory:triage"]);
  assert.match(gh.issues[0].body, /<<<UNTRUSTED_DATA:[0-9a-f]{32}/);
  assert.match(gh.issues[0].body, /TypeError: x/);
  const second = await handleRequest(post("s3cret"), env(), gh.impl);
  assert.equal(second.status, 200);
  assert.equal(gh.issues.length, 1);
  await handleRequest(post("s3cret", { ...payload, data: { error: "Other" } }), env(), gh.impl);
  assert.equal(gh.issues.length, 2);
});
