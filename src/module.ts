import { cpSync, existsSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import {
  addComponentsDir,
  addImportsDir,
  addLayout,
  addPlugin,
  addRouteMiddleware,
  addServerImportsDir,
  createResolver,
  defineNuxtModule,
} from '@nuxt/kit'
import { defu } from 'defu'
import copyJsonFile from './utils/copyJsonFile.js'
import createTsConfigFile from './utils/createTsConfigFile.js'
import getComponentPaths from './utils/getComponentPaths.js'
import getPages from './utils/getPages.js'

export interface ModuleOptions {
  layers?: string[]
  anthropicApiKey?: string
}

const LANGS = ['km', 'en', 'zh'] as const

const isRuntimeScript = (file: string) =>
  /\.[cm]?[jt]s$/.test(file) && !/\.d\.[cm]?ts$/.test(file)

const NODE_ONLY_UTILS =
  /\/utils\/(?:copyJsonFile|createTsConfigFile|getComponentPaths|getPages)\.[cm]?[jt]s$/

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'webapp-nuxt-module',
    configKey: 'webappModule',
    compatibility: { nuxt: '>=4.0.0' },
  },

  defaults: {
    layers: [],
    anthropicApiKey: '',
  },

  moduleDependencies: {
    '@nuxt/ui': { version: '^4.8.2' },
    '@nuxt/icon': {},
    '@nuxt/content': {},
    '@nuxtjs/i18n': {},
    '@pinia/nuxt': {},
    '@vueuse/nuxt': { version: '>=14.0.0' },
    'nuxt-swiper': {},
  },

  setup(options, nuxt) {
    const { resolve } = createResolver(import.meta.url)
    const runtimeDir = resolve('./runtime')
    const appDir = resolve('./runtime/app')
    const serverDir = resolve('./runtime/server')
    const layers = options.layers ?? []

    nuxt.options.build.transpile.push(runtimeDir)

    // IDE / Ctrl+click
    nuxt.options.alias = defu(nuxt.options.alias, {
      '#angkorx': appDir,
      '#angkorx-server': serverDir,
      '#angkorx-runtime': runtimeDir,
    })

    nuxt.options.typescript = defu(nuxt.options.typescript, {
      tsConfig: {
        compilerOptions: {
          paths: {
            '#angkorx': [appDir],
            '#angkorx/*': [join(appDir, '*')],
            '#angkorx-server': [serverDir],
            '#angkorx-server/*': [join(serverDir, '*')],
            '#angkorx-runtime': [runtimeDir],
            '#angkorx-runtime/*': [join(runtimeDir, '*')],
          },
        },
        include: [join(appDir, '**/*'), join(serverDir, '**/*')],
      },
    })

    nuxt.hook('prepare:types', ({ tsConfig }) => {
      tsConfig.compilerOptions ??= {}
      tsConfig.compilerOptions.paths ??= {}
      Object.assign(tsConfig.compilerOptions.paths, {
        '#angkorx': [appDir],
        '#angkorx/*': [join(appDir, '*')],
        '#angkorx-server': [serverDir],
        '#angkorx-server/*': [join(serverDir, '*')],
        '#angkorx-runtime': [runtimeDir],
        '#angkorx-runtime/*': [join(runtimeDir, '*')],
      })
      tsConfig.include ??= []
      for (const pattern of [join(appDir, '**/*'), join(serverDir, '**/*')]) {
        if (!tsConfig.include.includes(pattern)) tsConfig.include.push(pattern)
      }
    })

    // Styles
    for (const file of ['tailwind.css', 'global.scss', 'date.scss']) {
      nuxt.options.css.push(join(appDir, 'assets', 'styles', file))
    }

    // Components — same recursive folders as host getComponentPaths, absolute for the module
    const componentEntries = getComponentPaths({
      baseDir: join(appDir, 'components'),
      // no aliasRoot → absolute paths for addComponentsDir
    })
    for (const entry of componentEntries) {
      addComponentsDir({
        path: entry.path,
        extensions: entry.extensions,
        pathPrefix: entry.pathPrefix,
        watch: true,
      })
    }

    // Auto-import functions / composables / stores (no manual import)
    addImportsDir([
      join(appDir, 'utils'),
      join(appDir, 'composables'),
      join(appDir, 'stores'),
    ])
    addServerImportsDir(join(serverDir, 'utils'))

    nuxt.hook('imports:extend', (imports) => {
      for (let i = imports.length - 1; i >= 0; i--) {
        if (NODE_ONLY_UTILS.test(imports[i]!.from.replace(/\\/g, '/'))) {
          imports.splice(i, 1)
        }
      }
    })

    // Public assets
    const publicDir = join(runtimeDir, 'public')
    if (existsSync(publicDir)) {
      nuxt.hook('nitro:config', (nitroConfig) => {
        const nitro = nitroConfig as {
          publicAssets?: { dir: string, baseURL?: string }[]
        }
        nitro.publicAssets ||= []
        nitro.publicAssets.push({ dir: publicDir, baseURL: '/' })
      })
    }

    // Plugins / middleware / layouts
    const listFiles = (dir: string, test: (f: string) => boolean) =>
      existsSync(dir) ? readdirSync(dir).filter(test) : []

    for (const file of listFiles(join(appDir, 'plugins'), isRuntimeScript)) {
      addPlugin(join(appDir, 'plugins', file))
    }
    for (const file of listFiles(join(appDir, 'middlewares'), isRuntimeScript)) {
      addRouteMiddleware({
        name: basename(file).replace(/\.[cm]?[jt]s$/, ''),
        path: join(appDir, 'middlewares', file),
        global: false,
      })
    }
    for (const file of listFiles(join(appDir, 'layouts'), f => f.endsWith('.vue'))) {
      addLayout(join(appDir, 'layouts', file), file.replace(/\.vue$/, ''))
    }

    // Fonts
    nuxt.hook('build:before', () => {
      const from = join(appDir, 'assets', 'fonts')
      if (existsSync(from)) {
        cpSync(from, join(nuxt.options.rootDir, 'assets', 'fonts'), {
          recursive: true,
          force: true,
        })
      }
    })

    // i18n merge
    const rootDir = nuxt.options.rootDir
    const i18nConfig = (nuxt.options as {
      i18n?: { restructureDir?: string, langDir?: string }
    }).i18n
    const localesDir = join(
      rootDir,
      i18nConfig?.restructureDir ?? 'i18n',
      i18nConfig?.langDir ?? 'locales',
    )
    for (const lang of LANGS) {
      const inputPaths = [
        join(appDir, 'assets', 'lang', `${lang}.json`),
        join(rootDir, 'assets', 'lang', `${lang}.json`),
        join(rootDir, 'app', 'assets', 'lang', `${lang}.json`),
      ].filter(existsSync)

      copyJsonFile({
        inputPaths,
        outputPath: join(localesDir, `${lang}.json`),
        deep: false,
      })
    }

    createTsConfigFile(layers)

    nuxt.hook('nitro:config', (nitroConfig) => {
      if (nitroConfig.prerender?.routes) {
        const pages = ['pages', ...layers.map(l => `../${l}/pages`)]
        nitroConfig.prerender.routes.push(
          '/km',
          ...getPages(pages).map((r: string) => `/km/${r}`),
        )
      }
    })
  },
})