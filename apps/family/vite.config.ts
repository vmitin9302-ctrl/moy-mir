import { defineConfig } from 'vite'
import { offline } from '../../packages/offline/plugin.ts'

// The family shell includes only the local activity players and the shared public art.
export default defineConfig({ publicDir: false, plugins: [offline(true)] })
