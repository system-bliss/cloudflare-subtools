import type { IpGroup, NodeTemplate, ParsedEndpoint } from "./types";

interface RenderedNode {
  name: string;
  endpoint: ParsedEndpoint;
  port: number;
  template: NodeTemplate;
}

interface AutoGroup {
  name: string;
  proxies: string[];
}

const GROUP_NODE_SELECT = "🚀 节点选择";
const GROUP_AUTO = "♻️ 自动选择";
const GROUP_FALLBACK = "🔯 故障转移";
const GROUP_LOAD_BALANCE = "🔮 负载均衡";
const GROUP_DIRECT = "🎯 全球直连";
const GROUP_REJECT = "🛑 全球拦截";
const GROUP_FINAL = "🐟 漏网之鱼";
const GROUP_CLOUDFLARE = "☁️ CloudFlareCDN";
const HEALTH_CHECK_URL = "http://www.gstatic.com/generate_204";

const DNS_POLICY_RESOLVERS = [
  "https://dns.alidns.com/dns-query",
  "https://doh.cm.edu.kg/CMLiussss"
];

const LOCAL_DIRECT_RULES = [
  "DOMAIN-SUFFIX,acl4.ssr,🎯 全球直连",
  "DOMAIN-SUFFIX,ip6-localhost,🎯 全球直连",
  "DOMAIN-SUFFIX,ip6-loopback,🎯 全球直连",
  "DOMAIN-SUFFIX,internal,🎯 全球直连",
  "DOMAIN-SUFFIX,lan,🎯 全球直连",
  "DOMAIN-SUFFIX,local,🎯 全球直连",
  "DOMAIN-SUFFIX,localhost,🎯 全球直连",
  "IP-CIDR,0.0.0.0/8,🎯 全球直连,no-resolve",
  "IP-CIDR,10.0.0.0/8,🎯 全球直连,no-resolve",
  "IP-CIDR,100.64.0.0/10,🎯 全球直连,no-resolve",
  "IP-CIDR,127.0.0.0/8,🎯 全球直连,no-resolve",
  "IP-CIDR,169.254.0.0/16,🎯 全球直连,no-resolve",
  "IP-CIDR,172.16.0.0/12,🎯 全球直连,no-resolve",
  "IP-CIDR,192.168.0.0/16,🎯 全球直连,no-resolve",
  "IP-CIDR,198.18.0.0/16,🎯 全球直连,no-resolve",
  "IP-CIDR,224.0.0.0/4,🎯 全球直连,no-resolve",
  "IP-CIDR6,::1/128,🎯 全球直连,no-resolve",
  "IP-CIDR6,fc00::/7,🎯 全球直连,no-resolve",
  "IP-CIDR6,fe80::/10,🎯 全球直连,no-resolve",
  "IP-CIDR6,fd00::/8,🎯 全球直连,no-resolve",
  "DOMAIN,instant.arubanetworks.com,🎯 全球直连",
  "DOMAIN,setmeup.arubanetworks.com,🎯 全球直连",
  "DOMAIN,router.asus.com,🎯 全球直连",
  "DOMAIN,www.asusrouter.com,🎯 全球直连",
  "DOMAIN-SUFFIX,hiwifi.com,🎯 全球直连",
  "DOMAIN-SUFFIX,leike.cc,🎯 全球直连",
  "DOMAIN-SUFFIX,miwifi.com,🎯 全球直连",
  "DOMAIN-SUFFIX,my.router,🎯 全球直连",
  "DOMAIN-SUFFIX,p.to,🎯 全球直连",
  "DOMAIN-SUFFIX,peiluyou.com,🎯 全球直连",
  "DOMAIN-SUFFIX,phicomm.me,🎯 全球直连",
  "DOMAIN-SUFFIX,router.ctc,🎯 全球直连",
  "DOMAIN-SUFFIX,routerlogin.com,🎯 全球直连",
  "DOMAIN-SUFFIX,tendawifi.com,🎯 全球直连",
  "DOMAIN-SUFFIX,zte.home,🎯 全球直连",
  "DOMAIN-SUFFIX,tplogin.cn,🎯 全球直连",
  "DOMAIN-SUFFIX,wifi.cmcc,🎯 全球直连",
  "DOMAIN-SUFFIX,doh.pub,🎯 全球直连",
  "DOMAIN-SUFFIX,dns.alidns.com,🎯 全球直连",
  "DOMAIN-SUFFIX,doh.360.cn,🎯 全球直连"
];

const REJECT_RULES = [
  "DOMAIN-KEYWORD,admarvel,🛑 全球拦截",
  "DOMAIN-KEYWORD,admaster,🛑 全球拦截",
  "DOMAIN-KEYWORD,adsage,🛑 全球拦截",
  "DOMAIN-KEYWORD,adsensor,🛑 全球拦截",
  "DOMAIN-KEYWORD,adsmogo,🛑 全球拦截",
  "DOMAIN-KEYWORD,adsrvmedia,🛑 全球拦截",
  "DOMAIN-KEYWORD,adsserving,🛑 全球拦截",
  "DOMAIN-KEYWORD,adsystem,🛑 全球拦截",
  "DOMAIN-KEYWORD,adwords,🛑 全球拦截",
  "DOMAIN-KEYWORD,applovin,🛑 全球拦截",
  "DOMAIN-KEYWORD,appsflyer,🛑 全球拦截",
  "DOMAIN-KEYWORD,domob,🛑 全球拦截",
  "DOMAIN-KEYWORD,duomeng,🛑 全球拦截",
  "DOMAIN-KEYWORD,dwtrack,🛑 全球拦截",
  "DOMAIN-KEYWORD,guanggao,🛑 全球拦截",
  "DOMAIN-KEYWORD,omniture,🛑 全球拦截",
  "DOMAIN-KEYWORD,openx,🛑 全球拦截",
  "DOMAIN-KEYWORD,partnerad,🛑 全球拦截",
  "DOMAIN-KEYWORD,pingfore,🛑 全球拦截",
  "DOMAIN-KEYWORD,socdm,🛑 全球拦截",
  "DOMAIN-KEYWORD,supersonicads,🛑 全球拦截",
  "DOMAIN-KEYWORD,wlmonitor,🛑 全球拦截",
  "DOMAIN-SUFFIX,51.la,🛑 全球拦截",
  "DOMAIN-SUFFIX,51yes.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,99click.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,ad-delivery.net,🛑 全球拦截",
  "DOMAIN-SUFFIX,adadvisor.net,🛑 全球拦截",
  "DOMAIN-SUFFIX,adchina.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,adform.net,🛑 全球拦截",
  "DOMAIN-SUFFIX,adjust.io,🛑 全球拦截",
  "DOMAIN-SUFFIX,adnxs.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,adroll.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,adsame.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,adservice.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,adsrvr.org,🛑 全球拦截",
  "DOMAIN-SUFFIX,adsymptotic.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,advertising.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,amazon-adsystem.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,appsflyer.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,baifendian.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,biddingx.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,branch.io,🛑 全球拦截",
  "DOMAIN-SUFFIX,buysellads.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,casalemedia.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,chartbeat.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,chartboost.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,clickadu.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,cnzz.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,criteo.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,criteo.net,🛑 全球拦截",
  "DOMAIN-SUFFIX,doubleclick.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,doubleclick.net,🛑 全球拦截",
  "DOMAIN-SUFFIX,flurry.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,google-analytics.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,googleadservices.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,googlesyndication.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,imasdk.googleapis.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,inmobi.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,irs01.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,jiguang.cn,🛑 全球拦截",
  "DOMAIN-SUFFIX,jpush.cn,🛑 全球拦截",
  "DOMAIN-SUFFIX,mathtag.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,miaozhen.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,mixpanel.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,moatads.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,mopub.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,pagead.google.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,pagechoice.net,🛑 全球拦截",
  "DOMAIN-SUFFIX,pubmatic.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,quantserve.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,scorecardresearch.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,segment.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,serving-sys.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,sharethis.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,smaato.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,smartadserver.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,statcounter.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,taboola.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,talkingdata.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,tapjoy.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,umeng.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,umtrack.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,vungle.com,🛑 全球拦截",
  "DOMAIN-SUFFIX,zedo.com,🛑 全球拦截"
];

const PROXY_RULES = [
  "DOMAIN-KEYWORD,openai,🚀 节点选择",
  "DOMAIN-SUFFIX,openai.com,🚀 节点选择",
  "DOMAIN-SUFFIX,chatgpt.com,🚀 节点选择",
  "DOMAIN-SUFFIX,oaistatic.com,🚀 节点选择",
  "DOMAIN-SUFFIX,oaiusercontent.com,🚀 节点选择",
  "DOMAIN-SUFFIX,anthropic.com,🚀 节点选择",
  "DOMAIN-SUFFIX,claude.ai,🚀 节点选择",
  "DOMAIN-KEYWORD,github,🚀 节点选择",
  "DOMAIN-SUFFIX,github.com,🚀 节点选择",
  "DOMAIN-SUFFIX,github.io,🚀 节点选择",
  "DOMAIN-SUFFIX,githubassets.com,🚀 节点选择",
  "DOMAIN-SUFFIX,githubusercontent.com,🚀 节点选择",
  "DOMAIN-KEYWORD,google,🚀 节点选择",
  "DOMAIN-SUFFIX,google.com,🚀 节点选择",
  "DOMAIN-SUFFIX,googleapis.com,🚀 节点选择",
  "DOMAIN-SUFFIX,gstatic.com,🚀 节点选择",
  "DOMAIN-SUFFIX,gvt1.com,🚀 节点选择",
  "DOMAIN-KEYWORD,youtube,🚀 节点选择",
  "DOMAIN-SUFFIX,youtu.be,🚀 节点选择",
  "DOMAIN-SUFFIX,youtube.com,🚀 节点选择",
  "DOMAIN-SUFFIX,googlevideo.com,🚀 节点选择",
  "DOMAIN-SUFFIX,ytimg.com,🚀 节点选择",
  "DOMAIN-KEYWORD,telegram,🚀 节点选择",
  "DOMAIN-SUFFIX,t.me,🚀 节点选择",
  "DOMAIN-SUFFIX,tdesktop.com,🚀 节点选择",
  "DOMAIN-SUFFIX,telegra.ph,🚀 节点选择",
  "DOMAIN-SUFFIX,telegram.org,🚀 节点选择",
  "DOMAIN-KEYWORD,twitter,🚀 节点选择",
  "DOMAIN-SUFFIX,x.com,🚀 节点选择",
  "DOMAIN-SUFFIX,t.co,🚀 节点选择",
  "DOMAIN-SUFFIX,twimg.com,🚀 节点选择",
  "DOMAIN-KEYWORD,facebook,🚀 节点选择",
  "DOMAIN-SUFFIX,facebook.com,🚀 节点选择",
  "DOMAIN-SUFFIX,fbcdn.net,🚀 节点选择",
  "DOMAIN-SUFFIX,instagram.com,🚀 节点选择",
  "DOMAIN-SUFFIX,cdninstagram.com,🚀 节点选择",
  "DOMAIN-SUFFIX,discord.com,🚀 节点选择",
  "DOMAIN-SUFFIX,discord.gg,🚀 节点选择",
  "DOMAIN-SUFFIX,discordapp.net,🚀 节点选择",
  "DOMAIN-SUFFIX,netflix.com,🚀 节点选择",
  "DOMAIN-SUFFIX,netflix.net,🚀 节点选择",
  "DOMAIN-SUFFIX,nflxvideo.net,🚀 节点选择",
  "DOMAIN-SUFFIX,spotify.com,🚀 节点选择",
  "DOMAIN-SUFFIX,spotifycdn.com,🚀 节点选择",
  "DOMAIN-SUFFIX,tiktok.com,🚀 节点选择",
  "DOMAIN-SUFFIX,tiktokcdn.com,🚀 节点选择",
  "DOMAIN-SUFFIX,twitch.tv,🚀 节点选择",
  "DOMAIN-SUFFIX,ttvnw.net,🚀 节点选择",
  "DOMAIN-SUFFIX,wikipedia.org,🚀 节点选择",
  "DOMAIN-SUFFIX,reddit.com,🚀 节点选择",
  "IP-CIDR,91.108.0.0/16,🚀 节点选择,no-resolve",
  "IP-CIDR,149.154.160.0/20,🚀 节点选择,no-resolve",
  "IP-CIDR6,2001:67c:4e8::/48,🚀 节点选择,no-resolve",
  "IP-CIDR6,2001:b28:f23d::/48,🚀 节点选择,no-resolve"
];

const CN_DIRECT_RULES = [
  "DOMAIN-SUFFIX,cn,🎯 全球直连",
  "DOMAIN-SUFFIX,xn--fiqs8s,🎯 全球直连",
  "DOMAIN-SUFFIX,xn--55qx5d,🎯 全球直连",
  "DOMAIN-SUFFIX,xn--io0a7i,🎯 全球直连",
  "DOMAIN-KEYWORD,360buy,🎯 全球直连",
  "DOMAIN-KEYWORD,alicdn,🎯 全球直连",
  "DOMAIN-KEYWORD,alimama,🎯 全球直连",
  "DOMAIN-KEYWORD,alipay,🎯 全球直连",
  "DOMAIN-KEYWORD,baidupcs,🎯 全球直连",
  "DOMAIN-KEYWORD,bilibili,🎯 全球直连",
  "DOMAIN-KEYWORD,chinacache,🎯 全球直连",
  "DOMAIN-KEYWORD,jdpay,🎯 全球直连",
  "DOMAIN-KEYWORD,qhimg,🎯 全球直连",
  "DOMAIN-KEYWORD,xiaomi,🎯 全球直连",
  "DOMAIN-SUFFIX,360.com,🎯 全球直连",
  "DOMAIN-SUFFIX,4399.com,🎯 全球直连",
  "DOMAIN-SUFFIX,58.com,🎯 全球直连",
  "DOMAIN-SUFFIX,1688.com,🎯 全球直连",
  "DOMAIN-SUFFIX,alibaba.com,🎯 全球直连",
  "DOMAIN-SUFFIX,alibabacloud.com,🎯 全球直连",
  "DOMAIN-SUFFIX,alicdn.com,🎯 全球直连",
  "DOMAIN-SUFFIX,aliexpress.com,🎯 全球直连",
  "DOMAIN-SUFFIX,alipay.com,🎯 全球直连",
  "DOMAIN-SUFFIX,aliyun.com,🎯 全球直连",
  "DOMAIN-SUFFIX,aliyuncs.com,🎯 全球直连",
  "DOMAIN-SUFFIX,amap.com,🎯 全球直连",
  "DOMAIN-SUFFIX,baidu.com,🎯 全球直连",
  "DOMAIN-SUFFIX,bdimg.com,🎯 全球直连",
  "DOMAIN-SUFFIX,bilibili.com,🎯 全球直连",
  "DOMAIN-SUFFIX,bytedance.com,🎯 全球直连",
  "DOMAIN-SUFFIX,dingtalk.com,🎯 全球直连",
  "DOMAIN-SUFFIX,douyin.com,🎯 全球直连",
  "DOMAIN-SUFFIX,douyu.com,🎯 全球直连",
  "DOMAIN-SUFFIX,huawei.com,🎯 全球直连",
  "DOMAIN-SUFFIX,huaweicloud.com,🎯 全球直连",
  "DOMAIN-SUFFIX,iqiyi.com,🎯 全球直连",
  "DOMAIN-SUFFIX,jd.com,🎯 全球直连",
  "DOMAIN-SUFFIX,kugou.com,🎯 全球直连",
  "DOMAIN-SUFFIX,meituan.com,🎯 全球直连",
  "DOMAIN-SUFFIX,mi.com,🎯 全球直连",
  "DOMAIN-SUFFIX,netease.com,🎯 全球直连",
  "DOMAIN-SUFFIX,pinduoduo.com,🎯 全球直连",
  "DOMAIN-SUFFIX,qq.com,🎯 全球直连",
  "DOMAIN-SUFFIX,sina.com.cn,🎯 全球直连",
  "DOMAIN-SUFFIX,taobao.com,🎯 全球直连",
  "DOMAIN-SUFFIX,tencent.com,🎯 全球直连",
  "DOMAIN-SUFFIX,tmall.com,🎯 全球直连",
  "DOMAIN-SUFFIX,toutiao.com,🎯 全球直连",
  "DOMAIN-SUFFIX,wechat.com,🎯 全球直连",
  "DOMAIN-SUFFIX,weibo.com,🎯 全球直连",
  "DOMAIN-SUFFIX,weixin.com,🎯 全球直连",
  "DOMAIN-SUFFIX,xiaohongshu.com,🎯 全球直连",
  "DOMAIN-SUFFIX,xiaomi.com,🎯 全球直连",
  "DOMAIN-SUFFIX,youku.com,🎯 全球直连",
  "DOMAIN-SUFFIX,zhihu.com,🎯 全球直连"
];

const CLOUDFLARE_RULES = [
  "DOMAIN-SUFFIX,cloudflare.com,☁️ CloudFlareCDN",
  "DOMAIN-SUFFIX,cloudflare-dns.com,☁️ CloudFlareCDN",
  "DOMAIN-SUFFIX,cloudflare-ech.com,☁️ CloudFlareCDN",
  "DOMAIN-SUFFIX,cloudflareinsights.com,☁️ CloudFlareCDN",
  "DOMAIN-SUFFIX,workers.dev,☁️ CloudFlareCDN",
  "IP-CIDR,1.0.0.0/24,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,1.1.1.0/24,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,103.21.244.0/22,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,103.22.200.0/22,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,103.31.4.0/22,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,104.16.0.0/13,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,104.24.0.0/14,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,108.162.192.0/18,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,131.0.72.0/22,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,141.101.64.0/18,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,162.158.0.0/15,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,172.64.0.0/13,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,173.245.48.0/20,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,188.114.96.0/20,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,190.93.240.0/20,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,197.234.240.0/22,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR,198.41.128.0/17,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR6,2400:cb00::/32,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR6,2606:4700::/32,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR6,2803:f800::/32,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR6,2405:b500::/32,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR6,2405:8100::/32,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR6,2a06:98c0::/29,☁️ CloudFlareCDN,no-resolve",
  "IP-CIDR6,2c0f:f248::/32,☁️ CloudFlareCDN,no-resolve"
];

function selectedTemplates(group: IpGroup, templates: NodeTemplate[]): NodeTemplate[] {
  return templates.filter((template) => group.templateIds.includes(template.id));
}

function selectedNodes(group: IpGroup, selected: NodeTemplate[]): RenderedNode[] {
  const nodes: RenderedNode[] = [];
  const seenNames = new Map<string, number>();

  for (const endpoint of group.ips) {
    for (const template of selected) {
      const baseName = selected.length === 1 ? endpoint.raw : `${template.remark} / ${endpoint.raw}`;
      const count = seenNames.get(baseName) ?? 0;
      seenNames.set(baseName, count + 1);
      nodes.push({
        name: count === 0 ? baseName : `${baseName} #${count + 1}`,
        endpoint,
        port: endpoint.port ?? template.port,
        template
      });
    }
  }

  return nodes;
}

function yamlString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function yamlBool(value: boolean): string {
  return value ? "true" : "false";
}

function isBase64EchConfig(value: string): boolean {
  const normalized = value.replace(/\s+/g, "");
  if (normalized.length < 16 || normalized.length % 4 === 1) {
    return false;
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
    return false;
  }

  try {
    atob(normalized);
    return true;
  } catch {
    return false;
  }
}

function isLikelyIpAddress(value: string): boolean {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(value) || value.includes(":");
}

function isPolicyDomain(value: string): boolean {
  const candidate = value.trim();
  return (
    candidate.length > 0 &&
    !isBase64EchConfig(candidate) &&
    !isLikelyIpAddress(candidate) &&
    /^[A-Za-z0-9.-]+$/.test(candidate) &&
    candidate.includes(".")
  );
}

function yamlPlain(value: string): string {
  if (
    value === "" ||
    /^[\s\-?:,[\]{}#&*!|>'"%@`]/.test(value) ||
    /:\s/.test(value) ||
    value.includes("#") ||
    /[,[\]{}]/.test(value)
  ) {
    return yamlString(value);
  }
  return value;
}

function flowScalar(value: string | number | boolean): string {
  if (typeof value === "number") {
    return String(value);
  }
  if (typeof value === "boolean") {
    return yamlBool(value);
  }
  if (
    !value.includes("#") &&
    /^[A-Za-z0-9._~:/?=&%+@-]+$/.test(value) &&
    !/^[?:,\-[\]{}&*!|>'"%@`]/.test(value)
  ) {
    return value;
  }
  return yamlString(value);
}

function renderWsOptions(template: NodeTemplate): string | undefined {
  if (template.network !== "ws") {
    return undefined;
  }

  const path = flowScalar(template.path || "/");
  if (!template.host) {
    return `{path: ${path}}`;
  }
  return `{path: ${path}, headers: {Host: ${flowScalar(template.host)}}}`;
}

function renderEchOptions(template: NodeTemplate): string | undefined {
  const ech = template.ech.trim();
  if (!ech) {
    return undefined;
  }
  if (isBase64EchConfig(ech)) {
    return `{enable: true, config: ${flowScalar(ech)}}`;
  }
  return `{enable: true, query-server-name: ${flowScalar(ech)}}`;
}

function renderClashProxy(node: RenderedNode): string {
  const { endpoint, port, template } = node;
  const entries: Array<[string, string | number | boolean]> = [
    ["name", node.name],
    ["server", endpoint.host],
    ["port", port],
    ["type", template.protocol]
  ];

  if (template.protocol === "trojan") {
    entries.push(["password", template.password]);
  } else {
    entries.push(["uuid", template.uuid]);
  }

  if (template.protocol === "vmess") {
    entries.push(["alterId", 0]);
    entries.push(["cipher", "auto"]);
  }

  entries.push(["tls", template.tls]);
  if (template.tls) {
    entries.push(["skip-cert-verify", false]);
  }
  if (template.sni) {
    entries.push(["servername", template.sni]);
    if (template.protocol === "trojan") {
      entries.push(["sni", template.sni]);
    }
  }
  if (template.tls) {
    entries.push(["client-fingerprint", "chrome"]);
  }
  entries.push(["network", template.network]);

  const echOptions = renderEchOptions(template);
  if (echOptions) {
    entries.push(["ech-opts", echOptions]);
  }
  const wsOptions = renderWsOptions(template);
  if (wsOptions) {
    entries.push(["ws-opts", wsOptions]);
  }

  return `  - {${entries
    .map(([key, value]) => `${key}: ${key.endsWith("-opts") ? value : flowScalar(value)}`)
    .join(", ")}}`;
}

function renderRule(rule: string): string {
  return `  - ${rule}`;
}

function appendYamlList(lines: string[], values: string[], indent: string): void {
  for (const value of values) {
    lines.push(`${indent}- ${yamlPlain(value)}`);
  }
}

function appendDns(lines: string[], templates: NodeTemplate[]): void {
  const policyDomains = new Set<string>();
  for (const template of templates) {
    if (isPolicyDomain(template.host)) {
      policyDomains.add(template.host);
    }
    if (isPolicyDomain(template.sni)) {
      policyDomains.add(template.sni);
    }
    if (isPolicyDomain(template.ech)) {
      policyDomains.add(template.ech);
    }
  }

  lines.push("dns:");
  lines.push("  enable: true");
  lines.push("  default-nameserver:");
  lines.push("    - 223.5.5.5");
  lines.push("    - 119.29.29.29");
  lines.push("    - 114.114.114.114");
  lines.push("  use-hosts: true");
  lines.push("  nameserver:");
  lines.push("    - https://sm2.doh.pub/dns-query");
  lines.push("    - https://dns.alidns.com/dns-query");
  lines.push("  fallback:");
  lines.push("    - 8.8.4.4");
  lines.push("    - 208.67.220.220");
  lines.push("  fallback-filter:");
  lines.push("    geoip: true");
  lines.push("    geoip-code: CN");
  lines.push("    ipcidr:");
  lines.push("      - 240.0.0.0/4");
  lines.push("      - 127.0.0.1/32");
  lines.push("      - 0.0.0.0/32");
  lines.push("    domain:");
  lines.push("      - '+.google.com'");
  lines.push("      - '+.facebook.com'");
  lines.push("      - '+.youtube.com'");

  if (policyDomains.size > 0) {
    lines.push("  nameserver-policy:");
    for (const domain of [...policyDomains].sort()) {
      lines.push(`    ${yamlString(domain)}:`);
      appendYamlList(lines, DNS_POLICY_RESOLVERS, "      ");
    }
  }
}

function appendSelectGroup(lines: string[], name: string, proxies: string[]): void {
  lines.push(`  - name: ${yamlPlain(name)}`);
  lines.push("    type: select");
  lines.push("    proxies:");
  appendYamlList(lines, proxies, "      ");
}

function appendUrlTestGroup(lines: string[], name: string, proxies: string[]): void {
  lines.push(`  - name: ${yamlPlain(name)}`);
  lines.push("    type: url-test");
  lines.push(`    url: ${HEALTH_CHECK_URL}`);
  lines.push("    interval: 300");
  lines.push("    tolerance: 50");
  lines.push("    proxies:");
  appendYamlList(lines, proxies, "      ");
}

function appendFallbackGroup(lines: string[], name: string, proxies: string[]): void {
  lines.push(`  - name: ${yamlPlain(name)}`);
  lines.push("    type: fallback");
  lines.push(`    url: ${HEALTH_CHECK_URL}`);
  lines.push("    interval: 180");
  lines.push("    proxies:");
  appendYamlList(lines, proxies, "      ");
}

function appendLoadBalanceGroup(lines: string[], name: string, proxies: string[]): void {
  lines.push(`  - name: ${yamlPlain(name)}`);
  lines.push("    type: load-balance");
  lines.push("    strategy: consistent-hashing");
  lines.push(`    url: ${HEALTH_CHECK_URL}`);
  lines.push("    interval: 180");
  lines.push("    proxies:");
  appendYamlList(lines, proxies, "      ");
}

function templateAutoGroups(nodes: RenderedNode[], selected: NodeTemplate[]): AutoGroup[] {
  const nodesByTemplateId = new Map<string, string[]>();
  for (const node of nodes) {
    const names = nodesByTemplateId.get(node.template.id) ?? [];
    names.push(node.name);
    nodesByTemplateId.set(node.template.id, names);
  }

  const seenGroupNames = new Map<string, number>();
  return selected.map((template) => {
    const baseName = `${GROUP_AUTO} ${template.remark}`;
    const count = seenGroupNames.get(baseName) ?? 0;
    seenGroupNames.set(baseName, count + 1);

    return {
      name: count === 0 ? baseName : `${baseName} #${count + 1}`,
      proxies: nodesByTemplateId.get(template.id) ?? ["DIRECT"]
    };
  });
}

function appendProxyGroups(lines: string[], nodes: RenderedNode[], selected: NodeTemplate[]): void {
  const nodeNames = nodes.map((node) => node.name);
  const testableNodes = nodeNames.length > 0 ? nodeNames : ["DIRECT"];
  const autoGroups = templateAutoGroups(nodes, selected);
  const autoGroupNames = autoGroups.map((group) => group.name);
  const nodeSelection = autoGroupNames.length > 0 ? autoGroupNames : ["DIRECT"];
  const finalSelection = [
    GROUP_NODE_SELECT,
    GROUP_DIRECT,
    ...autoGroupNames,
    GROUP_FALLBACK,
    GROUP_LOAD_BALANCE,
    ...nodeNames
  ];
  const cloudflareSelection = [
    GROUP_FINAL,
    GROUP_NODE_SELECT,
    GROUP_DIRECT,
    ...autoGroupNames,
    GROUP_FALLBACK,
    GROUP_LOAD_BALANCE,
    ...nodeNames
  ];

  lines.push("proxy-groups:");
  appendSelectGroup(lines, GROUP_NODE_SELECT, nodeSelection);
  for (const autoGroup of autoGroups) {
    appendUrlTestGroup(lines, autoGroup.name, autoGroup.proxies);
  }
  appendFallbackGroup(lines, GROUP_FALLBACK, testableNodes);
  appendLoadBalanceGroup(lines, GROUP_LOAD_BALANCE, testableNodes);
  appendSelectGroup(lines, GROUP_DIRECT, ["DIRECT", GROUP_NODE_SELECT, ...autoGroupNames]);
  appendSelectGroup(lines, GROUP_REJECT, ["REJECT", "DIRECT"]);
  appendSelectGroup(lines, GROUP_FINAL, finalSelection.length > 0 ? finalSelection : ["DIRECT"]);
  appendSelectGroup(lines, GROUP_CLOUDFLARE, cloudflareSelection.length > 0 ? cloudflareSelection : ["DIRECT"]);
}

function uniqueRules(rules: string[]): string[] {
  return [...new Set(rules)];
}

export function renderClashSubscription(group: IpGroup, templates: NodeTemplate[]): string {
  const selected = selectedTemplates(group, templates);
  const nodes = selectedNodes(group, selected);
  const lines: string[] = [];

  appendDns(lines, selected);
  lines.push("port: 7890");
  lines.push("socks-port: 7891");
  lines.push("allow-lan: true");
  lines.push("mode: rule");
  lines.push("log-level: info");
  lines.push("external-controller: 127.0.0.1:9090");

  if (nodes.length === 0) {
    lines.push("proxies: []");
  } else {
    lines.push("proxies:");
    for (const node of nodes) {
      lines.push(renderClashProxy(node));
    }
  }

  appendProxyGroups(lines, nodes, selected);
  lines.push("rules:");
  for (const rule of uniqueRules([
    ...LOCAL_DIRECT_RULES,
    ...REJECT_RULES,
    ...PROXY_RULES,
    ...CN_DIRECT_RULES,
    ...CLOUDFLARE_RULES,
    `GEOIP,CN,${GROUP_DIRECT}`,
    `MATCH,${GROUP_FINAL}`
  ])) {
    lines.push(renderRule(rule));
  }

  return `${lines.join("\n")}\n`;
}

function encodeQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, value);
    }
  }
  return search.toString();
}

function authorityHost(host: string): string {
  return host.includes(":") ? `[${host}]` : host;
}

function base64EncodeUtf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function renderVlessUri(node: RenderedNode): string {
  const { endpoint, port, template } = node;
  const query = encodeQuery({
    encryption: "none",
    security: template.tls ? "tls" : "none",
    sni: template.sni,
    type: template.network,
    host: template.network === "ws" ? template.host : undefined,
    path: template.network === "ws" ? template.path || "/" : undefined,
    ech: template.ech
  });
  return `vless://${template.uuid}@${authorityHost(endpoint.host)}:${port}?${query}#${encodeURIComponent(node.name)}`;
}

function renderTrojanUri(node: RenderedNode): string {
  const { endpoint, port, template } = node;
  const query = encodeQuery({
    security: template.tls ? "tls" : "none",
    sni: template.sni,
    type: template.network,
    host: template.network === "ws" ? template.host : undefined,
    path: template.network === "ws" ? template.path || "/" : undefined,
    ech: template.ech
  });
  return `trojan://${encodeURIComponent(template.password)}@${authorityHost(endpoint.host)}:${port}?${query}#${encodeURIComponent(node.name)}`;
}

function renderVmessUri(node: RenderedNode): string {
  const { endpoint, port, template } = node;
  const payload = {
    v: "2",
    ps: node.name,
    add: endpoint.host,
    port: String(port),
    id: template.uuid,
    aid: "0",
    scy: "auto",
    net: template.network,
    type: "none",
    host: template.network === "ws" ? template.host : "",
    path: template.network === "ws" ? template.path || "/" : "",
    tls: template.tls ? "tls" : "",
    sni: template.sni
  };
  return `vmess://${base64EncodeUtf8(JSON.stringify(payload))}`;
}

function renderShareUri(node: RenderedNode): string {
  if (node.template.protocol === "vless") {
    return renderVlessUri(node);
  }
  if (node.template.protocol === "trojan") {
    return renderTrojanUri(node);
  }
  return renderVmessUri(node);
}

export function renderV2rayNSubscription(group: IpGroup, templates: NodeTemplate[]): string {
  const links = selectedNodes(group, templates).map(renderShareUri);
  return base64EncodeUtf8(`${links.join("\n")}\n`);
}
