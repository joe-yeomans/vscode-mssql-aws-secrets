# MSSQL AWS Secrets Manager

A VS Code extension that connects to SQL Servers using credentials stored in AWS Secrets Manager. Designed for teams managing multiple RDS SQL Server instances across AWS accounts.

## Features

- Fetches SQL Server credentials from AWS Secrets Manager at connection time
- Automatically discovers secrets from RDS instances via their endpoint hostname
- Supports AWS SSO profiles for multi-account setups
- Creates saved connection profiles in the [mssql extension](https://marketplace.visualstudio.com/items?itemName=ms-mssql.mssql) sidebar with full object explorer support
- Organises connections into groups
- Sync all configured servers in one command

## Prerequisites

- [mssql extension](https://marketplace.visualstudio.com/items?itemName=ms-mssql.mssql) installed in VS Code
- AWS credentials configured (SSO, environment variables, or `~/.aws/credentials`)
- RDS instances with [managed master credentials in Secrets Manager](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-secrets-manager.html) (or manually specified secret IDs)

## Installation

```bash
git clone https://github.com/joe-yeomans/vscode-mssql-aws-secrets.git
cd mssql-aws-secrets
npm install
npm run build
npx @vscode/vsce package
code --install-extension mssql-aws-secrets-0.1.0.vsix
```

## Configuration

Add servers to your VS Code `settings.json`:

```json
{
  "mssqlAwsSecrets.awsRegion": "eu-west-1",
  "mssqlAwsSecrets.servers": [
    {
      "name": "prod-db-1",
      "host": "prod-db-1.abc123.eu-west-1.rds.amazonaws.com",
      "group": "Production",
      "env": {
        "AWS_PROFILE": "production"
      }
    },
    {
      "name": "staging-db-1",
      "host": "staging-db-1.xyz789.eu-west-1.rds.amazonaws.com",
      "group": "Staging",
      "env": {
        "AWS_PROFILE": "staging"
      }
    }
  ]
}
```

### Server properties

| Property   | Required | Description                                                                 |
| ---------- | -------- | --------------------------------------------------------------------------- |
| `name`     | Yes      | Display name for the connection                                             |
| `host`     | Yes      | SQL Server hostname (RDS endpoint)                                          |
| `port`     | No       | SQL Server port (default: 1433)                                             |
| `database` | No       | Default database (default: master)                                          |
| `secretId` | No       | AWS Secrets Manager secret ID or ARN. If omitted, discovered from RDS automatically |
| `group`    | No       | Connection group name for the SQL Server sidebar                            |
| `env`      | No       | Environment variables for AWS authentication (e.g. `AWS_PROFILE`)           |

### Global settings

| Setting                      | Description                                      |
| ---------------------------- | ------------------------------------------------ |
| `mssqlAwsSecrets.awsRegion`  | Default AWS region for Secrets Manager and RDS    |
| `mssqlAwsSecrets.servers`    | Array of server configurations                   |

## Usage

Open the command palette (`Cmd+Shift+P` / `Ctrl+Shift+P`):

- **MSSQL: Connect via AWS Secrets** - Pick a single server to connect
- **MSSQL: Sync All AWS Secrets Connections** - Sync all configured servers at once

Connections appear in the SQL Server sidebar with full object explorer support (databases, tables, views, stored procedures, etc.).

## How it works

1. Reads server configuration from VS Code settings
2. Looks up the RDS instance by its endpoint hostname to find the associated secret ARN (or uses a manually specified `secretId`)
3. Fetches the username and password from AWS Secrets Manager
4. Saves the connection profile to the mssql extension's connection list

The secret JSON is expected to have `username` and `password` keys:

```json
{
  "username": "admin",
  "password": "..."
}
```

This is the default format used by [RDS managed secrets](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-secrets-manager.html).

## License

MIT
