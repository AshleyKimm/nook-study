// VS Code's terminal can open this folder as "c:\" while Windows calls it
// "C:\". Vitest then loads itself twice and finds no tests, so start it from
// the folder's real path.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'

const cwd = realpathSync.native('.')
const { status } = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
})
process.exit(status ?? 1)
