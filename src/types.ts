export type Protocol = "vless" | "vmess" | "trojan";
export type Network = "tcp" | "ws";

export interface ParsedEndpoint {
  host: string;
  port?: number;
  raw: string;
}

export interface NodeTemplate {
  id: string;
  remark: string;
  protocol: Protocol;
  host: string;
  sni: string;
  port: number;
  uuid: string;
  password: string;
  path: string;
  tls: boolean;
  network: Network;
  ech: string;
}

export interface IpGroup {
  id: string;
  name: string;
  ipText: string;
  ips: ParsedEndpoint[];
  templateIds: string[];
  subscriptionToken: string;
  updatedAt: string;
}

export interface AppConfig {
  templates: NodeTemplate[];
  groups: IpGroup[];
  updatedAt: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}
