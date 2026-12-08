# uid-resolver

A Cloudflare Worker that dereferences the vProfile organization identifiers used by the relaton register. Documents in the relaton/data-sdo-metadata repository carry `@id` values such as `https://relaton.org/orgs/iso` and `https://relaton.org/units/ietf/quic`. This Worker serves those URLs by proxying the corresponding raw JSON-LD files from the `main` branch of `relaton/data-sdo-metadata` on GitHub.

## Route mapping

Each recognized request pathname maps to one file under `organizations/` in the data-sdo-metadata repository.

| Request URL | Upstream file |
| --- | --- |
| `relaton.org/orgs/<a>` | `organizations/<a>/main.jsonld` |
| `relaton.org/orgs/<a>/<b>` | `organizations/<a>/<b>/main.jsonld` |
| `relaton.org/units/<a>/<b>` | `organizations/<a>/<b>.jsonld` |
| `relaton.org/persons/<b>/<k>` | `organizations/<b>/<k>.jsonld` |
| `relaton.org/persons/<b>/<k>/…` | `organizations/<b>/<k>/….jsonld` |
| `relaton.org/manifest` | `organizations/MANIFEST.jsonld` |
| anything else | none; the Worker returns a 404 |

For example, `https://relaton.org/orgs/iso` serves `organizations/iso/main.jsonld`, and `https://relaton.org/units/ietf/quic` serves `organizations/ietf/quic.jsonld`.

## Behavior

Successful responses pass the upstream body through with `Content-Type: application/ld+json; charset=utf-8` and `Cache-Control: public, max-age=3600`. Responses are stored in the Cloudflare edge cache (`caches.default`) keyed on the request URL. An upstream 404 returns a 404 with a JSON error body, and an upstream network failure or non-404 upstream error returns a 502 with a JSON error body.

The Worker holds no secrets and uses no environment bindings beyond the zone routes declared in `wrangler.toml`.

## Deployment

The `relaton.org` zone lives in the organization's Cloudflare account. Deploy from a checkout of this repository with the Wrangler CLI, authenticated against that account:

```
npx wrangler deploy
```

To run the Worker locally without touching the zone:

```
npx wrangler dev
```
