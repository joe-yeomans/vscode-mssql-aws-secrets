import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";
import {
  RDSClient,
  DescribeDBInstancesCommand,
} from "@aws-sdk/client-rds";
import { fromIni } from "@aws-sdk/credential-provider-ini";

interface Credentials {
  username: string;
  password: string;
}

function withEnv<T>(
  env: Record<string, string> | undefined,
  fn: () => T
): T {
  const originalEnv: Record<string, string | undefined> = {};

  if (env) {
    for (const [key, value] of Object.entries(env)) {
      originalEnv[key] = process.env[key];
      process.env[key] = value;
    }
  }

  try {
    return fn();
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function getSecretArnFromRds(
  host: string,
  region?: string,
  env?: Record<string, string>
): Promise<string> {
  const credentials = env?.AWS_PROFILE ? fromIni({ profile: env.AWS_PROFILE }) : undefined;
  const client = new RDSClient({ region: region || env?.AWS_REGION, credentials });

  const response = await client.send(new DescribeDBInstancesCommand({}));
  const instances = response.DBInstances || [];

  const match = instances.find(
    (db) => db.Endpoint?.Address === host
  );

  if (!match) {
    throw new Error(
      `No RDS instance found with endpoint ${host}. You can set 'secretId' manually instead.`
    );
  }

  const secretArn = match.MasterUserSecret?.SecretArn;
  if (!secretArn) {
    throw new Error(
      `RDS instance ${match.DBInstanceIdentifier} does not have a managed secret. Enable "Manage master credentials in AWS Secrets Manager" or set 'secretId' manually.`
    );
  }

  return secretArn;
}

export async function fetchCredentials(
  host: string,
  secretId?: string,
  region?: string,
  env?: Record<string, string>
): Promise<Credentials> {
  const resolvedSecretId =
    secretId || (await getSecretArnFromRds(host, region, env));

  const credentials = env?.AWS_PROFILE ? fromIni({ profile: env.AWS_PROFILE }) : undefined;
  const client = new SecretsManagerClient({ region: region || env?.AWS_REGION, credentials });

  const response = await client.send(
    new GetSecretValueCommand({ SecretId: resolvedSecretId })
  );

  if (!response.SecretString) {
    throw new Error(`Secret ${resolvedSecretId} has no string value.`);
  }

  const parsed = JSON.parse(response.SecretString);

  if (!parsed.username || !parsed.password) {
    throw new Error(
      `Secret ${resolvedSecretId} must contain 'username' and 'password' keys.`
    );
  }

  return { username: parsed.username, password: parsed.password };
}
