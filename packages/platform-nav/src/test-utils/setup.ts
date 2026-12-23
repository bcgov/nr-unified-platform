import * as matchers from '@testing-library/jest-dom/matchers';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

// Register the matchers on every run of this setup file. The side-effect import alone runs only
// once per worker, so a test file that shares a worker with another one would lose them.
expect.extend(matchers);

afterEach(() => {
  cleanup();
});
