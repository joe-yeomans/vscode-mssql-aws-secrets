import * as vscode from "vscode";
import * as crypto from "crypto";
import { ServerConfig } from "./config";

interface MssqlConnectionProfile {
  id: string;
  server: string;
  port: number;
  database: string;
  user: string;
  password: string;
  authenticationType: string;
  encrypt: string;
  trustServerCertificate: boolean;
  profileName: string;
  savePassword: boolean;
  groupId: string;
}

interface MssqlConnectionGroup {
  name: string;
  id: string;
}

async function ensureGroup(groupName: string): Promise<string> {
  const config = vscode.workspace.getConfiguration("mssql");
  const groups = config.get<MssqlConnectionGroup[]>("connectionGroups") || [];

  const existing = groups.find((g) => g.name === groupName);
  if (existing) {
    return existing.id;
  }

  const newGroup: MssqlConnectionGroup = {
    name: groupName,
    id: crypto.randomUUID(),
  };

  groups.push(newGroup);
  await config.update("connectionGroups", groups, vscode.ConfigurationTarget.Global);

  return newGroup.id;
}

export async function saveConnectionProfile(
  server: ServerConfig,
  username: string,
  password: string
): Promise<void> {
  const groupId = server.group ? await ensureGroup(server.group) : "ROOT";

  const config = vscode.workspace.getConfiguration("mssql");
  const connections = config.get<MssqlConnectionProfile[]>("connections") || [];

  const existing = connections.findIndex(
    (c) => c.server === server.host && c.profileName === server.name
  );

  const profile: MssqlConnectionProfile = {
    id: existing >= 0 ? connections[existing].id : crypto.randomUUID(),
    server: server.host,
    port: server.port || 1433,
    database: server.database || "master",
    user: username,
    password: password,
    authenticationType: "SqlLogin",
    encrypt: "Mandatory",
    trustServerCertificate: true,
    profileName: server.name,
    savePassword: true,
    groupId,
  };

  if (existing >= 0) {
    connections[existing] = profile;
  } else {
    connections.push(profile);
  }

  await config.update(
    "connections",
    connections,
    vscode.ConfigurationTarget.Global
  );
}
