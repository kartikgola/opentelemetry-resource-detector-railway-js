import * as upstream from '@opentelemetry/semantic-conventions/incubating';
import { expect, test } from 'vitest';
import * as local from '../src/semconv.js';

// Fails when upstream renames or removes an attribute this detector emits.
test.each(Object.entries(local))('%s matches the upstream definition', (name, value) => {
  expect(upstream).toHaveProperty(name, value);
});
