import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  statSync,
} from 'node:fs'
import { join, resolve, delimiter } from 'node:path'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || ''
const tools = resolve(process.env.MM_ANDROID_BUILD_TOOLS || join(sdk, 'build-tools', '35.0.1'))
const platform = resolve(
  process.env.MM_ANDROID_PLATFORM || join(sdk, 'platforms', 'android-35', 'android.jar'),
)
const exe = process.platform === 'win32' ? '.exe' : ''
const debug = resolve('.local/android')
const family = process.argv[2] === '--family'
const out = family
  ? resolve(process.argv[3] || '.local/moy-mir-family.apk')
  : resolve(process.argv[2] || '.local/moy-mir-test.apk')
const src = resolve('apps/android')
const dist = resolve(family ? 'apps/family/dist' : process.env.MM_DIST || 'apps/web/dist')
if (
  !existsSync(platform) ||
  !existsSync(join(tools, 'aapt2' + exe)) ||
  !existsSync(join(dist, 'index.html'))
)
  throw Error('Нужны Android SDK 35, Build Tools 35.0.1, JDK 17 и pnpm build.')
mkdirSync(debug, { recursive: true, mode: 0o700 })
if (family) {
  assert(readFileSync(join(dist, 'index.html'), 'utf8').includes('name="mm-family"'))
  assert(!existsSync(join(dist, 'push.js')))
}
const pwd = join(debug, 'key.pass'),
  store = join(debug, 'debug.jks')
if (!existsSync(pwd))
  writeFileSync(pwd, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' })
const env = { ...process.env, MM_KEY: readFileSync(pwd, 'utf8').trim() }
const tmp = mkdtempSync(join(debug, 'build-'))
const classes = join(tmp, 'classes')
mkdirSync(classes)
function run(command, ...args) {
  return execFileSync(command, args, {
    cwd: tmp,
    env,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  })
}
const aapt = join(tools, 'aapt2' + exe),
  align = join(tools, 'zipalign' + exe)
const signer = join(tools, 'lib', 'apksigner.jar')
run(aapt, 'compile', '--dir', join(src, 'res'), '-o', 'ui.zip')
run(
  aapt,
  'link',
  '-o',
  'base.apk',
  '-I',
  platform,
  '--manifest',
  join(src, family ? 'FamilyManifest.xml' : 'AndroidManifest.xml'),
  ...(family ? ['--custom-package', 'org.moymir.pilot'] : []),
  '--java',
  tmp,
  'ui.zip',
)
const sources = readdirSync(join(src, 'src'))
  .filter((n) => n.endsWith('.java'))
  .map((n) => join(src, 'src', n))
run(
  'javac',
  '-encoding',
  'UTF-8',
  '-source',
  '8',
  '-target',
  '8',
  '-bootclasspath',
  platform + delimiter + join(tools, 'core-lambda-stubs.jar'),
  '-d',
  classes,
  join(tmp, 'org', 'moymir', 'pilot', 'R.java'),
  ...sources,
)
// Keep the host-side regression test out of classes.dex and the APK.
const checks = join(tmp, 'checks')
mkdirSync(checks)
run(
  'javac',
  '-encoding',
  'UTF-8',
  '-cp',
  classes,
  '-d',
  checks,
  resolve('tools/android/UtteranceScopeTest.java'),
)
run('java', '-cp', classes + delimiter + checks, 'org.moymir.pilot.UtteranceScopeTest')
console.log('Speech callback isolation OK')
run('jar', 'cf', 'app.jar', '-C', classes, '.')
run(
  'java',
  '-cp',
  join(tools, 'lib', 'd8.jar'),
  'com.android.tools.r8.D8',
  '--min-api',
  '26',
  '--lib',
  platform,
  '--output',
  tmp,
  'app.jar',
)
// On Windows aapt2 -A emits backslash-separated nested entries. JDK jar always uses ZIP paths.
cpSync(dist, join(tmp, 'assets'), { recursive: true })
run('jar', 'uf', 'base.apk', 'classes.dex', 'assets')
run(align, '-p', '4', 'base.apk', 'aligned.apk')
if (!existsSync(store))
  run(
    'keytool',
    '-genkeypair',
    '-keystore',
    store,
    '-storepass:env',
    'MM_KEY',
    '-keypass:env',
    'MM_KEY',
    '-alias',
    'pilot',
    '-validity',
    '3650',
    '-keyalg',
    'RSA',
    '-keysize',
    '3072',
    '-dname',
    'CN=Moy Mir Local Pilot',
  )
run(
  'java',
  '-jar',
  signer,
  'sign',
  '--ks',
  store,
  '--ks-key-alias',
  'pilot',
  '--ks-pass',
  'env:MM_KEY',
  '--key-pass',
  'env:MM_KEY',
  '--v4-signing-enabled',
  'false',
  '--out',
  out,
  'aligned.apk',
)
run(align, '-c', '4', out)
console.log(run('java', '-jar', signer, 'verify', '--verbose', out))
if (family) {
  const permissions = run(aapt, 'dump', 'permissions', out)
  assert.match(permissions, /org\.moymir\.family/)
  assert.doesNotMatch(permissions, /uses-permission:/)
}
console.log(
  run(aapt, 'dump', 'badging', out)
    .split('\n')
    .filter((line) => /^(package:|sdkVersion:|targetSdkVersion:|launchable-activity:)/.test(line))
    .join('\n'),
)
const files = new Set(run('jar', 'tf', out).split(/\r?\n/))
assert(!Array.from(files).some((path) => path.includes('\\')))
assert(files.has('classes.dex') && files.has('assets/index.html'))
for (const name of readdirSync(join(dist, 'assets')))
  assert(files.has('assets/assets/' + name), name)
assert(
  !Array.from(files).some((path) =>
    /\.jks|\.local|key\.pass|\.env|\.sqlite|\.dump|\.url$/.test(path),
  ),
)
console.log(
  statSync(out).size,
  'bytes',
  Array.from(files).filter((p) => p.endsWith('.glb')).length,
  'GLB',
)
