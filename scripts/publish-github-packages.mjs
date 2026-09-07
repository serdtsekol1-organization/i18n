import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const allowedAccess = new Set(['restricted', 'public'])

function main() {
  const githubRepo = process.env.GITHUB_REPOSITORY
  if (!githubRepo || !githubRepo.includes('/')) {
    throw new Error('GITHUB_REPOSITORY is required (e.g. serdtsekol1-organization/i18n)')
  }

  const [owner, repo] = githubRepo.split('/')
  const access = process.env.GITHUB_PACKAGES_ACCESS || 'restricted'
  const distTag = process.env.GITHUB_PACKAGES_TAG || 'latest'

  if (!allowedAccess.has(access)) {
    throw new Error(`Invalid GITHUB_PACKAGES_ACCESS "${access}". Use "restricted" or "public".`)
  }

  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(distTag)) {
    throw new Error(`Invalid GITHUB_PACKAGES_TAG "${distTag}".`)
  }

  const pkgPath = resolve(process.cwd(), 'package.json')
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))

  pkg.name = `@${owner}/${repo}`
  pkg.repository = {
    type: 'git',
    url: `git+https://github.com/${githubRepo}.git`
  }
  pkg.homepage = `https://github.com/${githubRepo}`
  pkg.bugs = { url: `https://github.com/${githubRepo}/issues` }
  pkg.publishConfig = {
    registry: 'https://npm.pkg.github.com',
    access
  }

  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)

  console.log(`Publishing ${pkg.name}@${pkg.version} to GitHub Packages (tag=${distTag}, access=${access})`)
  execSync(`pnpm publish --no-git-checks --tag ${distTag} --access ${access}`, { stdio: 'inherit' })
}

main()
