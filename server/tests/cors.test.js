import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import cors from "cors";
import express from "express";
import { createCorsOptions } from "../config/cors.js";

test("CORS supports configured origins, auth headers, and JSON auth responses", async (t) => {
  const frontendOrigin = "https://test-x6s7.vercel.app";
  const app = express();
  app.use(cors(createCorsOptions("http://localhost:5173, https://preview.example")));
  app.get("/api/auth/is-authenticated", (req, res) => {
    res.json({ isAuthenticated: false });
  });
  app.get("/test-error", (req, res) => {
    res.status(500).json({ message: "Internal server error" });
  });

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/api/auth/is-authenticated`;

  const response = await fetch(url, {
    headers: { Origin: frontendOrigin },
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /application\/json/);
  assert.equal(response.headers.get("access-control-allow-origin"), frontendOrigin);
  assert.equal(response.headers.get("access-control-allow-credentials"), "true");
  assert.match(response.headers.get("vary"), /Origin/);
  assert.deepEqual(await response.json(), { isAuthenticated: false });

  const localResponse = await fetch(url, {
    headers: { Origin: "http://localhost:5173" },
  });
  assert.equal(localResponse.headers.get("access-control-allow-origin"), "http://localhost:5173");

  const configuredResponse = await fetch(url, {
    headers: { Origin: "https://preview.example" },
  });
  assert.equal(configuredResponse.headers.get("access-control-allow-origin"), "https://preview.example");

  const errorResponse = await fetch(`http://127.0.0.1:${port}/test-error`, {
    headers: { Origin: frontendOrigin },
  });
  assert.equal(errorResponse.status, 500);
  assert.equal(errorResponse.headers.get("access-control-allow-origin"), frontendOrigin);
  assert.deepEqual(await errorResponse.json(), { message: "Internal server error" });

  const untrustedResponse = await fetch(url, {
    headers: { Origin: "https://untrusted.example" },
  });
  assert.equal(untrustedResponse.status, 200);
  assert.equal(untrustedResponse.headers.get("access-control-allow-origin"), null);

  const preflight = await fetch(url, {
    method: "OPTIONS",
    headers: {
      Origin: frontendOrigin,
      "Access-Control-Request-Method": "GET",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), frontendOrigin);
  assert.equal(preflight.headers.get("access-control-allow-credentials"), "true");
  assert.match(preflight.headers.get("access-control-allow-methods"), /\bOPTIONS\b/);
  assert.match(preflight.headers.get("access-control-allow-headers"), /Content-Type/i);
  assert.match(preflight.headers.get("access-control-allow-headers"), /Authorization/i);
});
