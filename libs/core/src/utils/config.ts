import * as fs from 'node:fs';
import * as path from 'node:path';

import { ConfigException } from '../exception';

export interface LoadConfigOptions {
  ignoreConfigFile?: boolean;
  configPath?: string;
  envNamespaces?: string[];
  validate?: (config: Record<string, unknown>) => Record<string, unknown>;
}

const DEFAULT_CONFIG_PATH = 'config.json';
const ENV_CONFIG_PATH_SEPARATOR = '__';

const expand = (rawConfig: string): string => {
  const rx = /\$\{(\w+)(?::-([^}]+))?}/g;

  const expandedRawConfig = rawConfig.replace(
    rx,
    (_, key: string, defaultValue: string | undefined) =>
      process.env[key] ?? defaultValue ?? '',
  );

  return expandedRawConfig;
};

const read = ({
  configPath = DEFAULT_CONFIG_PATH,
  ignoreConfigFile = false,
}: LoadConfigOptions): Record<string, unknown> => {
  if (!ignoreConfigFile) {
    const glob = path.isAbsolute(configPath)
      ? [configPath]
      : [
          path.join(__dirname, configPath),
          path.join(process.cwd(), configPath),
        ];

    for (const filePath of glob) {
      if (fs.existsSync(filePath)) {
        try {
          const rawConfig = fs.readFileSync(filePath, 'utf8');

          return <Record<string, unknown>>JSON.parse(expand(rawConfig));
        } catch (error: unknown) {
          throw new ConfigException({
            message: 'failed to parse config file',
            context: {
              errors: error instanceof Error ? [error.message] : [],
            },
          });
        }
      }
    }
  }

  return <Record<string, unknown>>Object.create(null);
};

const toNamespacePrefix = (input: string): string =>
  input.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase() +
  ENV_CONFIG_PATH_SEPARATOR;

const toConfigPath = (key: string): string[] =>
  key
    .split(ENV_CONFIG_PATH_SEPARATOR)
    .map((segment) =>
      segment
        .toLowerCase()
        .replace(/_([a-z])/g, (_, char: string) => char.toUpperCase()),
    );

const deepAssign = (
  config: Record<string, unknown>,
  path: string[],
  value: unknown,
): void => {
  let current = config;

  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];

    if (
      typeof current[key] !== 'object' ||
      current[key] === null ||
      Array.isArray(current[key])
    )
      current[key] = {};

    current = <Record<string, unknown>>current[key];
  }

  current[path[path.length - 1]] = value;
};

const rewrite = (
  config: Record<string, unknown>,
  envNamespaces: string[] = [],
): Record<string, unknown> => {
  if (envNamespaces.length > 0) {
    const nsPrefixes = envNamespaces.map(toNamespacePrefix);

    for (const key of Object.keys(process.env)) {
      const isInNs = nsPrefixes.some((nsPrefix) => key.startsWith(nsPrefix));

      if (!isInNs) continue;

      const configPath = toConfigPath(key);
      const value = process.env[key];

      deepAssign(config, configPath, value);
    }
  }

  return config;
};

export const loadConfig = <T>(options: LoadConfigOptions): T => {
  const { validate } = options;

  const config = rewrite(read(options), options.envNamespaces);
  const validatedConfig = validate ? validate(config) : config;

  return <T>validatedConfig;
};
