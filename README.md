# Railway Resource Detector for OpenTelemetry JavaScript

[![npm](https://img.shields.io/npm/v/opentelemetry-resource-detector-railway)](https://www.npmjs.com/package/opentelemetry-resource-detector-railway)
[![CI](https://github.com/kartikgola/opentelemetry-resource-detector-railway-js/actions/workflows/ci.yml/badge.svg)](https://github.com/kartikgola/opentelemetry-resource-detector-railway-js/actions/workflows/ci.yml)

This package detects [resource](https://opentelemetry.io/docs/specs/otel/resource/sdk/)
attributes available when a Node.js application is running on [Railway](https://railway.com).

Using Go? See [opentelemetry-resource-detector-railway](https://github.com/kartikgola/opentelemetry-resource-detector-railway),
which reports the same attributes.

## Installation

```bash
npm install opentelemetry-resource-detector-railway
```

Requires Node.js 22.15 or later and OpenTelemetry JS SDK 2.x or 3.x
(`@opentelemetry/resources` `^2.0.0 || ^3.0.0`). Both ES modules and CommonJS
are supported.

## Usage

```js
// telemetry.mjs, loaded with: node --import ./telemetry.mjs app.mjs
import { envDetector } from '@opentelemetry/resources';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { railwayDetector } from 'opentelemetry-resource-detector-railway';

const sdk = new NodeSDK({
  // envDetector last, so OTEL_* variables take precedence
  resourceDetectors: [railwayDetector, envDetector],
});

sdk.start();

process.once('SIGTERM', async () => {
  await sdk.shutdown();
  process.exit(0);
});
```

No attributes are reported when the process is not running on Railway, so the
detector is safe to leave enabled in local development.

With the newer `startNodeSdk()`, which always reads `OTEL_RESOURCE_ATTRIBUTES`:

```js
import { serviceNameEnvDetector } from '@opentelemetry/resources';
import { startNodeSdk } from '@opentelemetry/sdk-node';
import { railwayDetector } from 'opentelemetry-resource-detector-railway';

const sdk = startNodeSdk({
  resourceDetectors: [railwayDetector, serviceNameEnvDetector],
});
```

Without the Node SDK package:

```js
import { defaultResource, detectResources, envDetector } from '@opentelemetry/resources';
import { railwayDetector } from 'opentelemetry-resource-detector-railway';

const resource = defaultResource().merge(
  detectResources({ detectors: [railwayDetector, envDetector] }),
);
// Pass resource to your TracerProvider, MeterProvider, or LoggerProvider
```

### Detector order

When detectors report the same attribute, the later one wins:

- Keep `envDetector` **after** `railwayDetector`, otherwise
  `RAILWAY_SERVICE_NAME` overrides a custom `OTEL_SERVICE_NAME` or
  `OTEL_RESOURCE_ATTRIBUTES`.
- Put `serviceInstanceIdDetector` **before** `railwayDetector` if you use it,
  otherwise its random UUID replaces the Railway replica ID.

Setting `resourceDetectors` replaces the SDK's default detectors. Add
`hostDetector`, `osDetector`, and `processDetector` from
`@opentelemetry/resources` to the list if you want to keep their attributes.

### Filtering attributes

Create a `RailwayDetector` with an `attributeFilter` to report only the
attributes for which it returns `true`:

```js
import { RailwayDetector } from 'opentelemetry-resource-detector-railway';

const detector = new RailwayDetector({
  attributeFilter: (key) => !key.startsWith('vcs.'),
});
```

## Attributes

The detector reads Railway's [provider-injected environment
variables](https://docs.railway.com/variables/reference) and reports the
following resource attributes when the corresponding variable is set:

| Resource Attribute            | Railway Environment Variable                                                     | Example Value |
| ----------------------------- | -------------------------------------------------------------------------------- | ------------- |
| `cloud.provider`              | _(always set to `railway`)_ [^1]                                                 | `railway`     |
| `cloud.region`                | `RAILWAY_REPLICA_REGION`                                                         | `us-west2`    |
| `service.namespace`           | `RAILWAY_PROJECT_NAME`                                                           | `my-project`  |
| `service.name`                | `RAILWAY_SERVICE_NAME`                                                           | `my-service`  |
| `service.version`             | `RAILWAY_GIT_COMMIT_SHA`, or `RAILWAY_DEPLOYMENT_ID` when there is no commit SHA | `e613495...`  |
| `service.instance.id`         | `RAILWAY_REPLICA_ID`                                                             | `9d2f...`     |
| `deployment.environment.name` | `RAILWAY_ENVIRONMENT_NAME`                                                       | `production`  |
| `deployment.id`               | `RAILWAY_DEPLOYMENT_ID`                                                          | `f47a...`     |
| `vcs.ref.head.revision`       | `RAILWAY_GIT_COMMIT_SHA`                                                         | `e613495...`  |
| `vcs.ref.head.name`           | `RAILWAY_GIT_BRANCH`                                                             | `main`        |
| `vcs.ref.head.type`           | _(always `branch` when `RAILWAY_GIT_BRANCH` is set)_                             | `branch`      |
| `vcs.repository.name`         | `RAILWAY_GIT_REPO_NAME`                                                          | `my-repo`     |
| `vcs.owner.name`              | `RAILWAY_GIT_REPO_OWNER`                                                         | `my-org`      |
| `vcs.provider.name`           | _(always `github` when `RAILWAY_GIT_REPO_OWNER` is set)_                         | `github`      |
| `railway.project.id`          | `RAILWAY_PROJECT_ID`                                                             | `2b6b...`     |
| `railway.environment.id`      | `RAILWAY_ENVIRONMENT_ID`                                                         | `9c1a...`     |
| `railway.service.id`          | `RAILWAY_SERVICE_ID`                                                             | `7e4d...`     |

`railway.project.id`, `railway.environment.id`, and `railway.service.id` have
no equivalent generic semantic convention. Unlike the `*_NAME` variables, these
IDs are stable across renames and can be used to link telemetry back to the
Railway dashboard/API. Their keys are exported as `ATTR_RAILWAY_PROJECT_ID`,
`ATTR_RAILWAY_ENVIRONMENT_ID`, and `ATTR_RAILWAY_SERVICE_ID`.

The following Railway environment variables are intentionally not mapped:

- `RAILWAY_PUBLIC_DOMAIN`, `RAILWAY_PRIVATE_DOMAIN`, `RAILWAY_TCP_*`:
  networking configuration, not resource identity.
- `RAILWAY_VOLUME_*`: storage configuration.
- `RAILWAY_SNAPSHOT_ID`: an internal rollback pointer.
- `RAILWAY_GIT_COMMIT_MESSAGE`, `RAILWAY_GIT_AUTHOR`: free-form text with no
  corresponding semantic convention.

The `vcs.*` attributes are not yet stable in the semantic conventions and have
been renamed before, so they could change again in a future release.

[^1]: `railway` isn't one of the well-known values in the `cloud.provider`
registry (`aws`, `gcp`, `azure`, `heroku`, ...). The specification allows a
custom value when the provider isn't listed, which is what's used here.

## Useful links

- [Resource semantic conventions](https://opentelemetry.io/docs/specs/semconv/resource/)
- [Railway environment variables](https://docs.railway.com/variables/reference)
- [OpenTelemetry JavaScript](https://github.com/open-telemetry/opentelemetry-js)

## License

MIT - See [LICENSE](./LICENSE) for more information.
