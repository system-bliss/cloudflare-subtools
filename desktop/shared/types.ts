export type Protocol = "vless" | "vmess" | "trojan";
export type Network = "tcp" | "ws";
export type AddressFamily = "Auto" | "IPv4" | "IPv6";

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

export interface UploadResponse {
  ok: boolean;
  groupId: string;
  count: number;
  updatedAt: string;
}

export interface CfstSettings {
  toolDir: string;
  executablePath: string;
  outputDir: string;
  addressFamily: AddressFamily;
  top: number;
  port: number;
  threadCount: number;
  latencyLimit: number;
  httping: boolean;
  extraArgs: string;
  autoUpload: boolean;
}

export interface DesktopSettings {
  baseUrl: string;
  selectedGroupId: string;
  cfst: CfstSettings;
  encryptedToken?: EncryptedSecret;
}

export interface EncryptedSecret {
  version: 1;
  algorithm: "aes-256-gcm";
  kdf: "pbkdf2-sha256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  authTag: string;
}
