// Finds the newest crash on this computer: the folder you are in, the normal launcher, and the popular ones.
import { readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const ls = d => { try { return readdirSync(d) } catch { return [] } }
const time = f => { try { const s = statSync(f); return s.isFile() ? s.mtimeMs : 0 } catch { return 0 } }

/** Folders that hold one game each. `inside` means every folder in it is a game. */
export function places({ home = homedir(), platform = process.platform, env = process.env, cwd = process.cwd() } = {}) {
  const one = [cwd], many = [], h = (...p) => join(home, ...p)
  if (platform === 'win32') {
    const roam = env.APPDATA || h('AppData', 'Roaming')
    one.push(join(roam, '.minecraft'))
    for (const p of ['PrismLauncher/instances', 'PolyMC/instances', 'ModrinthApp/profiles', 'com.modrinth.theseus/profiles', 'ATLauncher/instances', 'gdlauncher_next/instances', 'gdlauncher_carbon/data/instances', '.technic/modpacks']) many.push(join(roam, ...p.split('/')))
    many.push(h('curseforge', 'minecraft', 'Instances'), h('Documents', 'curseforge', 'minecraft', 'Instances'))
  } else if (platform === 'darwin') {
    const lib = h('Library', 'Application Support')
    one.push(join(lib, 'minecraft'))
    for (const p of ['PrismLauncher/instances', 'PolyMC/instances', 'ModrinthApp/profiles', 'com.modrinth.theseus/profiles', 'ATLauncher/instances', 'gdlauncher_next/instances', 'gdlauncher_carbon/data/instances', 'technic/modpacks']) many.push(join(lib, ...p.split('/')))
    many.push(h('Documents', 'curseforge', 'minecraft', 'Instances'), h('curseforge', 'minecraft', 'Instances'))
  } else {
    const share = env.XDG_DATA_HOME || h('.local', 'share')
    one.push(h('.minecraft'), h('.var', 'app', 'com.mojang.Minecraft', '.minecraft'))
    for (const p of ['PrismLauncher/instances', 'PolyMC/instances', 'multimc/instances', 'ModrinthApp/profiles', 'com.modrinth.theseus/profiles', 'atlauncher/instances', 'gdlauncher_carbon/data/instances']) many.push(join(share, ...p.split('/')))
    many.push(h('.var', 'app', 'org.prismlauncher.PrismLauncher', 'data', 'PrismLauncher', 'instances'), h('.var', 'app', 'com.modrinth.ModrinthApp', 'data', 'ModrinthApp', 'profiles'), h('.config', 'gdlauncher_next', 'instances'), h('.technic', 'modpacks'), h('Documents', 'curseforge', 'minecraft', 'Instances'))
  }
  // Prism and MultiMC keep the game one folder deeper
  return [...one, ...many.flatMap(m => ls(m).flatMap(n => [join(m, n), join(m, n, '.minecraft'), join(m, n, 'minecraft'), join(m, n, 'instance')]))]
}

/** The newest crash report, Java crash file or log. A report beats the log of the same evening's session. */
export function newest(options) {
  let best = null
  for (const dir of new Set(places(options))) {
    const reports = [...ls(join(dir, 'crash-reports')).filter(n => /\.txt$/i.test(n)).map(n => join(dir, 'crash-reports', n)), ...ls(dir).filter(n => /^hs_err_pid\d+\.log$/i.test(n)).map(n => join(dir, n))]
    const log = join(dir, 'logs', 'latest.log'), logged = time(log)
    let report = null; for (const f of reports) { const t = time(f); if (t && (!report || t > report.t)) report = { f, t } }
    const mine = report && report.t > logged - 10 * 60_000 ? report : logged ? { f: log, t: logged } : report
    if (mine && (!best || mine.t > best.t)) best = mine
  }
  return best && best.f
}
