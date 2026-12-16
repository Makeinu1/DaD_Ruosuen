// Every request, including images, scripts and audio, must pass authentication.
const enc = new TextEncoder();
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "SAMEORIGIN",
};
function error(status, message, extra = {}) {
  return new Response(message, {status, headers: {...headers, ...extra}});
}
async function same(a, b) {
  const x = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(a)));
  const y = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(b)));
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
export default {
  async fetch(request, env) {
    const secret = env.DM_ACCESS_PASSWORD;
    // No secret or an unsuitable secret: fail closed, even for static files.
    if (typeof secret !== "string" || !/^[A-Za-z0-9_-]{24,128}$/.test(secret)) {
      return error(503, "DM console is not configured.");
    }
    let auth = "";
    const value = request.headers.get("Authorization") || "";
    if (value.startsWith("Basic ")) {
      try { auth = atob(value.slice(6)); } catch {}
    }
    if (!(await same(auth, "dm:" + secret))) {
      return error(401, "Authentication required.", {"WWW-Authenticate": 'Basic realm="Ruosuen DM", charset="UTF-8"'});
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      return error(405, "Method not allowed.", {"Allow": "GET, HEAD"});
    }
    const url = new URL(request.url);
    if (url.pathname === "/favicon.ico") return new Response(null, {status: 204, headers});
    if (url.pathname === "/") url.pathname = "/index.html";
    const isAudio = /^\/media\/(voice|bgm)\//.test(url.pathname);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete("Authorization");
    // Cloudflare Static Assets may ignore Range. Handle single audio ranges here.
    const range = requestHeaders.get("Range");
    if (isAudio) {
      requestHeaders.delete("Range");
      requestHeaders.delete("If-Range");
      requestHeaders.delete("If-None-Match");
      requestHeaders.delete("If-Modified-Since");
    }
    const response = await env.ASSETS.fetch(new Request(url, {method: request.method, headers: requestHeaders}));
    const h = new Headers(response.headers);
    for (const [key, val] of Object.entries(headers)) h.set(key, val);
    if (response.ok && (url.pathname === "/api/assets" || url.pathname === "/api/version")) {
      h.set("Content-Type", "application/json; charset=utf-8");
    }
    if (response.ok && isAudio) {
      h.set("Content-Type", "audio/mpeg");
      h.set("Accept-Ranges", "bytes");
      if (range && request.method === "GET") {
        const bytes = await response.arrayBuffer();
        const size = bytes.byteLength;
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        let start = 0, end = size - 1;
        if (match && (match[1] || match[2])) {
          if (!match[1]) start = Math.max(0, size - Number(match[2]));
          else {
            start = Number(match[1]);
            if (match[2]) end = Math.min(end, Number(match[2]));
          }
        }
        if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) ||
            !Number.isSafeInteger(end) || start < 0 || start > end || end >= size) {
          return error(416, "Range not satisfiable.", {"Content-Range": "bytes */" + size});
        }
        h.delete("Content-Encoding");
        h.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
        h.set("Content-Length", String(end - start + 1));
        return new Response(bytes.slice(start, end + 1), {status: 206, headers: h});
      }
    }
    return new Response(request.method === "HEAD" ? null : response.body, {status: response.status, headers: h});
  }
};
