//  @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'

export default [
  ...tanstackConfig,
  {
    rules: {},
  },
  {
    ignores: ['eslint.config.js', 'prettier.config.js'],
  },
]
