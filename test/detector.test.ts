import { detectResources, envDetector, serviceInstanceIdDetector } from '@opentelemetry/resources';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { RailwayDetector, railwayDetector } from '../src/index.js';

const SHA = 'e6134959463efd8966b20e75b913cafe3f5ec';

const FULL_ENV = {
  RAILWAY_PROJECT_ID: 'project-123',
  RAILWAY_PROJECT_NAME: 'my-project',
  RAILWAY_ENVIRONMENT_ID: 'env-456',
  RAILWAY_ENVIRONMENT_NAME: 'production',
  RAILWAY_SERVICE_ID: 'service-789',
  RAILWAY_SERVICE_NAME: 'my-service',
  RAILWAY_REPLICA_ID: 'replica-abc',
  RAILWAY_REPLICA_REGION: 'us-west2',
  RAILWAY_DEPLOYMENT_ID: 'deployment-def',
  RAILWAY_GIT_COMMIT_SHA: SHA,
  RAILWAY_GIT_BRANCH: 'main',
  RAILWAY_GIT_REPO_NAME: 'my-repo',
  RAILWAY_GIT_REPO_OWNER: 'my-org',
};

function setEnv(env: Record<string, string>): void {
  for (const [name, value] of Object.entries(env)) {
    vi.stubEnv(name, value);
  }
}

// Clear ambient variables so the tests also pass when run on Railway itself.
beforeEach(() => {
  for (const name of Object.keys(process.env)) {
    if (name.startsWith('RAILWAY_') || name.startsWith('OTEL_')) {
      vi.stubEnv(name, undefined);
    }
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('detect', () => {
  test('maps every supported variable', () => {
    setEnv(FULL_ENV);

    expect(railwayDetector.detect()).toEqual({
      attributes: {
        'cloud.provider': 'railway',
        'cloud.region': 'us-west2',
        'service.namespace': 'my-project',
        'service.name': 'my-service',
        'service.version': SHA,
        'service.instance.id': 'replica-abc',
        'deployment.environment.name': 'production',
        'deployment.id': 'deployment-def',
        'vcs.ref.head.revision': SHA,
        'vcs.ref.head.name': 'main',
        'vcs.ref.head.type': 'branch',
        'vcs.repository.name': 'my-repo',
        'vcs.owner.name': 'my-org',
        'vcs.provider.name': 'github',
        'railway.project.id': 'project-123',
        'railway.environment.id': 'env-456',
        'railway.service.id': 'service-789',
      },
    });
  });

  test('reports nothing when not running on Railway', () => {
    setEnv({ ...FULL_ENV, RAILWAY_PROJECT_ID: '' });

    expect(railwayDetector.detect()).toEqual({ attributes: {} });
  });

  test('omits attributes whose variables are unset or empty', () => {
    setEnv({
      RAILWAY_PROJECT_ID: 'project-123',
      RAILWAY_SERVICE_NAME: 'my-service',
      RAILWAY_REPLICA_REGION: '',
    });

    expect(railwayDetector.detect()).toEqual({
      attributes: {
        'cloud.provider': 'railway',
        'service.name': 'my-service',
        'railway.project.id': 'project-123',
      },
    });
  });

  test('falls back to the deployment ID for service.version', () => {
    setEnv({ RAILWAY_PROJECT_ID: 'project-123', RAILWAY_DEPLOYMENT_ID: 'deployment-def' });

    expect(railwayDetector.detect().attributes).toMatchObject({
      'service.version': 'deployment-def',
    });
  });

  test('sets vcs.ref.head.type only alongside a branch', () => {
    setEnv({ RAILWAY_PROJECT_ID: 'project-123', RAILWAY_GIT_BRANCH: 'main' });

    const { attributes } = railwayDetector.detect();
    expect(attributes).toHaveProperty(['vcs.ref.head.type'], 'branch');
    expect(attributes).not.toHaveProperty(['vcs.provider.name']);
  });

  test('sets vcs.provider.name only alongside a repository owner', () => {
    setEnv({ RAILWAY_PROJECT_ID: 'project-123', RAILWAY_GIT_REPO_OWNER: 'my-org' });

    const { attributes } = railwayDetector.detect();
    expect(attributes).toHaveProperty(['vcs.provider.name'], 'github');
    expect(attributes).not.toHaveProperty(['vcs.ref.head.type']);
  });
});

test('attributeFilter excludes attributes', () => {
  setEnv(FULL_ENV);

  const all = Object.keys(railwayDetector.detect().attributes ?? {});
  const detector = new RailwayDetector({
    attributeFilter: (key, value) => key !== 'service.name' && value !== 'github',
  });

  expect(Object.keys(detector.detect().attributes ?? {})).toEqual(
    all.filter((key) => key !== 'service.name' && key !== 'vcs.provider.name'),
  );
});

describe('with detectResources', () => {
  test('OTEL_* variables win when envDetector comes last', () => {
    setEnv({
      ...FULL_ENV,
      OTEL_SERVICE_NAME: 'custom-name',
      OTEL_RESOURCE_ATTRIBUTES: 'cloud.region=custom-region',
    });

    const { attributes } = detectResources({ detectors: [railwayDetector, envDetector] });
    expect(attributes).toMatchObject({
      'service.name': 'custom-name',
      'cloud.region': 'custom-region',
      'service.namespace': 'my-project',
    });
  });

  test('the replica ID wins over serviceInstanceIdDetector when listed after it', () => {
    setEnv(FULL_ENV);

    const { attributes } = detectResources({
      detectors: [serviceInstanceIdDetector, railwayDetector],
    });
    expect(attributes['service.instance.id']).toBe('replica-abc');
  });
});
