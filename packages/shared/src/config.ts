/**
 * Configuration module for the comic orchestrator
 * Loads and validates environment variables with type safety
 */

export interface GeminiConfig {
  apiKey: string;
  textModel: string;
  embeddingModel: string;
  baseUrl: string;
  timeout: number;
  maxRetries: number;
}

export interface DatabaseConfig {
  url: string;
}

export interface VectorStoreConfig {
  url: string;
  collectionName: string;
}

export interface ServiceConfig {
  port: number;
  host: string;
  nodeEnv: 'development' | 'production' | 'test';
}

export interface ImageStorageConfig {
  /** Storage type: 'local' or 'gcs' (Google Cloud Storage) */
  storageType: 'local' | 'gcs';
  /** Local storage path (for local type) */
  localPath: string;
  /** GCS bucket name (for gcs type) */
  gcsBucket?: string;
  /** Base URL for serving images */
  baseUrl: string;
}

export interface AppConfig {
  gemini: GeminiConfig;
  database: DatabaseConfig;
  vectorStore: VectorStoreConfig;
  service: ServiceConfig;
  imageStorage: ImageStorageConfig;
}

function getEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name] ?? defaultValue;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getEnvVarOptional(name: string, defaultValue: string): string {
  return process.env[name] ?? defaultValue;
}

function getEnvVarNumber(name: string, defaultValue: number): number {
  const value = process.env[name];
  if (value === undefined) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${name} must be a number, got: ${value}`);
  }
  return parsed;
}

/**
 * Load Gemini-specific configuration
 */
export function loadGeminiConfig(): GeminiConfig {
  return {
    apiKey: getEnvVar('GEMINI_API_KEY'),
    textModel: getEnvVarOptional('GEMINI_MODEL_TEXT', 'gemini-2.5-flash'),
    embeddingModel: getEnvVarOptional('GEMINI_MODEL_EMBEDDING', 'gemini-embedding-001'),
    baseUrl: getEnvVarOptional('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta'),
    timeout: getEnvVarNumber('GEMINI_TIMEOUT_MS', 60000),
    maxRetries: getEnvVarNumber('GEMINI_MAX_RETRIES', 3),
  };
}

/**
 * Load database configuration
 */
export function loadDatabaseConfig(): DatabaseConfig {
  return {
    url: getEnvVar('DATABASE_URL', 'postgresql://comic:comic_dev_password@localhost:5432/comic_orchestrator'),
  };
}

/**
 * Load vector store configuration
 */
export function loadVectorStoreConfig(): VectorStoreConfig {
  return {
    url: getEnvVarOptional('QDRANT_URL', 'http://localhost:6333'),
    collectionName: getEnvVarOptional('QDRANT_COLLECTION', 'character_memories'),
  };
}

/**
 * Load service configuration
 */
export function loadServiceConfig(): ServiceConfig {
  const nodeEnv = getEnvVarOptional('NODE_ENV', 'development');
  if (nodeEnv !== 'development' && nodeEnv !== 'production' && nodeEnv !== 'test') {
    throw new Error(`Invalid NODE_ENV: ${nodeEnv}. Must be 'development', 'production', or 'test'`);
  }
  
  return {
    port: getEnvVarNumber('PORT', 3000),
    host: getEnvVarOptional('HOST', '0.0.0.0'),
    nodeEnv,
  };
}

/**
 * Load image storage configuration
 */
export function loadImageStorageConfig(): ImageStorageConfig {
  const storageType = getEnvVarOptional('IMAGE_STORAGE_TYPE', 'local') as 'local' | 'gcs';
  const port = getEnvVarNumber('PORT', 3000);
  return {
    storageType,
    localPath: getEnvVarOptional('IMAGE_LOCAL_PATH', './generated-images'),
    gcsBucket: process.env['GCS_IMAGE_BUCKET'],
    baseUrl: getEnvVarOptional('IMAGE_BASE_URL', `http://localhost:${port}/images`),
  };
}

/**
 * Load complete application configuration
 */
export function loadConfig(): AppConfig {
  return {
    gemini: loadGeminiConfig(),
    database: loadDatabaseConfig(),
    vectorStore: loadVectorStoreConfig(),
    service: loadServiceConfig(),
    imageStorage: loadImageStorageConfig(),
  };
}

/**
 * Singleton config instance - lazy loaded
 */
let _config: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!_config) {
    _config = loadConfig();
  }
  return _config;
}

/**
 * Reset config (useful for testing)
 */
export function resetConfig(): void {
  _config = null;
}
