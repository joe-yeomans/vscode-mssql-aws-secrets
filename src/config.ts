import * as vscode from "vscode";

export interface ServerConfig {
  name: string;
  host: string;
  port?: number;
  database?: string;
  secretId?: string;
  group?: string;
  env?: Record<string, string>;
}

export interface Config {
  servers: ServerConfig[];
  awsRegion?: string;
}

export function loadConfig(): Config {
  const settings = vscode.workspace.getConfiguration("mssqlAwsSecrets");
  const servers = settings.get<ServerConfig[]>("servers", []);
  const awsRegion = settings.get<string>("awsRegion", "") || undefined;

  if (servers.length === 0) {
    throw new Error(
      "No servers configured. Add servers in Settings > MSSQL AWS Secrets > Servers."
    );
  }

  for (const server of servers) {
    if (!server.name || !server.host) {
      throw new Error(
        `Each server must have 'name' and 'host'. Invalid entry: ${JSON.stringify(server)}`
      );
    }
  }

  return { servers, awsRegion };
}
