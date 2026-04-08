#!/usr/bin/env node
/**
 * Varshyl QA Scaffold — init.js
 * ─────────────────────────────
 * Installs the full 7-layer QA test suite into any Varshyl product.
 *
 * Usage:
 *   node /path/to/varshyl-qa-scaffold/init.js [target-project-dir]
 *   node /path/to/varshyl-qa-scaffold/init.js --dry-run
 *
 * What it does:
 *   1. Auto-detects your project structure (Express/React/PostgreSQL)
 *   2. Generates all 7 test layers customised to your project
 *   3. Creates GitHub Actions CI pipeline
 *   4. Writes varshyl-qa.config.js you can extend later
 */

const fs   = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// ─── CLI ─────────────────────────────────────────────────────────────────────
const dryRun    = process.argv.includes('--dry-run');
const targetDir = process.argv.find(a => !a.startsWith('-') && a !== process.argv[0] && a !== process.argv[1])
                  || process.cwd();

const SCAFFOLD_DIR = __dirname;

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function exists(p)        { return fs.existsSync(path.join(targetDir, p)); }
function read(p)          { return fs.readFileSync(path.join(SCAFFOLD_DIR, p), 'utf8'); }
function write(p, content) {
  const full = path.join(targetDir, p);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  if (dryRun) { console.log(`  [DRY RUN] would write: ${p}`); return; }
  fs.writeFileSync(full, content);
  console.log(`  ✅ ${p}`);
}
function apply(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

// ─── AUTO-DETECT PROJECT STRUCTURE ───────────────────────────────────────────
function detect() {
  // package.json
  let pkg = {};
  try { pkg = JSON.parse(fs.readFileSync(path.join(targetDir, 'package.json'), 'utf8')); } catch (_) {}

  // Server entry point — check in priority order
  const serverEntry =
    exists('server/index.js') ? 'server/index.js' :
    exists('server/app.js')   ? 'server/app.js'   :
    exists('server.js')       ? 'server.js'        :
    exists('app.js')          ? 'app.js'           : 'server.js';

  // Route mounting file (where app.use('/api/...', router) lives)
  const routeMountFile =
    exists('server/app.js')   ? 'server/app.js'   :
    exists('server/index.js') ? 'server/index.js' :
    serverEntry;

  // Routes directory
  const routesDir =
    exists('server/routes') ? 'server/routes' :
    exists('routes')        ? 'routes'        : null;

  // Frontend
  const hasReact  = exists('client') || exists('src/App.tsx') || exists('src/App.jsx');
  const clientDir = exists('client') ? 'client' : '.';
  const hasTsc    = exists(`${clientDir}/tsconfig.json`) || exists('tsconfig.json');
  const hasVite   = exists(`${clientDir}/vite.config.ts`) || exists(`${clientDir}/vite.config.js`);

  // Database
  const hasPostgres = (pkg.dependencies || {})['pg'] != null ||
                      (pkg.dependencies || {})['postgres'] != null;

  // Playwright already installed?
  const hasPlaywright = exists('node_modules/.bin/playwright') ||
                        exists('node_modules/@playwright');

  // Staging URL — try Railway naming convention
  const projectName = pkg.name || path.basename(targetDir);
  const stagingUrl  = `https://${projectName}-staging.up.railway.app`;

  return {
    projectName,
    serverEntry,
    routeMountFile,
    routesDir,
    hasReact,
    clientDir,
    hasTsc,
    hasVite,
    hasPostgres,
    hasPlaywright,
    stagingUrl,
    pkg,
  };
}

// ─── GENERATORS ──────────────────────────────────────────────────────────────

function genQaTest(cfg) {
  const tpl = read('templates/qa_test.js');
  write('qa_test.js', apply(tpl, {
    PROJECT_NAME:     cfg.projectName,
    SERVER_ENTRY:     cfg.serverEntry,
    ROUTE_MOUNT_FILE: cfg.routeMountFile,
    ROUTES_DIR:       cfg.routesDir || 'server/routes',
    CLIENT_DIR:       cfg.clientDir,
    HAS_REACT:        String(cfg.hasReact),
  }));
}

function genArchSanity(cfg) {
  const tpl = read('templates/arch-sanity.js');
  write('tests/arch/arch-sanity.js', apply(tpl, {
    PROJECT_NAME:     cfg.projectName,
    SERVER_ENTRY:     cfg.serverEntry,
    ROUTE_MOUNT_FILE: cfg.routeMountFile,
    ROUTES_DIR:       cfg.routesDir || 'server/routes',
  }));
}

function genMutationWatchdog(cfg) {
  const tpl = read('templates/mutation-watchdog.js');
  write('tests/mutation/mutation-watchdog.js', apply(tpl, {
    PROJECT_NAME: cfg.projectName,
    QA_TEST_FILE: 'qa_test.js',
  }));
}

function genApiContracts(cfg) {
  const tpl = read('templates/api-contracts.spec.ts');
  write('tests/e2e/api-contracts.spec.ts', apply(tpl, {
    PROJECT_NAME: cfg.projectName,
    STAGING_URL:  cfg.stagingUrl,
  }));
}

function genCi(cfg) {
  const tpl = read('templates/ci.yml');
  write('.github/workflows/ci.yml', apply(tpl, {
    PROJECT_NAME: cfg.projectName,
    HAS_REACT:    String(cfg.hasReact),
    CLIENT_DIR:   cfg.clientDir,
    HAS_TSC:      String(cfg.hasTsc),
    HAS_VITE:     String(cfg.hasVite),
  }));
}

function genPlaywrightConfig(cfg) {
  if (exists('playwright.config.ts') || exists('playwright.config.js')) {
    console.log('  ⏭  playwright.config already exists, skipping');
    return;
  }
  const tpl = read('templates/playwright.config.ts');
  write('playwright.config.ts', apply(tpl, {
    STAGING_URL: cfg.stagingUrl,
  }));
}

function genVarshylConfig(cfg) {
  if (exists('varshyl-qa.config.js')) {
    console.log('  ⏭  varshyl-qa.config.js already exists, skipping');
    return;
  }
  const tpl = read('templates/varshyl-qa.config.js');
  write('varshyl-qa.config.js', apply(tpl, {
    PROJECT_NAME:     cfg.projectName,
    SERVER_ENTRY:     cfg.serverEntry,
    ROUTE_MOUNT_FILE: cfg.routeMountFile,
    STAGING_URL:      cfg.stagingUrl,
    CLIENT_DIR:       cfg.clientDir,
    HAS_REACT:        String(cfg.hasReact),
  }));
}

function genTestSovCsv() {
  if (exists('tests/e2e/test-sov.csv')) return;
  write('tests/e2e/test-sov.csv',
    'Item,Description,Amount\n' +
    '1,Mobilization,10000\n' +
    '2,Foundation Work,20000\n' +
    '3,Framing,15000\n' +
    '4,Mechanical,12000\n' +
    '5,Electrical,8000\n'
  );
}

// ─── MAIN ────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n🏗  Varshyl QA Scaffold\n');
  console.log(`Target: ${targetDir}`);
  if (dryRun) console.log('Mode:   DRY RUN (no files written)\n');
  console.log('');

  // Detect project
  const cfg = detect();
  console.log(`Project:      ${cfg.projectName}`);
  console.log(`Server entry: ${cfg.serverEntry}`);
  console.log(`Route mount:  ${cfg.routeMountFile}`);
  console.log(`React:        ${cfg.hasReact} (${cfg.clientDir})`);
  console.log(`PostgreSQL:   ${cfg.hasPostgres}`);
  console.log(`Staging URL:  ${cfg.stagingUrl}`);
  console.log('');
  console.log('Generating files...');

  // Generate all 7 layers
  genQaTest(cfg);           // Layer 2
  genArchSanity(cfg);       // Layer 1
  genMutationWatchdog(cfg); // Layer 3
  genApiContracts(cfg);     // Layer 7c
  genCi(cfg);               // GitHub Actions (all layers)
  genPlaywrightConfig(cfg); // Playwright config
  genVarshylConfig(cfg);    // Project config file
  genTestSovCsv();          // Test data

  // Install playwright if needed
  if (!cfg.hasPlaywright && !dryRun) {
    console.log('\n📦 Installing Playwright...');
    try {
      execSync('npm install --save-dev @playwright/test', { cwd: targetDir, stdio: 'inherit' });
      execSync('npx playwright install chromium --with-deps', { cwd: targetDir, stdio: 'inherit' });
    } catch (e) {
      console.log('  ⚠️  Playwright install failed — run manually: npm install --save-dev @playwright/test');
    }
  }

  console.log('\n✅ QA Scaffold installed!\n');
  console.log('Next steps:');
  console.log('  1. Edit varshyl-qa.config.js to add your critical formulas');
  console.log('  2. Set GitHub secrets: TEST_EMAIL, TEST_PASSWORD, STAGING_URL');
  console.log('  3. Run: node qa_test.js');
  console.log('  4. Run: node tests/arch/arch-sanity.js');
  console.log('  5. Run: node tests/mutation/mutation-watchdog.js');
  console.log('');
  console.log('Full 7-layer run:');
  console.log('  node qa_test.js && node tests/arch/arch-sanity.js && node tests/mutation/mutation-watchdog.js');
  if (cfg.hasTsc)  console.log(`  cd ${cfg.clientDir} && npx tsc --noEmit && cd ..`);
  if (cfg.hasVite) console.log(`  cd ${cfg.clientDir} && npm run build && cd ..`);
  console.log(`  TEST_BASE_URL=${cfg.stagingUrl} npx playwright test tests/e2e/ --reporter=list`);
  console.log('');
}

main().catch(err => { console.error(err); process.exit(1); });
