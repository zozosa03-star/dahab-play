const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization"
  }
});

async function requireOwner(request, env) {
  const header = request.headers.get("authorization") || "";

  if (!header.startsWith("Bearer ")) return null;

  const uid = await env.AUTH_ADAPTER?.verifyIdToken?.(
    header.slice(7)
  );

  if (!uid || !env.OWNER_UID || uid !== env.OWNER_UID) {
    return null;
  }

  return uid;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204 });
    }

    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({
        ok: true,
        service: "Dahab Play API",
        version: "0.2.0"
      });
    }

    if (url.pathname === "/api/apps" && request.method === "GET") {
      try {
        const { results } = await env.DB.prepare(
          "SELECT id,name,description,category,icon_url,version,downloads FROM apps WHERE status='approved' ORDER BY created_at DESC LIMIT 100"
        ).all();

        return json({ apps: results || [] });
      } catch (error) {
        return json({
          error: "database_error",
          message: "قاعدة البيانات غير جاهزة أو الجداول غير موجودة."
        }, 500);
      }
    }

    if (url.pathname.startsWith("/api/owner/")) {
      const uid = await requireOwner(request, env);

      if (!uid) {
        return json({ error: "unauthorized" }, 401);
      }

      return json({
        error: "Owner endpoint not implemented yet"
      }, 501);
    }

    if (!env.ASSETS) {
      return json({ error: "assets_binding_missing" }, 500);
    }

    return env.ASSETS.fetch(request);
  }
};
