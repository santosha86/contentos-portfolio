#!/usr/bin/env node

/**
 * ContentOS Test Pipeline Runner
 *
 * This script runs all tests (unit, API, E2E) and generates comprehensive reports.
 * It stores results in ./test-results for future reference.
 *
 * Usage:
 *   npm run test:pipeline
 *   node scripts/run-tests.js [options]
 *
 * Options:
 *   --unit-only     Run only unit tests
 *   --api-only      Run only API tests
 *   --e2e-only      Run only E2E tests
 *   --skip-e2e      Skip E2E tests
 *   --verbose       Show detailed output
 */

const { spawn, execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

// Configuration
const CONFIG = {
  testResultsDir: './test-results',
  unitResultsDir: './test-results/unit',
  e2eResultsDir: './test-results/e2e',
  coverageDir: './test-results/coverage',
  summaryFile: './test-results/test-summary.json',
}

// Parse command line arguments
const args = process.argv.slice(2)
const options = {
  unitOnly: args.includes('--unit-only'),
  apiOnly: args.includes('--api-only'),
  e2eOnly: args.includes('--e2e-only'),
  skipE2e: args.includes('--skip-e2e'),
  verbose: args.includes('--verbose'),
}

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
}

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`)
}

function logSection(title) {
  console.log('')
  log('='.repeat(60), colors.cyan)
  log(`  ${title}`, colors.bright + colors.cyan)
  log('='.repeat(60), colors.cyan)
  console.log('')
}

function ensureDirectories() {
  const dirs = [
    CONFIG.testResultsDir,
    CONFIG.unitResultsDir,
    CONFIG.e2eResultsDir,
    CONFIG.coverageDir,
    `${CONFIG.e2eResultsDir}/screenshots`,
    `${CONFIG.e2eResultsDir}/html-report`,
  ]

  dirs.forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
  })
}

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now()
    const proc = spawn(command, args, {
      stdio: options.verbose ? 'inherit' : 'pipe',
      shell: true,
      cwd: process.cwd(),
    })

    let stdout = ''
    let stderr = ''

    if (!options.verbose) {
      proc.stdout?.on('data', (data) => {
        stdout += data.toString()
      })
      proc.stderr?.on('data', (data) => {
        stderr += data.toString()
      })
    }

    proc.on('close', (code) => {
      const duration = Date.now() - startTime
      resolve({
        code,
        stdout,
        stderr,
        duration,
        success: code === 0,
      })
    })

    proc.on('error', (error) => {
      reject(error)
    })
  })
}

async function runUnitTests() {
  logSection('Running Unit Tests')

  const result = await runCommand('npm', ['run', 'test:ci'], {
    verbose: options.verbose,
  })

  if (result.success) {
    log('✓ Unit tests passed', colors.green)
  } else {
    log('✗ Unit tests failed', colors.red)
  }

  return {
    type: 'unit',
    success: result.success,
    duration: result.duration,
    output: result.stdout + result.stderr,
  }
}

async function runApiTests() {
  logSection('Running API Tests')

  const result = await runCommand('npm', ['run', 'test:api'], {
    verbose: options.verbose,
  })

  if (result.success) {
    log('✓ API tests passed', colors.green)
  } else {
    log('✗ API tests failed', colors.red)
  }

  return {
    type: 'api',
    success: result.success,
    duration: result.duration,
    output: result.stdout + result.stderr,
  }
}

async function runE2eTests() {
  logSection('Running E2E Tests')

  const result = await runCommand('npm', ['run', 'test:e2e'], {
    verbose: options.verbose,
  })

  if (result.success) {
    log('✓ E2E tests passed', colors.green)
  } else {
    log('✗ E2E tests failed', colors.red)
  }

  return {
    type: 'e2e',
    success: result.success,
    duration: result.duration,
    output: result.stdout + result.stderr,
  }
}

function generateSummary(results) {
  const summary = {
    timestamp: new Date().toISOString(),
    totalDuration: results.reduce((acc, r) => acc + r.duration, 0),
    overallSuccess: results.every((r) => r.success),
    results: results.map((r) => ({
      type: r.type,
      success: r.success,
      duration: r.duration,
      durationFormatted: `${(r.duration / 1000).toFixed(2)}s`,
    })),
  }

  fs.writeFileSync(CONFIG.summaryFile, JSON.stringify(summary, null, 2))

  return summary
}

function printSummary(summary) {
  logSection('Test Summary')

  console.log(`Timestamp: ${summary.timestamp}`)
  console.log(`Total Duration: ${(summary.totalDuration / 1000).toFixed(2)}s`)
  console.log('')

  summary.results.forEach((result) => {
    const status = result.success
      ? `${colors.green}✓ PASSED${colors.reset}`
      : `${colors.red}✗ FAILED${colors.reset}`
    console.log(`  ${result.type.toUpperCase().padEnd(10)} ${status} (${result.durationFormatted})`)
  })

  console.log('')

  if (summary.overallSuccess) {
    log('All tests passed! ✓', colors.green + colors.bright)
  } else {
    log('Some tests failed! ✗', colors.red + colors.bright)
  }

  console.log('')
  log('Test Results Location:', colors.cyan)
  console.log(`  Unit Test Report:     ${CONFIG.unitResultsDir}/report.html`)
  console.log(`  Coverage Report:      ${CONFIG.coverageDir}/lcov-report/index.html`)
  console.log(`  E2E Test Report:      ${CONFIG.e2eResultsDir}/html-report/index.html`)
  console.log(`  Test Summary JSON:    ${CONFIG.summaryFile}`)
  console.log('')
}

async function main() {
  log('\n🧪 ContentOS Test Pipeline\n', colors.bright + colors.blue)

  ensureDirectories()

  const results = []

  try {
    if (options.unitOnly) {
      results.push(await runUnitTests())
    } else if (options.apiOnly) {
      results.push(await runApiTests())
    } else if (options.e2eOnly) {
      results.push(await runE2eTests())
    } else {
      // Run all tests
      results.push(await runUnitTests())

      if (!options.skipE2e) {
        results.push(await runE2eTests())
      }
    }

    const summary = generateSummary(results)
    printSummary(summary)

    // Exit with appropriate code
    process.exit(summary.overallSuccess ? 0 : 1)
  } catch (error) {
    log(`\nError running tests: ${error.message}`, colors.red)
    process.exit(1)
  }
}

main()
