import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir:'./tests', timeout:180000, use:{ launchOptions:{ executablePath:'/opt/hatch/bin/hatch-chromium-sandbox', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files'] } } })
