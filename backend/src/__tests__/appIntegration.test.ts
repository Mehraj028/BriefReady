import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { createApp } from "../app.js";
import { analyzeInDemoMode } from "../services/demoAnalyzer.js";
import type { AIProvider } from "../services/aiProvider.js";

test("Demo Mode detects vague language, exclusions, conflicts, and explicit timelines accurately", () => {
  const vagueRes = analyzeInDemoMode(
    "I need a modern website for my clothing business with product pages and online ordering."
  );
  assert.equal(vagueRes.mode, "demo");
  assert.ok(vagueRes.vagueTerms.some((v) => v.term === "modern"));
  assert.equal(vagueRes.briefSections.timeline, null);
  assert.ok(
    vagueRes.confirmedRequirements.some((c) =>
      c.evidence.toLowerCase().includes("product pages")
    )
  );

  const exclRes = analyzeInDemoMode(
    "Create a portfolio website with Home, About, Projects and Contact pages. No online payment functionality is required. Deliver it by 20 December."
  );
  assert.ok(exclRes.confirmedExclusions.length >= 1);
  assert.equal(exclRes.briefSections.timeline?.evidence, "by 20 December");
  assert.ok(exclRes.deliverables.some((d) => d.includes("Home")));
  assert.ok(
    !exclRes.deliverables.some((d) => d.toLowerCase().includes("payment"))
  );

  const conflictRes = analyzeInDemoMode(
    "Build a 5 page website and deliver by 20 December, actually make it a 10 page site delivered by 5 January."
  );
  assert.ok(conflictRes.conflicts.length >= 2);
});

test("Auth, protected routes, Project CRUD, and cross-user isolation work end-to-end", async () => {
  const dbPath = path.resolve(process.cwd(), "data", "briefready-db.json");
  const hadDb = fs.existsSync(dbPath);
  const backup = hadDb ? fs.readFileSync(dbPath, "utf8") : null;

  const mockDemoProvider: AIProvider = {
    name: "gemini",
    isConfigured: () => false,
    generateStructuredBrief: async () => {
      throw new Error("Should use demo mode");
    },
  };

  const app = createApp(mockDemoProvider);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === "object");
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // Protected route without token
    const unauthRes = await fetch(`${baseUrl}/api/projects`);
    assert.equal(unauthRes.status, 401);

    // Signup User A
    const emailA = `usera-${Date.now()}@example.com`;
    const signupA = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alice Tester",
        email: emailA,
        password: "password123",
      }),
    });
    assert.equal(signupA.status, 201);
    const { token: tokenA } = (await signupA.json()) as { token: string };
    assert.ok(tokenA);

    // Duplicate signup rejected
    const dupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alice Two",
        email: emailA,
        password: "password123",
      }),
    });
    assert.equal(dupRes.status, 409);

    // Invalid password rejected
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailA, password: "wrongpassword" }),
    });
    assert.equal(badLogin.status, 401);

    // Valid login
    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailA, password: "password123" }),
    });
    assert.equal(goodLogin.status, 200);

    // Profile update
    const profileRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        name: "Alice Updated",
        email: emailA,
        role: "Project Manager",
      }),
    });
    assert.equal(profileRes.status, 200);

    // Create project as User A
    const createProj = await fetch(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        name: "Clothing Store Brief",
        requestText:
          "I need a modern website for my clothing business with product pages and online ordering.",
      }),
    });
    assert.equal(createProj.status, 201);
    const { project } = (await createProj.json()) as {
      project: { id: string; name: string; mode: string };
    };
    assert.equal(project.name, "Clothing Store Brief");
    assert.equal(project.mode, "demo");

    // Update project brief & checklist
    const updateProj = await fetch(`${baseUrl}/api/projects/${project.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        checklist: [{ id: "item-1", text: "Product pages", completed: true }],
      }),
    });
    assert.equal(updateProj.status, 200);

    // Signup User B and verify User B cannot access User A's project
    const signupB = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Bob Tester",
        email: `userb-${Date.now()}@example.com`,
        password: "password123",
      }),
    });
    assert.equal(signupB.status, 201);
    const { token: tokenB } = (await signupB.json()) as { token: string };

    const crossRead = await fetch(`${baseUrl}/api/projects/${project.id}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(crossRead.status, 404);

    const crossDelete = await fetch(`${baseUrl}/api/projects/${project.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(crossDelete.status, 404);

    // User A deletes project
    const delA = await fetch(`${baseUrl}/api/projects/${project.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(delA.status, 200);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (backup !== null) {
      fs.writeFileSync(dbPath, backup, "utf8");
    } else if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  }
});
