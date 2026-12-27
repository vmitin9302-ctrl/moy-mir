// A public request can never select a school. Only an operator upgrading a
// legacy database may bind a different existing organisation to this process.
export function installationSchool() {
  const site = process.env.MM_SCHOOL_ID
  // Random, isolated fixture schemas contain synthetic schools for RLS checks.
  if (!site && /^school-test-[a-f0-9-]{36}$/.test(process.env.MM_TEST_DIR ?? '')) return null
  if (site === undefined) return 1
  if (!/^[1-9]\d{0,9}$/.test(site) || Number(site) > 2147483647) throw Error('Некорректный MM_SCHOOL_ID')
  return Number(site)
}
