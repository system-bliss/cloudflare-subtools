import { describe, expect, it } from "vitest";
import { parseIpList } from "./ip";
import { renderClashSubscription, renderV2rayNSubscription } from "./subscriptions";
import type { IpGroup, NodeTemplate } from "./types";

const templates: NodeTemplate[] = [
  {
    id: "vless-template",
    remark: "VLESS Edge",
    protocol: "vless",
    host: "origin.example.com",
    sni: "origin.example.com",
    port: 443,
    uuid: "00000000-0000-4000-8000-000000000000",
    password: "",
    path: "/vless",
    tls: true,
    network: "ws",
    ech: "cloudflare-ech.com"
  },
  {
    id: "vmess-template",
    remark: "VMess Edge",
    protocol: "vmess",
    host: "vmess.example.com",
    sni: "vmess.example.com",
    port: 8443,
    uuid: "11111111-1111-4111-8111-111111111111",
    password: "",
    path: "/vmess",
    tls: true,
    network: "ws",
    ech: ""
  },
  {
    id: "trojan-template",
    remark: "Trojan Edge",
    protocol: "trojan",
    host: "trojan.example.com",
    sni: "trojan.example.com",
    port: 443,
    uuid: "",
    password: "trojan-secret",
    path: "",
    tls: true,
    network: "tcp",
    ech: ""
  }
];

const group: IpGroup = {
  id: "group-1",
  name: "CF Preferred",
  ipText: "1.1.1.1\n[2606:4700:4700::1001]:2053",
  ips: parseIpList("1.1.1.1\n[2606:4700:4700::1001]:2053"),
  templateIds: ["vless-template", "vmess-template", "trojan-template"],
  subscriptionToken: "token-1",
  updatedAt: "2026-05-06T00:00:00.000Z"
};

function groupProxies(yaml: string, groupName: string): string[] {
  const lines = yaml.split("\n");
  const start = lines.findIndex((line) => line === `  - name: ${groupName}`);
  if (start === -1) {
    throw new Error(`Missing proxy group ${groupName}`);
  }

  const values: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("  - name: ")) {
      break;
    }
    const match = line.match(/^      - (.+)$/);
    if (match) {
      values.push(match[1].replace(/^"|"$/g, ""));
    }
  }
  return values;
}

describe("subscription renderers", () => {
  it("renders Clash YAML for each selected template and IP endpoint", () => {
    const yaml = renderClashSubscription(group, templates);

    expect(yaml).toContain("dns:");
    expect(yaml).toContain("  enable: true");
    expect(yaml).toContain("  default-nameserver:");
    expect(yaml).toContain("    - 223.5.5.5");
    expect(yaml).toContain("  fallback-filter:");
    expect(yaml).toContain("    geoip-code: CN");
    expect(yaml).toContain("  nameserver-policy:");
    expect(yaml).toContain('    "origin.example.com":');
    expect(yaml).toContain('    "cloudflare-ech.com":');
    expect(yaml).toContain("port: 7890");
    expect(yaml).toContain("socks-port: 7891");
    expect(yaml).toContain("allow-lan: true");
    expect(yaml).toContain("external-controller: 127.0.0.1:9090");
    expect(yaml).not.toContain("mixed-port:");
    expect(yaml).toContain("proxies:");
    expect(yaml).toContain(
      '- {name: "VLESS Edge / 1.1.1.1", server: 1.1.1.1, port: 443, type: vless'
    );
    expect(yaml).toContain(
      'server: 2606:4700:4700::1001, port: 2053, type: vless'
    );
    expect(yaml).toContain("type: vmess");
    expect(yaml).toContain("alterId: 0");
    expect(yaml).toContain("type: trojan");
    expect(yaml).toContain("skip-cert-verify: false");
    expect(yaml).toContain("client-fingerprint: chrome");
    expect(yaml).toContain("ws-opts: {path: /vless, headers: {Host: origin.example.com}}");
    expect(yaml).toContain("ech-opts: {enable: true, query-server-name: cloudflare-ech.com}");
    expect(yaml).not.toContain('config: "cloudflare-ech.com"');
    expect(yaml).toContain("proxy-groups:");
    expect(yaml).toContain("  - name: 🚀 节点选择");
    expect(yaml).toContain("      - ♻️ 自动选择");
    expect(yaml).toContain("      - 🔯 故障转移");
    expect(yaml).toContain("      - 🔮 负载均衡");
    expect(yaml).toContain("      - DIRECT");
    expect(yaml).toContain("  - name: ♻️ 自动选择");
    expect(yaml).toContain("type: url-test");
    expect(yaml).toContain("url: http://www.gstatic.com/generate_204");
    expect(yaml).toContain("interval: 300");
    expect(yaml).toContain("  - name: 🔯 故障转移");
    expect(yaml).toContain("type: fallback");
    expect(yaml).toContain("  - name: 🔮 负载均衡");
    expect(yaml).toContain("strategy: consistent-hashing");
    expect(yaml).toContain("  - name: 🎯 全球直连");
    expect(yaml).toContain("  - name: 🛑 全球拦截");
    expect(yaml).toContain("  - name: 🐟 漏网之鱼");
    expect(yaml).toContain("  - name: ☁️ CloudFlareCDN");
    expect(yaml).toContain("      - VLESS Edge / 1.1.1.1");
    expect(yaml).toContain("rules:");
    expect(yaml).toContain("- DOMAIN-SUFFIX,local,🎯 全球直连");
    expect(yaml).toContain("- DOMAIN-KEYWORD,adwords,🛑 全球拦截");
    expect(yaml).toContain("- DOMAIN-SUFFIX,openai.com,🚀 节点选择");
    expect(yaml).toContain("- DOMAIN-SUFFIX,aliyun.com,🎯 全球直连");
    expect(yaml).toContain("- IP-CIDR,104.16.0.0/13,☁️ CloudFlareCDN,no-resolve");
    expect(yaml).toContain("- IP-CIDR6,2606:4700::/32,☁️ CloudFlareCDN,no-resolve");
    expect(yaml).toContain("- GEOIP,CN,🎯 全球直连");
    expect(yaml).toContain("- MATCH,🐟 漏网之鱼");
  });

  it("groups Clash automatic selection by node template", () => {
    const yaml = renderClashSubscription(group, templates);

    expect(groupProxies(yaml, "🚀 节点选择")).toEqual([
      "♻️ 自动选择 VLESS Edge",
      "♻️ 自动选择 VMess Edge",
      "♻️ 自动选择 Trojan Edge"
    ]);
    expect(groupProxies(yaml, "♻️ 自动选择 VLESS Edge")).toEqual([
      "VLESS Edge / 1.1.1.1",
      "VLESS Edge / [2606:4700:4700::1001]:2053"
    ]);
    expect(groupProxies(yaml, "♻️ 自动选择 VMess Edge")).toEqual([
      "VMess Edge / 1.1.1.1",
      "VMess Edge / [2606:4700:4700::1001]:2053"
    ]);
    expect(groupProxies(yaml, "♻️ 自动选择 Trojan Edge")).toEqual([
      "Trojan Edge / 1.1.1.1",
      "Trojan Edge / [2606:4700:4700::1001]:2053"
    ]);
  });

  it("renders a base64 v2rayN subscription containing vless, vmess, and trojan links", () => {
    const encoded = renderV2rayNSubscription(group, templates);
    const decoded = atob(encoded);

    expect(decoded).toContain("vless://00000000-0000-4000-8000-000000000000@1.1.1.1:443");
    expect(decoded).toContain("vmess://");
    expect(decoded).toContain("trojan://trojan-secret@1.1.1.1:443");
    expect(decoded).toContain("2606:4700:4700::1001");
  });
});
