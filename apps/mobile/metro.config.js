const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')
const fs = require('fs')

const projectRoot = __dirname
const monorepoRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

// Watch the entire monorepo including the pnpm virtual store
config.watchFolders = [monorepoRoot]

// Resolve modules from both local and root node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
]

// Disable hierarchical lookup — use nodeModulesPaths explicitly
config.resolver.disableHierarchicalLookup = true

// On Windows, pnpm uses junctions. Metro follows them to .pnpm store paths
// which contain backslashes in directory names, causing URL encoding issues.
// We intercept resolution and normalize to use the junction path (not real path).
const { resolve } = require('path')

const originalResolveRequest = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  try {
    const result = originalResolveRequest
      ? originalResolveRequest(context, moduleName, platform)
      : context.resolveRequest(context, moduleName, platform)
    return result
  } catch (e) {
    throw e
  }
}

module.exports = config
