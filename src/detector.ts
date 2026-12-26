import type { DetectedResource, ResourceDetector } from '@opentelemetry/resources';
import {
  ATTR_CLOUD_PROVIDER,
  ATTR_CLOUD_REGION,
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
  ATTR_DEPLOYMENT_ID,
  ATTR_SERVICE_INSTANCE_ID,
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_NAMESPACE,
  ATTR_SERVICE_VERSION,
  ATTR_VCS_OWNER_NAME,
  ATTR_VCS_PROVIDER_NAME,
  ATTR_VCS_REF_HEAD_NAME,
  ATTR_VCS_REF_HEAD_REVISION,
  ATTR_VCS_REF_HEAD_TYPE,
  ATTR_VCS_REPOSITORY_NAME,
  VCS_PROVIDER_NAME_VALUE_GITHUB,
  VCS_REF_HEAD_TYPE_VALUE_BRANCH,
} from './semconv.js';

// railway.* attribute keys for concepts with no equivalent generic semantic
// convention. Unlike the corresponding *_NAME variables, these IDs are stable
// across renames and can be used to link telemetry back to the Railway
// dashboard/API.

/** ID of the Railway project, from `RAILWAY_PROJECT_ID`. */
export const ATTR_RAILWAY_PROJECT_ID = 'railway.project.id';
/** ID of the Railway environment, from `RAILWAY_ENVIRONMENT_ID`. */
export const ATTR_RAILWAY_ENVIRONMENT_ID = 'railway.environment.id';
/** ID of the Railway service, from `RAILWAY_SERVICE_ID`. */
export const ATTR_RAILWAY_SERVICE_ID = 'railway.service.id';

/**
 * Railway environment variables that map one-to-one to a resource attribute.
 * For the complete list of Railway-provided variables, see
 * https://docs.railway.com/variables/reference
 */
const ENV_ATTRIBUTES: ReadonlyArray<readonly [envVar: string, attribute: string]> = [
  ['RAILWAY_PROJECT_ID', ATTR_RAILWAY_PROJECT_ID],
  ['RAILWAY_PROJECT_NAME', ATTR_SERVICE_NAMESPACE],
  ['RAILWAY_ENVIRONMENT_ID', ATTR_RAILWAY_ENVIRONMENT_ID],
  ['RAILWAY_ENVIRONMENT_NAME', ATTR_DEPLOYMENT_ENVIRONMENT_NAME],
  ['RAILWAY_SERVICE_ID', ATTR_RAILWAY_SERVICE_ID],
  ['RAILWAY_SERVICE_NAME', ATTR_SERVICE_NAME],
  ['RAILWAY_REPLICA_ID', ATTR_SERVICE_INSTANCE_ID],
  ['RAILWAY_REPLICA_REGION', ATTR_CLOUD_REGION],
  ['RAILWAY_DEPLOYMENT_ID', ATTR_DEPLOYMENT_ID],
  ['RAILWAY_GIT_COMMIT_SHA', ATTR_VCS_REF_HEAD_REVISION],
  ['RAILWAY_GIT_BRANCH', ATTR_VCS_REF_HEAD_NAME],
  ['RAILWAY_GIT_REPO_NAME', ATTR_VCS_REPOSITORY_NAME],
  ['RAILWAY_GIT_REPO_OWNER', ATTR_VCS_OWNER_NAME],
];

/** Options for {@link RailwayDetector}. */
export interface RailwayDetectorOptions {
  /**
   * Controls which detected attributes are reported. Only attributes for which
   * the filter returns `true` are included. By default all are.
   */
  attributeFilter?: (key: string, value: string) => boolean;
}

/**
 * Detects resource attributes of the Railway service the process is running
 * on. Reports no attributes when not running on Railway, that is, when
 * `RAILWAY_PROJECT_ID` is unset.
 */
export class RailwayDetector implements ResourceDetector {
  readonly #attributeFilter: RailwayDetectorOptions['attributeFilter'];

  constructor(options: RailwayDetectorOptions = {}) {
    this.#attributeFilter = options.attributeFilter;
  }

  detect(): DetectedResource {
    const { env } = process;
    if (!env.RAILWAY_PROJECT_ID) {
      return { attributes: {} };
    }

    const attributes: Record<string, string> = { [ATTR_CLOUD_PROVIDER]: 'railway' };
    for (const [envVar, attribute] of ENV_ATTRIBUTES) {
      const value = env[envVar];
      if (value) {
        attributes[attribute] = value;
      }
    }

    // Same definition Railway uses for OTEL_SERVICE_VERSION, which the JS SDK
    // does not read: the commit SHA, or the deployment ID for deployments
    // without one (Docker image and CLI deployments).
    const version = env.RAILWAY_GIT_COMMIT_SHA || env.RAILWAY_DEPLOYMENT_ID;
    if (version) {
      attributes[ATTR_SERVICE_VERSION] = version;
    }

    // Railway only deploys from branches, never tags, so this is always
    // "branch" whenever a git ref is known.
    if (env.RAILWAY_GIT_BRANCH) {
      attributes[ATTR_VCS_REF_HEAD_TYPE] = VCS_REF_HEAD_TYPE_VALUE_BRANCH;
    }

    // Railway's git integration is GitHub-only today.
    if (env.RAILWAY_GIT_REPO_OWNER) {
      attributes[ATTR_VCS_PROVIDER_NAME] = VCS_PROVIDER_NAME_VALUE_GITHUB;
    }

    const filter = this.#attributeFilter;
    if (!filter) {
      return { attributes };
    }
    return {
      attributes: Object.fromEntries(
        Object.entries(attributes).filter(([key, value]) => filter(key, value)),
      ),
    };
  }
}

/** A {@link RailwayDetector} with default options. */
export const railwayDetector: RailwayDetector = new RailwayDetector();
