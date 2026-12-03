import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import cors from "cors";
import express from "express";
import { createCorsOptions } from "../config/cors.js";

test("CORS supports configured origins, auth headers, and JSON auth responses", async (t) => {
  const frontendOrigin = "https://test-x6s7.vercel.app";
  const app = express();
  app.use(cors(createCorsOptions(`${frontendOrigin}, http://localhost:5173`)));
  app.get("/api/auth/is-authenticated", (req, res) => {
    res.json({ isAuthenticated: false });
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
  assert.deepEqual(await response.json(), { isAuthenticated: false });

  const localResponse = await fetch(url, {
    headers: { Origin: "http://localhost:5173" },
  });
  assert.equal(localResponse.headers.get("access-control-allow-origin"), "http://localhost:5173");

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

test("CORS does not grant unconfigured origins access", () => {
  const options = createCorsOptions("https://test-x6s7.vercel.app,http://localhost:5173");
  let allowed;

  options.origin("https://untrusted.example", (error, isAllowed) => {
    assert.ifError(error);
    allowed = isAllowed;
  });

  assert.equal(allowed, false);
});
