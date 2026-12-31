import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, existsSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const ADMIN_USER = "admin";
const ADMIN_PASS = "TestAdminPass!2026";
const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

let tmpDir = "";
let baseUrl = "";
let serverProc = null;
let serverStderr = "";

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      if (!addr || typeof addr === "string") {
        srv.close(() => reject(new Error("Could not allocate port")));
        return;
      }
      const { port } = addr;
      srv.close(() => resolve(port));
    });
  });
}

function extractCookie(res) {
  const setCookie = res.headers.getSetCookie?.() ?? [];
  for (const c of setCookie) {
    if (c.startsWith("kprc_admin_session=")) {
      return c.split(";")[0];
    }
  }
  const single = res.headers.get("set-cookie");
  if (single && single.startsWith("kprc_admin_session=")) {
    return single.split(";")[0];
  }
  return "";
}

async function api(pathname, { method = "GET", cookie = "", headers = {}, body } = {}) {
  const reqHeaders = { ...headers };
  if (cookie) reqHeaders.Cookie = cookie;
  const init = { method, headers: reqHeaders };
  if (body !== undefined) {
    if (body instanceof FormData) {
      init.body = body;
    } else if (typeof body === "string") {
      if (!reqHeaders["Content-Type"]) reqHeaders["Content-Type"] = "application/json";
      init.body = body;
    } else {
      reqHeaders["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
  }
  const res = await fetch(`${baseUrl}${pathname}`, init);
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { res, status: res.status, json };
}

async function login(username, password, ip = "10.0.0.1") {
  const out = await api("/api/auth/login", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: { username, password },
  });
  return { ...out, cookie: extractCookie(out.res) };
}

async function waitForHealth(url, timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${url}/api/health`);
      if (r.status === 200) return;
    } catch {
      // retry until server boots
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server failed to become healthy within ${timeoutMs}ms.\n${serverStderr}`);
}

describe("KPRC CMS Security, RBAC, Validation & Integrity E2E", () => {
  let adminCookie = "";

  before(async () => {
    tmpDir = mkdtempSync(path.join(os.tmpdir(), "kprc-e2e-"));
    const port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}`;
    const nextBin = path.resolve(process.cwd(), "node_modules/.bin/next");

    serverProc = spawn(nextBin, ["start", "-H", "127.0.0.1", "-p", String(port)], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        KPRC_DATA_DIR: tmpDir,
        KPRC_ADMIN_USER: ADMIN_USER,
        KPRC_ADMIN_PASSWORD: ADMIN_PASS,
        KPRC_SECURE_COOKIE: "0",
      },
      stdio: ["ignore", "ignore", "pipe"],
    });
    serverProc.stderr?.on("data", (chunk) => {
      serverStderr += chunk.toString();
    });

    await waitForHealth(baseUrl);
    const loginRes = await login(ADMIN_USER.toUpperCase(), ADMIN_PASS, "10.0.0.10");
    assert.equal(loginRes.status, 200, "Case-insensitive ADMIN login must succeed");
    assert.ok(loginRes.cookie, "Session cookie must be issued");
    adminCookie = loginRes.cookie;
  });

  after(async () => {
    if (serverProc && serverProc.exitCode === null) {
      serverProc.kill("SIGTERM");
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          serverProc?.kill("SIGKILL");
          resolve();
        }, 5000);
        serverProc.once("exit", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    if (tmpDir && existsSync(tmpDir)) {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("exposes GET /api/health and private no-store headers on admin/auth APIs", async () => {
    const h = await api("/api/health");
    assert.equal(h.status, 200);
    assert.equal(h.json?.ok, true);
    assert.equal(h.json?.status, "healthy");
    assert.match(h.res.headers.get("cache-control") ?? "", /no-store/);

    const me = await api("/api/auth/me", { cookie: adminCookie });
    assert.equal(me.status, 200);
    assert.match(me.res.headers.get("cache-control") ?? "", /no-store/);

    const ov = await api("/api/admin/overview", { cookie: adminCookie });
    assert.equal(ov.status, 200);
    assert.match(ov.res.headers.get("cache-control") ?? "", /no-store/);
  });

  it("blocks cross-origin CSRF mutating requests", async () => {
    const res = await api("/api/admin/items/events", {
      method: "POST",
      cookie: adminCookie,
      headers: { Origin: "https://evil.example" },
      body: { title: "Should be blocked" },
    });
    assert.equal(res.status, 403);
  });

  it("enforces login rate limiting and logs AUTH_LOGIN_FAILED/SUCCESS", async () => {
    for (let i = 0; i < 5; i++) {
      const bad = await login("ghostuser", "wrongpass123", "10.9.9.1");
      assert.equal(bad.status, 401);
    }
    const blocked = await login("ghostuser", "wrongpass123", "10.9.9.1");
    assert.equal(blocked.status, 429);
    assert.ok(blocked.res.headers.get("retry-after"));

    const audit = await api("/api/admin/audit?action=AUTH_LOGIN_FAILED&limit=10", { cookie: adminCookie });
    assert.equal(audit.status, 200);
    assert.ok(audit.json.total >= 5);
    assert.equal(audit.json.data[0].ip, "10.9.9.1");
  });

  it("prevents manageUsers privilege escalation (F-01)", async () => {
    const roleRes = await api("/api/admin/roles", {
      method: "POST",
      cookie: adminCookie,
      body: {
        slug: "user_mgr_only",
        name: "مدیر فقط کاربران",
        permissions: { manageUsers: true },
      },
    });
    assert.equal(roleRes.status, 201);

    const mgrCreate = await api("/api/admin/users", {
      method: "POST",
      cookie: adminCookie,
      body: {
        username: "umgr1",
        displayName: "مدیر کاربر",
        password: "UserMgrPass!23",
        role: "user_mgr_only",
      },
    });
    assert.equal(mgrCreate.status, 201);

    const mgrLogin = await login("umgr1", "UserMgrPass!23", "10.0.0.21");
    assert.equal(mgrLogin.status, 200);

    // Cannot create an editor (exceeds permissions)
    const escCreate = await api("/api/admin/users", {
      method: "POST",
      cookie: mgrLogin.cookie,
      body: {
        username: "hacker_ed",
        displayName: "Hacker",
        password: "StrongPassword!1",
        role: "editor",
      },
    });
    assert.equal(escCreate.status, 400);

    // Create a low-privilege empty role, then verify manager can assign that
    const emptyRole = await api("/api/admin/roles", {
      method: "POST",
      cookie: adminCookie,
      body: { slug: "minimal_role", name: "حداقل دسترسی", permissions: {} },
    });
    assert.equal(emptyRole.status, 201);

    const allowedCreate = await api("/api/admin/users", {
      method: "POST",
      cookie: mgrLogin.cookie,
      body: {
        username: "minuser1",
        displayName: "Minimal User",
        password: "MinimalPassword!1",
        role: "minimal_role",
      },
    });
    assert.equal(allowedCreate.status, 201);

    // Cannot reset super-admin password
    const usersList = await api("/api/admin/users", { cookie: mgrLogin.cookie });
    const adminRow = usersList.json.data.find((u) => u.username === "admin");
    assert.ok(adminRow);
    const resetAdmin = await api(`/api/admin/users/${adminRow.id}`, {
      method: "PATCH",
      cookie: mgrLogin.cookie,
      body: { newPassword: "HijackedPassword!1" },
    });
    assert.equal(resetAdmin.status, 400);
  });

  it("enforces manageRoles boundaries and prevents last super-admin removal (F-02)", async () => {
    const roleRes = await api("/api/admin/roles", {
      method: "POST",
      cookie: adminCookie,
      body: {
        slug: "role_mgr_only",
        name: "مدیر نقش محدود",
        permissions: { manageRoles: true },
      },
    });
    assert.equal(roleRes.status, 201);

    const rmUser = await api("/api/admin/users", {
      method: "POST",
      cookie: adminCookie,
      body: {
        username: "rolemgr1",
        displayName: "Role Mgr",
        password: "RoleMgrPass!23",
        role: "role_mgr_only",
      },
    });
    assert.equal(rmUser.status, 201);
    const rmLogin = await login("rolemgr1", "RoleMgrPass!23", "10.0.0.22");
    assert.equal(rmLogin.status, 200);

    // Cannot edit system role
    const editEditor = await api("/api/admin/roles/editor", {
      method: "PATCH",
      cookie: rmLogin.cookie,
      body: { name: "Hacked Editor" },
    });
    assert.equal(editEditor.status, 400);

    // Cannot edit own role
    const editSelf = await api("/api/admin/roles/role_mgr_only", {
      method: "PATCH",
      cookie: rmLogin.cookie,
      body: { name: "Renamed Self" },
    });
    assert.equal(editSelf.status, 400);

    // Create custom super-admin role, verify non-super cannot downgrade or delete it
    const customSuper = await api("/api/admin/roles", {
      method: "POST",
      cookie: adminCookie,
      body: {
        slug: "custom_super",
        name: "سوپرادمین سفارشی",
        permissions: { isSuperAdmin: true },
      },
    });
    assert.equal(customSuper.status, 201);

    const downgradeByNonSuper = await api("/api/admin/roles/custom_super", {
      method: "PATCH",
      cookie: rmLogin.cookie,
      body: { permissions: {} },
    });
    assert.equal(downgradeByNonSuper.status, 400);

    const deleteByNonSuper = await api("/api/admin/roles/custom_super", {
      method: "DELETE",
      cookie: rmLogin.cookie,
    });
    assert.equal(deleteByNonSuper.status, 400);

    // Clean up custom_super as admin
    const delOk = await api("/api/admin/roles/custom_super", {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(delOk.status, 200);
  });

  it("hardens submissions validation, private attachments table, and forged URL protection (F-04/05/06/25)", async () => {
    // Contact via multipart missing required fields -> 400
    const badContactFd = new FormData();
    badContactFd.set("formType", "contact");
    badContactFd.set("firstName", "Ali");
    const badContact = await api("/api/submissions", { method: "POST", body: badContactFd });
    assert.equal(badContact.status, 400);

    // Contact with file upload -> 400
    const fileContactFd = new FormData();
    fileContactFd.set("formType", "contact");
    fileContactFd.set("firstName", "Ali");
    fileContactFd.set("lastName", "Reza");
    fileContactFd.set("phoneNumber", "09123456789");
    fileContactFd.set("description", "Hello");
    fileContactFd.set("file", new Blob([VALID_PNG], { type: "image/png" }), "test.png");
    const fileContact = await api("/api/submissions", { method: "POST", body: fileContactFd });
    assert.equal(fileContact.status, 400);

    // Create a victim sentinel file in private-uploads and ensure forged attachments NEVER delete it
    const sentinelName = "sub-sentinel-keep.png";
    const sentinelPath = path.join(tmpDir, "private-uploads", sentinelName);
    writeFileSync(sentinelPath, VALID_PNG);

    const forgedContact = await api("/api/submissions", {
      method: "POST",
      body: {
        formType: "contact",
        firstName: "Ali",
        lastName: "Ahmadi",
        phoneNumber: "09123456789",
        description: "Test message",
        attachments: { file: `/api/admin/submissions/file/${sentinelName}` },
      },
    });
    assert.equal(forgedContact.status, 201);
    assert.match(forgedContact.json.trackingCode, /^CON-[A-Z0-9]+-[A-F0-9]{8}$/);

    const delForged = await api(`/api/admin/submissions/${forgedContact.json.id}`, {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(delForged.status, 200);
    assert.equal(existsSync(sentinelPath), true, "Forged attachment URL must NOT delete unrelated file");

    // Resume referencing nonexistent jobId -> 400
    const badJobFd = new FormData();
    badJobFd.set("formType", "resume");
    badJobFd.set("jobId", "does-not-exist");
    badJobFd.set("fullName", "Sara");
    badJobFd.set("phoneNumber", "09121112233");
    badJobFd.set("email", "sara@example.com");
    badJobFd.set("file", new Blob([VALID_PNG], { type: "image/png" }), "cv.png");
    const badJob = await api("/api/submissions", { method: "POST", body: badJobFd });
    assert.equal(badJob.status, 400);

    // Valid resume referencing an active job
    const job = await api("/api/admin/items/jobs", {
      method: "POST",
      cookie: adminCookie,
      body: { title: "مهندس فرآیند", status: "ACTIVE" },
    });
    assert.equal(job.status, 201);

    const goodResumeFd = new FormData();
    goodResumeFd.set("formType", "resume");
    goodResumeFd.set("jobId", job.json.data.id);
    goodResumeFd.set("fullName", "Sara Karimi");
    goodResumeFd.set("phoneNumber", "۰۹۱۲۱۱۱۲۲۳۳");
    goodResumeFd.set("email", "sara@example.com");
    goodResumeFd.set("file", new Blob([VALID_PNG], { type: "image/png" }), "cv.png");
    const goodResume = await api("/api/submissions", { method: "POST", body: goodResumeFd });
    assert.equal(goodResume.status, 201);

    // Verify attachment exists in submission_attachments table
    const db = new DatabaseSync(path.join(tmpDir, "kprc-cms.sqlite"));
    const attRow = db
      .prepare("SELECT filename FROM submission_attachments WHERE submission_id = ?")
      .get(goodResume.json.id);
    db.close();
    assert.ok(attRow?.filename);

    const attDiskPath = path.join(tmpDir, "private-uploads", attRow.filename);
    assert.equal(existsSync(attDiskPath), true);

    // Authorized download logs SUBMISSION_FILE_DOWNLOAD
    const dlRes = await fetch(`${baseUrl}/api/admin/submissions/file/${attRow.filename}`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(dlRes.status, 200);
    const dlAudit = await api("/api/admin/audit?action=SUBMISSION_FILE_DOWNLOAD&limit=5", {
      cookie: adminCookie,
    });
    assert.ok(dlAudit.json.data.some((l) => l.summary.includes(attRow.filename)));

    // Unauthorized role (no resume access) gets 403
    const minLogin = await login("minuser1", "MinimalPassword!1", "10.0.0.23");
    const dlDenied = await fetch(`${baseUrl}/api/admin/submissions/file/${attRow.filename}`, {
      headers: { Cookie: minLogin.cookie },
    });
    assert.equal(dlDenied.status, 403);

    // Delete submission cleans up private file on disk
    const delSub = await api(`/api/admin/submissions/${goodResume.json.id}`, {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(delSub.status, 200);
    assert.equal(existsSync(attDiskPath), false);
  });

  it("validates item payloads, blocks direct purge of live items, enforces 409 locking, and paginates (F-07/09/10/11)", async () => {
    // Reject javascript: image URL
    const badImg = await api("/api/admin/items/events", {
      method: "POST",
      cookie: adminCookie,
      body: { title: "XSS test", image: "javascript:alert(1)" },
    });
    assert.equal(badImg.status, 400);

    // Reject invalid status
    const badStatus = await api("/api/admin/items/events", {
      method: "POST",
      cookie: adminCookie,
      body: { title: "Status test", status: "BOGUS" },
    });
    assert.equal(badStatus.status, 400);

    // Reject invalid priority
    const badPrio = await api("/api/admin/items/events", {
      method: "POST",
      cookie: adminCookie,
      body: { title: "Prio test", priority: "not-a-number" },
    });
    assert.equal(badPrio.status, 400);

    // Create 3 events
    const ev1 = await api("/api/admin/items/events", {
      method: "POST",
      cookie: adminCookie,
      body: { title: "رویداد اول", status: "ACTIVE" },
    });
    const ev2 = await api("/api/admin/items/events", {
      method: "POST",
      cookie: adminCookie,
      body: { title: "رویداد دوم", status: "ACTIVE" },
    });
    const ev3 = await api("/api/admin/items/events", {
      method: "POST",
      cookie: adminCookie,
      body: { title: "رویداد سوم", status: "DEACTIVE" },
    });
    assert.equal(ev1.status, 201);
    assert.equal(ev2.status, 201);
    assert.equal(ev3.status, 201);

    // PATCH with createdAt: null must NOT store "null"
    const origCreatedAt = ev1.json.data.createdAt;
    const patchNull = await api(`/api/admin/items/events/${ev1.json.data.id}`, {
      method: "PATCH",
      cookie: adminCookie,
      body: { title: "رویداد اول ویرایش‌شده", createdAt: null, expectedUpdatedAt: ev1.json.data.updatedAt },
    });
    assert.equal(patchNull.status, 200);
    assert.equal(patchNull.json.data.createdAt, origCreatedAt);

    // Stale expectedUpdatedAt -> 409 Conflict
    const stalePatch = await api(`/api/admin/items/events/${ev1.json.data.id}`, {
      method: "PATCH",
      cookie: adminCookie,
      body: { title: "تعارض همزمانی", expectedUpdatedAt: "2000-01-01T00:00:00.000Z" },
    });
    assert.equal(stalePatch.status, 409);

    // Purge live item directly -> 404 (cannot bypass trash — F-09)
    const directPurge = await api(`/api/admin/trash/events/${ev2.json.data.id}`, {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(directPurge.status, 404);

    // Pagination & server-side status filter
    const page1 = await api("/api/admin/items/events?limit=2&offset=0", { cookie: adminCookie });
    assert.equal(page1.status, 200);
    assert.equal(page1.json.data.length, 2);
    assert.equal(page1.json.total, 3);
    assert.equal(page1.json.hasMore, true);

    const onlyDeactive = await api("/api/admin/items/events?status=DEACTIVE", { cookie: adminCookie });
    assert.equal(onlyDeactive.status, 200);
    assert.equal(onlyDeactive.json.total, 1);
    assert.equal(onlyDeactive.json.data[0].id, ev3.json.data.id);

    // Soft-delete then purge succeeds
    const softDel = await api(`/api/admin/items/events/${ev2.json.data.id}`, {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(softDel.status, 200);
    const realPurge = await api(`/api/admin/trash/events/${ev2.json.data.id}`, {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(realPurge.status, 200);
  });

  it("enforces public settings allowlist, validation, and 409 optimistic locking (F-07/10/17)", async () => {
    const proto = await api("/api/cms/settings/toString");
    assert.equal(proto.status, 404);
    const unknown = await api("/api/cms/settings/nonexistent_key");
    assert.equal(unknown.status, 404);

    const headersRes = await api("/api/cms/settings/page_headers");
    assert.equal(headersRes.status, 200);
    assert.ok(headersRes.json.value?.introduce);

    const badNav1 = await api("/api/admin/settings/nav", {
      method: "PUT",
      cookie: adminCookie,
      body: { value: { not: "an-array" } },
    });
    assert.equal(badNav1.status, 400);

    const badNav2 = await api("/api/admin/settings/nav", {
      method: "PUT",
      cookie: adminCookie,
      body: { value: [{ title: "XSS", href: "javascript:alert(1)" }] },
    });
    assert.equal(badNav2.status, 400);

    const goodNav = await api("/api/admin/settings/nav", {
      method: "PUT",
      cookie: adminCookie,
      body: { value: [{ title: "خانه", href: "/" }] },
    });
    assert.equal(goodNav.status, 200);
    assert.ok(goodNav.json.updatedAt);

    const conflictNav = await api("/api/admin/settings/nav", {
      method: "PUT",
      cookie: adminCookie,
      body: { value: [{ title: "خانه", href: "/" }], expectedUpdatedAt: "2000-01-01T00:00:00.000Z" },
    });
    assert.equal(conflictNav.status, 409);
  });

  it("revokes other sessions on password change and logs AUTH_PASSWORD_CHANGE (F-12/13)", async () => {
    const s1 = await login("minuser1", "MinimalPassword!1", "10.0.0.31");
    const s2 = await login("minuser1", "MinimalPassword!1", "10.0.0.32");
    assert.equal(s1.status, 200);
    assert.equal(s2.status, 200);

    const chg = await api("/api/auth/password", {
      method: "POST",
      cookie: s1.cookie,
      body: { currentPassword: "MinimalPassword!1", newPassword: "NewMinimalPassword!2" },
    });
    assert.equal(chg.status, 200);

    // Current session stays valid, other session is revoked
    const me1 = await api("/api/auth/me", { cookie: s1.cookie });
    assert.equal(me1.status, 200);
    const me2 = await api("/api/auth/me", { cookie: s2.cookie });
    assert.equal(me2.status, 401);

    const audit = await api("/api/admin/audit?action=AUTH_PASSWORD_CHANGE&limit=5", {
      cookie: adminCookie,
    });
    assert.ok(audit.json.data.some((l) => l.summary.includes("minuser1")));
  });
});
