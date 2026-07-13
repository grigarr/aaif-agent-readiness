# DNS changes for agent discovery on aaif.io

Two independent changes, both applied to the existing Cloudflare zone
(`imani.ns.cloudflare.com` / `lewis.ns.cloudflare.com`). **Neither depends on
the website cutover** — they can be applied today.

> Note: the DNS-AID + DNSSEC check can never pass on
> `aaif-website.aaif.workers.dev`. `*.workers.dev` names match a Cloudflare
> wildcard HTTPS record (which is why scanners report "records found") and
> you have no control over DNSSEC there. This check is only meaningful when
> scanning `https://aaif.io`.

## 1. Publish DNS-AID records

Records are in [`dns-aid-records.zone`](./dns-aid-records.zone).

### Dashboard

Cloudflare dashboard → aaif.io → DNS → Records → Import and Export →
Import `dns-aid-records.zone`. (Or add manually: type `HTTPS` / `SVCB`,
name `_index._agents` / `_mcp._agents`, priority `1`, target `aaif.io.`,
value as in the zone file.)

### API

```sh
export CF_API_TOKEN=...   # token with Zone:DNS:Edit on aaif.io
export ZONE_ID=$(curl -s "https://api.cloudflare.com/client/v4/zones?name=aaif.io" \
  -H "Authorization: Bearer $CF_API_TOKEN" | jq -r '.result[0].id')

# _index._agents (HTTPS record)
curl -s -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records" \
  -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
  -d '{
    "type": "HTTPS", "name": "_index._agents", "ttl": 3600,
    "data": {
      "priority": 1, "target": "aaif.io.",
      "value": "alpn=\"h2\" key65280=\"/.well-known/agent-skills/index.json\""
    }
  }'

# _mcp._agents (SVCB record)
curl -s -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records" \
  -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
  -d '{
    "type": "SVCB", "name": "_mcp._agents", "ttl": 3600,
    "data": {
      "priority": 1, "target": "aaif.io.",
      "value": "alpn=\"h2\" port=443 mandatory=alpn key65280=\"/mcp\""
    }
  }'
```

## 2. Enable DNSSEC

DNSSEC is currently **off** for aaif.io (no DS record, `AD` flag false).

1. Cloudflare dashboard → aaif.io → DNS → Settings → **Enable DNSSEC**
   (or API: `PATCH /zones/$ZONE_ID/dnssec` with `{"status":"active"}`).
2. Cloudflare shows a **DS record** (digest type 2 / SHA-256). Add it at the
   `.io` registrar for aaif.io. If the registrar is Cloudflare Registrar,
   this happens automatically; otherwise paste the DS into the registrar's
   DNSSEC panel.
3. Wait for propagation (registry publishes DS, up to ~24h, usually minutes).

```sh
# Enable via API and print the DS record to give to the registrar:
curl -s -X PATCH "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dnssec" \
  -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"active"}' | jq '.result.ds'
```

## Verify

```sh
# DS published at the .io registry:
dig +short aaif.io DS

# AD (authenticated data) flag set by a validating resolver:
dig +dnssec aaif.io SOA @1.1.1.1 | grep flags   # expect: flags: qr rd ra ad

# DNS-AID records resolve with validated DNSSEC (as the scanner checks, via DoH):
curl -s 'https://cloudflare-dns.com/dns-query?name=_index._agents.aaif.io&type=HTTPS&do=1' \
  -H 'accept: application/dns-json' | jq '{Status, AD, Answer}'
curl -s 'https://cloudflare-dns.com/dns-query?name=_mcp._agents.aaif.io&type=SVCB&do=1' \
  -H 'accept: application/dns-json' | jq '{Status, AD, Answer}'
```

Expect `Status: 0` and `"AD": true` on both.
