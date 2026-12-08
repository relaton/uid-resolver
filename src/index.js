const UPSTREAM_BASE =
  "https://raw.githubusercontent.com/relaton/data-sdo-metadata/main/";

const JSON_LD_HEADERS = {
  "Content-Type": "application/ld+json; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Maps a request pathname to its file path inside data-sdo-metadata.
// Returns null for anything the routes do not cover.
function resolvePath(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  switch (segments[0]) {
    case "orgs":
      if (segments.length === 2) {
        return `organizations/${segments[1]}/main.jsonld`;
      }
      if (segments.length === 3) {
        return `organizations/${segments[1]}/${segments[2]}/main.jsonld`;
      }
      return null;
    case "units":
      if (segments.length === 3) {
        return `organizations/${segments[1]}/${segments[2]}.jsonld`;
      }
      return null;
    case "persons":
      if (segments.length === 3) {
        return `organizations/${segments[1]}/${segments[2]}.jsonld`;
      }
      if (segments.length === 4) {
        return `organizations/${segments[1]}/${segments[2]}/${segments[3]}.jsonld`;
      }
      if (segments.length >= 5) {
        return `organizations/${segments.slice(1).join("/")}.jsonld`;
      }
      return null;
    case "manifest":
      if (segments.length === 1) {
        return "organizations/MANIFEST.jsonld";
      }
      return null;
    default:
      return null;
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const filePath = resolvePath(url.pathname);
    if (filePath === null) {
      return jsonResponse(404, { error: "uid not found" });
    }

    const cache = caches.default;
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }

    let upstream;
    try {
      upstream = await fetch(UPSTREAM_BASE + filePath);
    } catch {
      return jsonResponse(502, { error: "upstream request failed" });
    }

    if (upstream.status === 404) {
      return jsonResponse(404, { error: "uid not found" });
    }
    if (!upstream.ok) {
      return jsonResponse(502, { error: "upstream request failed" });
    }

    const response = new Response(upstream.body, {
      status: 200,
      headers: JSON_LD_HEADERS,
    });
    ctx.waitUntil(cache.put(request, response.clone()));
    return response;
  },
};
