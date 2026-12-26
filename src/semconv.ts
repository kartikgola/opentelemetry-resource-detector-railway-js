/**
 * Attribute keys and values used by this detector.
 *
 * Several of these are not yet stable in the semantic conventions, and
 * OpenTelemetry JS recommends that libraries copy unstable definitions rather
 * than import `@opentelemetry/semantic-conventions/incubating` at runtime:
 * https://github.com/open-telemetry/opentelemetry-js/tree/main/semantic-conventions#unstable-semconv
 *
 * `test/semconv.test.ts` checks them against the upstream package.
 */

export const ATTR_CLOUD_PROVIDER = 'cloud.provider';
export const ATTR_CLOUD_REGION = 'cloud.region';
export const ATTR_DEPLOYMENT_ENVIRONMENT_NAME = 'deployment.environment.name';
export const ATTR_DEPLOYMENT_ID = 'deployment.id';
export const ATTR_SERVICE_INSTANCE_ID = 'service.instance.id';
export const ATTR_SERVICE_NAME = 'service.name';
export const ATTR_SERVICE_NAMESPACE = 'service.namespace';
export const ATTR_SERVICE_VERSION = 'service.version';
export const ATTR_VCS_OWNER_NAME = 'vcs.owner.name';
export const ATTR_VCS_PROVIDER_NAME = 'vcs.provider.name';
export const ATTR_VCS_REF_HEAD_NAME = 'vcs.ref.head.name';
export const ATTR_VCS_REF_HEAD_REVISION = 'vcs.ref.head.revision';
export const ATTR_VCS_REF_HEAD_TYPE = 'vcs.ref.head.type';
export const ATTR_VCS_REPOSITORY_NAME = 'vcs.repository.name';

export const VCS_PROVIDER_NAME_VALUE_GITHUB = 'github';
export const VCS_REF_HEAD_TYPE_VALUE_BRANCH = 'branch';
