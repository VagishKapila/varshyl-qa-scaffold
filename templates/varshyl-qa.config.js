/**
 * varshyl-qa.config.js — {{PROJECT_NAME}}
 * ─────────────────────────────────────────
 * Project-specific QA configuration.
 * This file is the bridge between the generic scaffold and YOUR product.
 *
 * Edit sections marked with ← EDIT THIS.
 */
'use strict';
const fs = require('fs');

module.exports = {
  // ── Identity ────────────────────────────────────────────────────────────────
  projectName:     '{{PROJECT_NAME}}',                   // ← EDIT THIS if wrong
  serverEntry:     '{{SERVER_ENTRY}}',                   // entry point Node loads
  routeMountFile:  '{{ROUTE_MOUNT_FILE}}',               // where app.use('/api/...') lives
  stagingUrl:      '{{STAGING_URL}}',                    // ← EDIT THIS
  hasReact:        {{HAS_REACT}},
  clientDir:       '{{CLIENT_DIR}}',

  // ── Critical Formulas ────────────────────────────────────────────────────────
  // Patterns that MUST exist in specific files.
  // If a regex doesn't match in the given file, qa_test.js and arch-sanity.js FAIL.
  // Add one entry per critical business-logic formula.
  //
  // Example (construction-ai-billing):
  //   { file: 'server/routes/payApps.js',
  //     pattern: "filter\\(c=>c\\.status!=='void'",
  //     label:   'payApps.js: CO void filter present',
  //     minCount: 3 }
  //
  criticalFormulas: [
    // ← ADD YOUR FORMULAS HERE
    // { file: 'server/routes/yourRoutes.js', pattern: 'yourPattern', label: 'Description', minCount: 1 },
  ],

  // ── Mutations ────────────────────────────────────────────────────────────────
  // Each mutation temporarily breaks a formula, runs qa_test.js, verifies it's caught.
  // If qa_test.js doesn't catch it → you have a blind spot → add a check.
  //
  // find:    regex to locate the formula
  // replace: broken version to substitute
  // expectQaToFail: true = qa_test.js should FAIL when this mutation is in place
  //
  mutations: [
    // ← ADD YOUR MUTATIONS HERE
    // {
    //   label:   'Void filter removed from payApps route',
    //   file:    'server/routes/payApps.js',
    //   find:    /filter\(c=>c\.status!=='void'&&c\.status!=='voided'\)/,
    //   replace: 'filter(c=>true)',
    //   expectQaToFail: true,
    // },
  ],

  // ── Extra Static Checks ──────────────────────────────────────────────────────
  // Additional checks beyond the built-in ones.
  // Each check: { label, test: () => boolean, hint }
  //
  checks: [
    // ← ADD PROJECT-SPECIFIC CHECKS HERE
    // {
    //   label: 'Logo file is under 100KB',
    //   test:  () => {
    //     try { return fs.statSync('public/varshyl-logo.png').size < 100_000; }
    //     catch (_) { return true; }
    //   },
    //   hint: 'Compress with: python3 -c "from PIL import Image; ..."',
    // },
  ],
};
