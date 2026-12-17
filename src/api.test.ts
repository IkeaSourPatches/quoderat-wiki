import { expect, test } from 'vitest';
import contract from '../data/article-contract.json';
import { ARTICLE_FIELDS } from './api';

// The field names the Django serializer emits must stay in lock-step with the
// shared contract in data/article-contract.json and the frontend Article type.
test('ARTICLE_FIELDS stays in sync with the shared article contract', () => {
  expect([...ARTICLE_FIELDS].sort()).toEqual(Object.keys(contract.properties).sort());
});
