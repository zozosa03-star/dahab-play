import { AwsClient } from "aws4fetch";

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization"
  }
});

const cleanText = (value, max = 1000) =>
  String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);


const SESSION_COOKIE = "dahab_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 90;
// Cloudflare Workers currently rejects PBKDF2 iteration counts above 100,000.
// Keep hashing and verification on the same supported work factor.
const PASSWORD_ITERATIONS = 100000;

function bytesToHex(bytes) {
  return [...new Uint8Array(bytes)].map(value => value.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(value) {
  return new Uint8Array((value.match(/.{2}/g) || []).map(part => parseInt(part, 16)));
}
async function sha256(value) {
  return bytesToHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}
async function passwordHash(password, saltHex) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: hexToBytes(saltHex), iterations: PASSWORD_ITERATIONS }, material, 256);
  return bytesToHex(bits);
}
function cookieValue(request, name) {
  const cookies = request.headers.get("cookie") || "";
  const entry = cookies.split(";").map(part => part.trim()).find(part => part.startsWith(name + "="));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : "";
}
function sessionCookie(token, maxAge = SESSION_TTL_SECONDS) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}
function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}
async function currentUser(request, env) {
  if (!env.DB) return null;
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token || token.length > 200) return null;
  try {
    const tokenHash = await sha256(token);
    return await env.DB.prepare(
      "SELECT u.uid,u.display_name,u.role,u.status FROM auth_sessions s JOIN users u ON u.uid=s.uid WHERE s.token_hash=? AND s.expires_at>CURRENT_TIMESTAMP AND u.status='active' LIMIT 1"
    ).bind(tokenHash).first();
  } catch { return null; }
}
async function createSession(uid, env) {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = bytesToHex(tokenBytes);
  const tokenHash = await sha256(token);
  await env.DB.prepare("INSERT INTO auth_sessions (id,uid,token_hash,expires_at) VALUES (?,?,?,datetime('now', '+90 days'))")
    .bind(crypto.randomUUID(), uid, tokenHash).run();
  return token;
}
async function authRoute(request, env, url) {
  if (!env.DB) return json({ error: "database_unavailable", message: "قاعدة البيانات غير جاهزة." }, 503);
  if (request.method !== "GET" && !sameOrigin(request)) return json({ error: "bad_origin" }, 403);
  if (url.pathname === "/api/auth/session" && request.method === "GET") {
    const user = await currentUser(request, env);
    if (!user) return json({ user: null });
    // Sliding 90-day session: renew only after validating the existing session.
    const token = cookieValue(request, SESSION_COOKIE);
    try {
      await env.DB.prepare("UPDATE auth_sessions SET expires_at=datetime('now', '+90 days') WHERE token_hash=?")
        .bind(await sha256(token)).run();
    } catch {
      return json({ user: null });
    }
    return new Response(JSON.stringify({ user: { uid: user.uid, display_name: user.display_name, role: user.role } }), {
      headers: { "content-type": "application/json; charset=utf-8", "set-cookie": sessionCookie(token) }
    });
  }
  if (url.pathname === "/api/auth/logout" && request.method === "POST") {
    const token = cookieValue(request, SESSION_COOKIE);
    if (token) {
      try { await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash=?").bind(await sha256(token)).run(); } catch {}
    }
    return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json; charset=utf-8", "set-cookie": sessionCookie("", 0) } });
  }
  if (url.pathname === "/api/auth/reset-owner-password") {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    if (!sameOrigin(request)) return json({ error: "bad_origin" }, 403);
    const expected = String(env.OWNER_BOOTSTRAP_SECRET || "");
    const supplied = String(request.headers.get("x-owner-bootstrap-secret") || "");
    if (expected.length < 32 || supplied.length !== expected.length) {
      return json({ error: "recovery_unavailable", message: "استعادة حساب المالك غير متاحة." }, 403);
    }
    let mismatch = 0;
    for (let i = 0; i < expected.length; i++) mismatch |= expected.charCodeAt(i) ^ supplied.charCodeAt(i);
    if (mismatch !== 0) return json({ error: "recovery_unavailable", message: "استعادة حساب المالك غير متاحة." }, 403);

    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
    const email = cleanText(body?.email, 254).toLowerCase();
    const password = String(body?.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128) {
      return json({ error: "invalid_credentials", message: "أدخل بريد المالك الصحيح وكلمة مرور من 12 إلى 128 خانة." }, 400);
    }
    try {
      const owner = await env.DB.prepare(
        "SELECT u.uid FROM users u JOIN auth_accounts a ON a.uid=u.uid WHERE u.role='owner' AND u.status='active' AND a.email=? LIMIT 1"
      ).bind(email).first();
      if (!owner) return json({ error: "owner_not_found", message: "لم نعثر على حساب مالك نشط بهذا البريد." }, 404);
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const hash = await passwordHash(password, salt);
      await env.DB.prepare("UPDATE auth_accounts SET password_hash=?,salt=? WHERE uid=?").bind(hash, salt, owner.uid).run();
      await env.DB.prepare("DELETE FROM auth_sessions WHERE uid=?").bind(owner.uid).run();
      const token = await createSession(owner.uid, env);
      const user = await env.DB.prepare("SELECT uid,display_name,role FROM users WHERE uid=?").bind(owner.uid).first();
      return new Response(JSON.stringify({ ok: true, user }), {
        headers: { "content-type": "application/json; charset=utf-8", "set-cookie": sessionCookie(token) }
      });
    } catch {
      return json({ error: "owner_recovery_failed", message: "تعذرت استعادة حساب المالك. تحقق من تطبيق تحديث المصادقة على قاعدة البيانات." }, 500);
    }
  }
  if (url.pathname === "/api/auth/bootstrap-owner") {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    if (!sameOrigin(request)) return json({ error: "bad_origin" }, 403);
    const expected = String(env.OWNER_BOOTSTRAP_SECRET || "");
    const supplied = String(request.headers.get("x-owner-bootstrap-secret") || "");
    if (expected.length < 32 || supplied.length !== expected.length) {
      return json({ error: "bootstrap_unavailable", message: "إعداد التأسيس غير متاح." }, 403);
    }
    let mismatch = 0;
    for (let i = 0; i < expected.length; i++) mismatch |= expected.charCodeAt(i) ^ supplied.charCodeAt(i);
    if (mismatch !== 0) return json({ error: "bootstrap_unavailable", message: "إعداد التأسيس غير متاح." }, 403);

    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
    const email = cleanText(body?.email, 254).toLowerCase();
    const displayName = cleanText(body?.display_name, 80);
    const password = String(body?.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || displayName.length < 2 || password.length < 12 || password.length > 128) {
      return json({ error: "invalid_credentials", message: "أدخل اسماً وبريداً صحيحاً وكلمة مرور من 12 إلى 128 خانة." }, 400);
    }
    let bootstrapStage = "check_owner";
    try {
      const existing = await env.DB.prepare("SELECT uid FROM users WHERE role='owner' LIMIT 1").first();
      if (existing) return json({ error: "owner_already_exists", message: "تم إعداد حساب المالك مسبقاً." }, 409);
      const uid = crypto.randomUUID();
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      bootstrapStage = "hash_password";
      const hash = await passwordHash(password, salt);
      bootstrapStage = "insert_user";
      await env.DB.prepare("INSERT INTO users (uid,display_name,role,status) VALUES (?,?, 'owner','active')").bind(uid, displayName).run();
      try {
        bootstrapStage = "insert_auth_account";
        await env.DB.prepare("INSERT INTO auth_accounts (uid,email,password_hash,salt) VALUES (?,?,?,?)").bind(uid, email, hash, salt).run();
        bootstrapStage = "create_session";
        const token = await createSession(uid, env);
        bootstrapStage = "read_created_user";
        const user = await env.DB.prepare("SELECT uid,display_name,role FROM users WHERE uid=?").bind(uid).first();
        return new Response(JSON.stringify({ ok: true, user }), {
          status: 201,
          headers: { "content-type": "application/json; charset=utf-8", "set-cookie": sessionCookie(token) }
        });
      } catch (error) {
        await env.DB.prepare("DELETE FROM users WHERE uid=?").bind(uid).run();
        throw error;
      }
    } catch (error) {
      const detail = String(error?.message || error || "unknown").slice(0, 300);
      console.error("Owner bootstrap failed at", bootstrapStage, detail);
      if (detail.includes("UNIQUE")) return json({ error: "owner_already_exists", message: "تم إعداد حساب المالك مسبقاً أو البريد مستخدم." }, 409);
      return json({ error: "owner_bootstrap_failed", stage: bootstrapStage, message: "تعذر إنشاء حساب المالك. رمز التشخيص: " + bootstrapStage }, 500);
    }
  }
  if (url.pathname !== "/api/auth/register" && url.pathname !== "/api/auth/login") return null;
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
  const email = cleanText(body?.email, 254).toLowerCase();
  const password = String(body?.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
    return json({ error: "invalid_credentials", message: "أدخل بريداً صحيحاً وكلمة مرور من 8 إلى 128 خانة." }, 400);
  }
  try {
    let uid;
    if (url.pathname === "/api/auth/register") {
      const displayName = cleanText(body?.display_name, 80);
      if (displayName.length < 2) return json({ error: "invalid_name", message: "اكتب اسمك (خانتين على الأقل)." }, 400);
      uid = crypto.randomUUID();
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const hash = await passwordHash(password, salt);
      const requestedRole = body?.account_type === "developer" ? "developer" : "user";
      await env.DB.prepare("INSERT INTO users (uid,display_name,role,status) VALUES (?,?,?,'active')").bind(uid, displayName, requestedRole).run();
      try {
        await env.DB.prepare("INSERT INTO auth_accounts (uid,email,password_hash,salt) VALUES (?,?,?,?)").bind(uid, email, hash, salt).run();
      } catch (error) {
        await env.DB.prepare("DELETE FROM users WHERE uid=?").bind(uid).run();
        throw error;
      }
    } else {
      const account = await env.DB.prepare("SELECT a.uid,a.password_hash,a.salt,u.status FROM auth_accounts a JOIN users u ON u.uid=a.uid WHERE a.email=? LIMIT 1").bind(email).first();
      if (!account || account.status !== "active") return json({ error: "invalid_login", message: "البريد أو كلمة المرور غير صحيحة." }, 401);
      const candidate = await passwordHash(password, account.salt);
      if (candidate !== account.password_hash) return json({ error: "invalid_login", message: "البريد أو كلمة المرور غير صحيحة." }, 401);
      uid = account.uid;
    }
    const token = await createSession(uid, env);
    const user = await env.DB.prepare("SELECT uid,display_name,role FROM users WHERE uid=?").bind(uid).first();
    return new Response(JSON.stringify({ ok: true, user }), { status: url.pathname.endsWith("register") ? 201 : 200, headers: { "content-type": "application/json; charset=utf-8", "set-cookie": sessionCookie(token) } });
  } catch (error) {
    if (String(error?.message || "").includes("UNIQUE")) return json({ error: "email_exists", message: "هذا البريد مسجّل من قبل." }, 409);
    return json({ error: "auth_failed", message: "تعذر إتمام العملية. تأكد من تطبيق تحديث قاعدة البيانات." }, 500);
  }
}

async function requireOwner(request, env) {
  const sessionUser = await currentUser(request, env);
  if (sessionUser?.role === "owner") return sessionUser.uid;
  const header = request.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return null;
  const uid = await env.AUTH_ADAPTER?.verifyIdToken?.(header.slice(7));
  if (!uid || !env.OWNER_UID || uid !== env.OWNER_UID) return null;
  return uid;