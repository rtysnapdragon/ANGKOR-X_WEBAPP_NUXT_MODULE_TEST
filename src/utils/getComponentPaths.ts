import fs from 'node:fs'
import path from 'node:path'

export interface ComponentPathEntry {
  path: string
  extensions: string[]
  pathPrefix: boolean
}

export interface GetComponentPathsOptions {
  /** Absolute path to the components root. Default: `<cwd>/app/components` (host). */
  baseDir?: string
  /**
   * If set, paths are emitted as `~/...` relative to this directory (host style).
   * If omitted, absolute paths are returned (required for addComponentsDir in a module).
   */
  aliasRoot?: string
}

export default function getComponentPaths(
  options: GetComponentPathsOptions = {},
): ComponentPathEntry[] {
  const baseDir = options.baseDir
    ?? path.resolve(process.cwd(), 'app/components')

  const toPath = (absoluteDir: string) => {
    if (!options.aliasRoot) return absoluteDir
    const rel = path.relative(options.aliasRoot, absoluteDir).replace(/\\/g, '/')
    return `~/${rel}`
  }

  const components: ComponentPathEntry[] = [
    {
      path: toPath(baseDir),
      extensions: ['vue'],
      pathPrefix: false,
    },
  ]

  for (const folder of getAllFolderPaths(baseDir)) {
    components.push({
      path: toPath(folder),
      extensions: ['vue'],
      pathPrefix: false,
    })
  }

  return components
}

function getAllFolderPaths(dir: string): string[] {
  const results: string[] = []
  if (!fs.existsSync(dir)) return results

  for (const item of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, item)
    if (!fs.statSync(fullPath).isDirectory()) continue
    results.push(fullPath)
    results.push(...getAllFolderPaths(fullPath))
  }
  return results
}



// import getComponentPaths from '../NUXT_MODULES/ANGKOR-X_WEBAPP_NUXT_MODULE/src/utils/getComponentPaths'

// // in defineNuxtConfig — only if you still want host app/components registered this way:
// components: getComponentPaths({
//   baseDir: resolve(process.cwd(), 'app/components'),
//   aliasRoot: resolve(process.cwd(), 'app'),
// }),