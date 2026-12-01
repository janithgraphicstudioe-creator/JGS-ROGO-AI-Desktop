/**
 * Cloudflare Pages worker (advanced mode) – serves index.html and two small API routes.
 * Values come from Pages environment variables, so they are never written into index.html:
 *   ACTIVATION_KEY_1, ACTIVATION_KEY_2, ACTIVATION_KEY_3  (add as "Secret")
 *   DOWNLOAD_URL                                           (https URL of the installer / release page)
 * Nothing the visitor types is stored by this worker.
 */
const J = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

const pick = (arr) => arr[crypto.getRandomValues(new Uint32Array(1))[0] % arr.length];

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/config") {
      if (request.method !== "GET") return J({ error: "Method not allowed." }, 405);
      const u = String(env.DOWNLOAD_URL || "").trim();
      return J({ downloadUrl: /^https:\/\//i.test(u) ? u : "" });
    }

    if (pathname === "/api/activate") {
      if (request.method !== "POST") return J({ error: "Method not allowed." }, 405);
      let body;
      try { body = await request.json(); } catch { return J({ error: "Invalid request." }, 400); }
      const name = String((body && body.name) || "").trim();
      const project = String((body && body.project) || "").trim();
      if (name.length < 2 || name.length > 80 || project.length < 2 || project.length > 80)
        return J({ error: "Please enter a valid name and project name." }, 400);
      const keys = [env.ACTIVATION_KEY_1, env.ACTIVATION_KEY_2, env.ACTIVATION_KEY_3]
        .map((k) => String(k || "").trim())
        .filter(Boolean);
      if (!keys.length) return J({ error: "Activation keys are not configured yet." }, 503);
      return J({ key: pick(keys) });
    }

    return env.ASSETS.fetch(request);
  },
};
