import * as vscode from "vscode";
import { loadConfig, ServerConfig } from "./config";
import { fetchCredentials } from "./secrets";
import { saveConnectionProfile } from "./connection";

export function activate(context: vscode.ExtensionContext) {
  const command = vscode.commands.registerCommand(
    "mssql-aws-secrets.connect",
    async () => {
      try {
        const config = loadConfig();

        const items = config.servers.map((server) => ({
          label: server.group ? `${server.group} | ${server.name}` : server.name,
          description: `${server.host}:${server.port || 1433}`,
          server,
        }));

        const selected = await vscode.window.showQuickPick(items, {
          placeHolder: "Select a SQL Server to connect to",
        });

        if (!selected) {
          return;
        }

        await vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Notification,
            title: `Connecting to ${selected.server.name}...`,
            cancellable: false,
          },
          async () => {
            const credentials = await fetchCredentials(
              selected.server.host,
              selected.server.secretId,
              config.awsRegion,
              selected.server.env
            );

            await saveConnectionProfile(
              selected.server,
              credentials.username,
              credentials.password
            );

            vscode.window.showInformationMessage(
              `${selected.server.name} saved to SQL Server connections`
            );
          }
        );
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : String(error);
        vscode.window.showErrorMessage(`MSSQL AWS Secrets: ${message}`);
      }
    }
  );

  const syncAll = vscode.commands.registerCommand(
    "mssql-aws-secrets.syncAll",
    async () => {
      try {
        const config = loadConfig();

        await vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Notification,
            title: "Syncing all SQL Server connections...",
            cancellable: false,
          },
          async (progress) => {
            let succeeded = 0;
            const failed: string[] = [];

            for (const server of config.servers) {
              progress.report({
                message: `${server.name} (${succeeded + failed.length + 1}/${config.servers.length})`,
              });

              try {
                const credentials = await fetchCredentials(
                  server.host,
                  server.secretId,
                  config.awsRegion,
                  server.env
                );

                await saveConnectionProfile(
                  server,
                  credentials.username,
                  credentials.password
                );

                succeeded++;
              } catch (error: unknown) {
                const message =
                  error instanceof Error ? error.message : String(error);
                failed.push(`${server.name}: ${message}`);
              }
            }

            if (failed.length === 0) {
              vscode.window.showInformationMessage(
                `All ${succeeded} connections synced successfully`
              );
            } else {
              vscode.window.showWarningMessage(
                `${succeeded} synced, ${failed.length} failed: ${failed.join("; ")}`
              );
            }
          }
        );
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : String(error);
        vscode.window.showErrorMessage(`MSSQL AWS Secrets: ${message}`);
      }
    }
  );

  context.subscriptions.push(command, syncAll);
}

export function deactivate() {}
