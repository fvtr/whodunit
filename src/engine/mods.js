// Who is who: how a line of Java becomes the name of a mod.

export const flat = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

/** Code that belongs to the game, to Java or to the loader. It is never the mod to blame. */
const PLATFORM = /^(java|javax|jdk|sun|com\.sun|kotlin|kotlinx|scala|groovy|net\.minecraft|com\.mojang|net\.minecraftforge|net\.neoforged|cpw\.mods|net\.fabricmc|org\.quiltmc|org\.spongepowered|com\.llamalad7|org\.lwjgl|io\.netty|com\.google|it\.unimi|org\.joml|org\.apache|org\.slf4j|oshi|org\.prismlauncher|org\.multimc|com\.modrinth|paulscode|gnu\.trove|joptsimple|org\.objectweb|com\.ibm\.icu|com\.electronwill|org\.codehaus|net\.jodah|org\.openjdk|com\.jcraft|org\.jetbrains|org\.intellij|com\.sun|com\.typesafe|org\.yaml|com\.fasterxml|okhttp3|okio|reactor|io\.github\.zekerzhayard\.forgewrapper|LZMA|ibxm|customskinloader\.fake|GradleStart|org\.gradle|com\.oracle|graal|org\.graalvm|net\.lenni0451\.reflect|gg\.essential\.loader|cc\.polyfrost\.oneconfigwrapper|cc\.polyfrost\.oneconfig\.loader|io\.github\.kosmx\.bendylib|com\.github\.benmanes|com\.jcabi|org\.reflections|org\.ow2|net\.covers1624\.quack|dev\.falsehonesty\.asmhelper|com\.gtnewhorizons\.retrofuturabootstrap|com\.cleanroommc\.(?:cleanmix|bouncepad)|top\.outlands|io\.izzel\.arclight|org\.bukkit|org\.spigotmc|co\.aikar|io\.papermc|com\.destroystokyo|org\.purpurmc|gg\.pufferfish|com\.velocitypowered|net\.md_5|net\.kyori)(\.|$)/

/** Libraries: they stand in the middle of a crash, but whoever called them did it. */
const LIB = new Set(['architectury', 'fabricapi', 'geckolib', 'catnip', 'ponder', 'portinglib', 'clothconfig', 'kotlinforforge', 'fabriclanguagekotlin', 'curios', 'trinkets', 'balm', 'moonlight', 'puzzleslib', 'forgeconfigapiport', 'placeholderapi', 'textplaceholderapi', 'yetanotherconfiglibv3', 'yacl', 'midnightlib', 'cardinalcomponents', 'cca', 'owolib', 'owo', 'resourcefullib', 'resourcefulconfig', 'bookshelf', 'citadel', 'libipn', 'collective', 'supermartijn642corelib', 'supermartijn642configlib', 'creativecore', 'mixinbooter', 'ccl', 'codechickenlib', 'cofhcore', 'placebo', 'autoreglib', 'zeta', 'flywheel', 'registrate', 'orbit', 'playeranimator', 'playeranim', 'satin', 'veil', 'lodestone', 'fusion', 'connector', 'forgifiedfabricapi', 'kilt', 'terrablender', 'glitchcore', 'framework', 'oneconfig', 'essential', 'eventbus', 'rhino', 'bclib', 'jupiter', 'unilib', 'baublesapi', 'mantle', 'patchouli', 'lithostitched'])
/** Mods that stand around the work of others to measure or to catch it. They are in every stack trace and hardly ever the reason. */
const WATCH = new Set(['neruina', 'observable', 'spark', 'notenoughcrashes', 'crashassistant', 'vanillafix', 'modernfix'])
export const isWatcher = m => !!m && WATCH.has(flat(m.id))
export const isLibrary = m => !!m && (LIB.has(flat(m.id)) || LIB.has(flat(m.name)) || /^porting_lib|^cardinal-components|(^|[_-])(lib|library|core[_-]?lib)$/i.test(m.id || ''))

/** Packages that do not say the mod's name, with the id and the name people know. */
const PACKAGES = [
  ['optifine', 'optifine', 'OptiFine'], ['net.optifine', 'optifine', 'OptiFine'], ['shadersmod', 'optifine', 'OptiFine'], ['Config.', 'optifine', 'OptiFine'],
  ['net.caffeinemc.mods.sodium', 'sodium', 'Sodium'], ['me.jellysquid.mods.sodium', 'sodium', 'Sodium'], ['net.caffeinemc.mods.lithium', 'lithium', 'Lithium'], ['me.jellysquid.mods.lithium', 'lithium', 'Lithium'],
  ['org.embeddedt.embeddium', 'embeddium', 'Embeddium'], ['org.embeddedt.modernfix', 'modernfix', 'ModernFix'], ['org.embeddedt.vintagefix', 'vintagefix', 'VintageFix'],
  ['net.coderbot.iris', 'iris', 'Iris'], ['net.irisshaders', 'iris', 'Iris'], ['net.irisshaders.oculus', 'oculus', 'Oculus'],
  ['com.seibel.distanthorizons', 'distanthorizons', 'Distant Horizons'], ['loaderCommon', 'distanthorizons', 'Distant Horizons'],
  ['com.simibubi.create', 'create', 'Create'], ['com.jozufozu.flywheel', 'flywheel', 'Flywheel'], ['dev.engine_room.flywheel', 'flywheel', 'Flywheel'], ['net.createmod.catnip', 'catnip', 'Catnip'], ['net.createmod.ponder', 'ponder', 'Ponder'],
  ['foundry.veil', 'veil', 'Veil'], ['software.bernie.geckolib', 'geckolib', 'GeckoLib'], ['software.bernie.geckolib3', 'geckolib3', 'GeckoLib'], ['team.lodestar.lodestone', 'lodestone', 'Lodestone'],
  ['mezz.jei', 'jei', 'Just Enough Items'], ['codechicken.nei', 'notenoughitems', 'NotEnoughItems'], ['codechicken.lib', 'codechickenlib', 'CodeChicken Lib'], ['me.shedaniel.rei', 'roughlyenoughitems', 'Roughly Enough Items'], ['dev.emi.emi', 'emi', 'EMI'], ['dev.emi.trinkets', 'trinkets', 'Trinkets'],
  ['me.shedaniel.clothconfig2', 'cloth-config', 'Cloth Config'], ['me.shedaniel.autoconfig', 'cloth-config', 'Cloth Config'], ['dev.architectury', 'architectury', 'Architectury'], ['me.shedaniel.architectury', 'architectury', 'Architectury'],
  ['com.terraformersmc.modmenu', 'modmenu', 'Mod Menu'], ['eu.pb4.placeholders', 'placeholder-api', 'Text Placeholder API'], ['io.github.fabricators_of_create.porting_lib', 'porting_lib', 'Porting Lib'],
  ['appeng', 'ae2', 'Applied Energistics 2'], ['slimeknights.tconstruct', 'tconstruct', "Tinkers' Construct"], ['slimeknights.mantle', 'mantle', 'Mantle'], ['mcjty.theoneprobe', 'theoneprobe', 'The One Probe'], ['mcjty.rftools', 'rftools', 'RFTools'],
  ['blusunrize.immersiveengineering', 'immersiveengineering', 'Immersive Engineering'], ['xaero.map', 'xaeroworldmap', "Xaero's World Map"], ['xaero.common', 'xaerominimap', "Xaero's Minimap"], ['xaero.hud', 'xaerominimap', "Xaero's Minimap"], ['xaero.minimap', 'xaerominimap', "Xaero's Minimap"],
  ['vazkii.quark', 'quark', 'Quark'], ['org.violetmoon.quark', 'quark', 'Quark'], ['org.violetmoon.zeta', 'zeta', 'Zeta'], ['vazkii.botania', 'botania', 'Botania'], ['vazkii.patchouli', 'patchouli', 'Patchouli'],
  ['com.cobblemon.mod', 'cobblemon', 'Cobblemon'], ['com.pixelmonmod', 'pixelmon', 'Pixelmon'], ['com.alrex.parcool', 'parcool', 'ParCool'], ['yesman.epicfight', 'epicfight', 'Epic Fight'], ['com.tacz.guns', 'tacz', 'TaCZ'],
  ['at.hannibal2.skyhanni', 'skyhanni', 'SkyHanni'], ['io.github.moulberry.notenoughupdates', 'notenoughupdates', 'NotEnoughUpdates'], ['io.github.moulberry.moulconfig', 'moulconfig', 'MoulConfig'], ['gg.skytils', 'skytils', 'Skytils'], ['skytils.skytilsmod', 'skytils', 'Skytils'], ['de.hysky.skyblocker', 'skyblocker', 'Skyblocker'], ['me.odinclient', 'odin', 'Odin'],
  ['gg.essential', 'essential', 'Essential'], ['cc.polyfrost', 'oneconfig', 'OneConfig'], ['org.polyfrost', 'oneconfig', 'OneConfig'], ['club.sk1er.patcher', 'patcher', 'Patcher'], ['net.labymod', 'labymod', 'LabyMod'],
  ['com.replaymod', 'replaymod', 'ReplayMod'], ['com.moulberry.flashback', 'flashback', 'Flashback'], ['com.moulberry.axiom', 'axiom', 'Axiom'], ['meteordevelopment.meteorclient', 'meteor-client', 'Meteor Client'], ['meteordevelopment.orbit', 'orbit', 'Orbit'],
  ['dev.latvian.mods.kubejs', 'kubejs', 'KubeJS'], ['dev.latvian.kubejs', 'kubejs', 'KubeJS'], ['dev.latvian.mods.rhino', 'rhino', 'Rhino'], ['com.blamejared.crafttweaker', 'crafttweaker', 'CraftTweaker'], ['crafttweaker', 'crafttweaker', 'CraftTweaker'],
  ['com.sk89q.worldedit', 'worldedit', 'WorldEdit'], ['com.sk89q.worldguard', 'worldguard', 'WorldGuard'], ['de.maxhenkel.voicechat', 'voicechat', 'Simple Voice Chat'], ['com.ishland.c2me', 'c2me', 'C2ME'], ['ca.spottedleaf.moonrise', 'moonrise', 'Moonrise'], ['ca.spottedleaf.starlight', 'starlight', 'Starlight'],
  ['com.github.alexthe666.iceandfire', 'iceandfire', 'Ice and Fire'], ['com.github.alexthe666.citadel', 'citadel', 'Citadel'], ['com.github.alexthe666.alexsmobs', 'alexsmobs', "Alex's Mobs"], ['com.github.alexmodguy.alexscaves', 'alexscaves', "Alex's Caves"],
  ['com.gtnewhorizon.gtnhlib', 'gtnhlib', 'GTNHLib'], ['com.gtnewhorizons.angelica', 'angelica', 'Angelica'], ['gregtech', 'gregtech', 'GregTech'], ['com.gregtechceu.gtceu', 'gtceu', 'GregTech CEu Modern'], ['ic2', 'ic2', 'IndustrialCraft 2'], ['buildcraft', 'buildcraftcore', 'BuildCraft'], ['thaumcraft', 'thaumcraft', 'Thaumcraft'], ['crazypants.enderio', 'enderio', 'Ender IO'],
  ['net.mcreator', null, null], ['net.vulkanmod', 'vulkanmod', 'VulkanMod'], ['org.dimdev.vanillafix', 'vanillafix', 'VanillaFix'], ['net.diebuddies', 'physicsmod', 'Physics Mod'], ['dev.tr7zw', null, null], ['com.bergerkiller', null, null], ['net.montoyo.mcef', 'mcef', 'MCEF'], ['org.valkyrienskies', 'valkyrienskies', 'Valkyrien Skies'],
]
export const NAMES = Object.fromEntries([...PACKAGES.filter(p => p[1]).map(p => [flat(p[1]), p[2]]), ['fabricapi', 'Fabric API'], ['fabric', 'Fabric API'], ['kotlinforforge', 'Kotlin for Forge'], ['fabriclanguagekotlin', 'Fabric Language Kotlin'], ['clothconfig2', 'Cloth Config'], ['geckolib', 'GeckoLib'], ['rubidium', 'Rubidium'], ['magnesium', 'Magnesium'], ['oculus', 'Oculus'], ['indium', 'Indium'], ['curios', 'Curios API'], ['ferritecore', 'FerriteCore'], ['yetanotherconfiglibv3', 'YetAnotherConfigLib'], ['forgifiedfabricapi', 'Forgified Fabric API'], ['neoforge', 'NeoForge'], ['forge', 'Forge'], ['minecraft', 'Minecraft'], ['fabricloader', 'Fabric Loader'], ['java', 'Java']])

const TLD = new Set('com net org dev io me eu pl fr de it xyz team fun gg cc app co uk us ca ru se nl be ch at au nz jp cn kr br es pt fi no dk cz sk hu ro ua tv info biz club codes site online tech top ovh ink moe games studio software rocks plus one zone foundry gay cat art world land space in mc github gitlab codeberg'.split(' '))
const GENERIC = new Set('mod mods minecraft fabric forge neoforge quilt common client server shared mixin mixins core api impl implementation internal util utils utility init registry registries main platform loader content render renderer rendering screen gui entity entities item items block blocks tile tileentity tileentities world worldgen event events handler handlers network config compat integration asm coremod github gitlab addon addons project base lib lib library src java plugin plugins bukkit spigot paper example examplemod modid template dev mc tweaker launch loading classes'.split(' '))
/** Method names that Mixin writes into other people's classes: handler$abc000$create$tick. */
const INJECTED = /^md[0-9a-f]{4,}\$([a-z][a-z0-9_-]*)\$|(?:handler|redirect|modify|localvar|constant|args|wrapOperation|wrapWithCondition|wrapMethod|modifyExpressionValue|modifyReturnValue|modifyReceiver|inject)\$[a-z0-9]{3,}\$([a-z][a-z0-9_]{2,})\$/i
const PREFIXED = /^([a-zA-Z]\w{2,})\$[a-zA-Z]/
/** Folders that only stand directly under the name of a mod: in com.hbm.items.machine the mod is hbm, not machine. */
const INSIDE = new Set('common client server mixin mixins util utils utility init registry registries screen gui entity entities item items block blocks tile tileentity tileentities world worldgen event events handler handlers network config compat integration render renderer rendering asm'.split(' '))

export const titled = id => String(id || '').replace(/[_-]+/g, ' ').replace(/(^|\s)\w/g, c => c.toUpperCase()).replace(/([a-z])([A-Z][a-z])/g, '$1 $2').trim()
export const isPlatform = path => !path.includes('.') || PLATFORM.test(path) 

export class Mods {
  constructor(list) {
    this.list = list; this.complete = list.filter(m => !m.plugin).length >= 8; this.byId = new Map(); this.byFile = new Map(); this.memo = new Map(); this.said = new Map(); this.versions = new Map()
    for (const m of list) { if (!this.byId.has(flat(m.id))) this.byId.set(flat(m.id), m); if (m.file) this.byFile.set(flat(m.file), m) }
  }
  has(...ids) { for (const id of ids) { const m = this.byId.get(flat(id)); if (m) return m } return null }
  /** The log itself writes a nicer name next to an id, sometimes with the version: 'Moss Garden' (mossgarden) 1.2.0. */
  say(id, name, version) { const k = flat(id); if (k && name && !this.said.has(k)) this.said.set(k, name.trim()); if (k && version && !this.versions.has(k)) this.versions.set(k, version.slice(0, 80).replace(/[.,;:]+$/, '')) }
  /** A mod by its id, with everything the log knows about it. */
  id(id, how = 'named') {
    const clean = String(id || '').replace(/§./g, '').replace(/^['"\s]+|['"\s]+$/g, ''), k = flat(clean)
    if (!k || ['unknown', 'null', 'none', 'mod'].includes(k)) return null
    if (/\./.test(clean) && isPlatform(clean + '.x') || how === 'mixin' && GENERIC.has(k)) return null
    const m = this.byId.get(k) || this.list.find(x => flat(x.name) === k)
    return m ? { ...m, name: niceName(m.name && flat(m.name) !== k || !this.said.has(k) ? m : { ...m, name: this.said.get(k) }), how, by: 'list' } : { id: clean, name: NAMES[k] || this.said.get(k) || (/[A-Z ]/.test(clean) ? clean : titled(clean)), version: this.versions.get(k), how, by: how === 'mixin' || /\./.test(clean) ? 'guess' : 'said' }
  }
  file(name, how = 'file') {
    const f = String(name || '').replace(/§./g, '').split(/[\\/]/).pop().trim().slice(0, 200); if (!f) return null
    const m = this.byFile.get(flat(f)); if (m) return { ...m, name: niceName(m), file: f, how, by: 'list' }
    const id = f.replace(/\.jar.*$/i, '').replace(/[-_+ ]?(?:mc)?v?\d[\w.+-]*$/i, '').replace(/[-_](?:neo)?(?:forge|fabric|quilt|mc|universal|all)$/i, '').replace(/[-_](?:neo)?(?:forge|fabric|quilt)$/i, '') || f
    const known = this.byId.get(flat(id)); return known ? { ...known, name: niceName(known), file: f, how, by: 'list' } : { id: id.toLowerCase(), name: NAMES[flat(id)] || titled(id), file: f, how, by: 'jar' }
  }
  /** The mod of the list whose name is close to one of these words. */
  near(words) { return words.map(w => this.list.find(m => flat(w).length > 3 && (flat(m.id).includes(flat(w)) || flat(w).includes(flat(m.id)) && flat(m.id).length > 3))).find(Boolean) }
  /** A log that lists its mods knows them all. What is not on that list and has no file of its own is a library, or a word that only looks like a mod. */
  backed(m) { return m && this.complete && m.by === 'guess' ? null : m }
  /** "foo.mixins.json" or "mixins.foo.client.json" -> foo */
  mixin(config) {
    const parts = String(config).replace(/\.json5?$/i, '').split(/[.\-_/]/).filter(Boolean), whole = this.byId.get(flat(String(config).replace(/\.?mixins?\.?|\.json5?|\.?(common|client|server|main|refmap)\.?|[-_.]refmap/gi, '')))
    if (whole) return { ...whole, name: niceName(whole), how: 'mixin', by: 'list' }
    const id = String(config).replace(/\.json5?$/i, '').replace(/(^|[.\-_])mixins?(?=$|[.\-_])/gi, '$1').replace(/(^|[.\-_])(refmap|common|client|server|main|forge|fabric|neoforge|early|late|compat|init|core)(?=$|[.\-_])/gi, '$1').replace(/^[.\-_]+|[.\-_]+$/g, '').replace(/[.\-_]{2,}.*$/, '').split('.')[0]
    const m = this.id(id || parts[0], 'mixin'); if (m?.by !== 'guess') return m
    const near = this.near([id]); return near ? { ...near, name: niceName(near), how: 'mixin', by: 'list' } : this.backed(m)
  }
  /** Looks at all the code in the log once, to know which first names are a mod (com.probejs.ProbeJS) and which are a person (com.simibubi.create). */
  learn(paths) { this.whole = new Set(); for (const p of new Set(paths)) { if (isPlatform(p)) continue; const s = p.split('.'); let i = 0; while (i < s.length - 2 && TLD.has(s[i])) i++; if (i === s.length - 2 || INSIDE.has(s[i + 1])) this.whole.add(s[i]) } }
  /** The mod a stack frame belongs to, or null when it is the game, the loader or Java. */
  frame(f, all = []) {
    const method = f.method.replace(/^mixinextras\$bridge\$/, '').replace(/\$mixinextras\$(?:wrapped|bridge).*$/, ''), hit = method.match(INJECTED); let inj = hit?.[1] || hit?.[2]
    if (!inj) { inj = (method.match(PREFIXED) || [])[1]; if (inj && (/[A-Z]/.test(inj) && !this.byId.has(flat(inj)))) inj = null; if (inj && !isPlatform(f.path) && f.path.toLowerCase().split('.').includes(inj.toLowerCase())) inj = null } // a class that speaks to that mod, not code of that mod
    if (inj && !['lambda', 'access', 'mixinextras', 'fabric', 'neoforge', 'forge', 'md', 'handler', 'redirect', 'arclight', 'mohist', 'magma', 'ketting', 'youer', 'banner', 'catserver'].includes(inj.toLowerCase()) && !/^(fabric_|neoforge_)/.test(inj)) return { ...this.id(inj), how: /^(?:mixinextras\$bridge\$)?(?:wrapOperation|wrapMethod|redirect)\$|\$mixinextras\$/.test(f.method) || /^md[0-9a-f]+\$/.test(f.method) && isPlatform(f.path) ? 'around' : 'injected' }
    if (isPlatform(f.path)) return null
    const at = f.module.match(/([a-z][\w-]{0,80})@/); if (at && !['mcbootstrap', 'minecraft', 'neoforge', 'forge'].includes(flat(at[1]))) { const m = this.byId.get(flat(at[1])); if (m) return { ...m, name: niceName(m), how: 'frame', by: 'list' }; if (/^TRANSFORMER\//.test(f.module) && !/^(fml|mixin|jcplugin)/.test(at[1])) return this.id(at[1], 'frame') } // the loader writes the mod's id in front, also when there is no list of mods
    return this.package(f.path, f.jar, all)
  }
  package(path, jar, all = []) {
    const key = path + '|' + (jar || ''); if (this.memo.has(key)) return this.memo.get(key)
    let r = null
    const known = PACKAGES.filter(p => path.startsWith(p[0]) && (path.length === p[0].length || p[0].endsWith('.') || path[p[0].length] === '.')).sort((a, b) => b[0].length - a[0].length)[0]
    const segs = path.split('.').slice(0, -1), cls = path.split('.').at(-1)
    if (known?.[1]) { const m = this.byId.get(flat(known[1])); r = m ? { ...m, name: niceName(m), how: 'frame', by: 'list' } : { id: known[1], name: known[2], how: 'frame', by: 'table' } }
    if (!r && jar) { const m = this.byFile.get(flat(jar)); if (m) r = { ...m, name: niceName(m), how: 'frame', by: 'list' } }
    if (!r) for (const s of segs) { const m = !GENERIC.has(s) && !TLD.has(s) && this.byId.get(flat(s)); if (m && flat(m.id) !== 'minecraft') { r = { ...m, name: niceName(m), how: 'frame', by: 'list' }; break } }
    if (!r) {
      let rest = segs.slice(); if (rest[0] === 'fabric' || rest[0] === 'neoforge') rest = rest.slice(1)
      const tld = TLD.has(rest[0]); while (rest.length > 1 && TLD.has(rest[0])) rest.shift()
      const own = rest.filter(s => !GENERIC.has(s)), first = own[0] || ''
      // "subtick.QueueElement" stands next to "subtick.queues.X": then the first word is already the mod
      const flatRoot = !tld && all.some(f => f.path.startsWith(first + '.') && f.path.split('.').length === 2)
      let id = flatRoot || own.length < 2 || INSIDE.has(rest[rest.indexOf(first) + 1]) || this.whole?.has(first) ? first : own[1]
      const near = this.near([id, first])
      if (near) r = { ...near, name: niceName(near), how: 'frame', by: 'list' }
      else if (jar && !/^(minecraft|client-|server-|forge-|neoforge-)/i.test(jar) && /\.jar$/i.test(jar)) r = { ...this.file(jar), id: id || this.file(jar).id, how: 'frame' }
      else r = id ? this.backed({ id, name: NAMES[flat(id)] || titled(id), how: 'frame', cls, by: 'guess' }) : null
    }
    this.memo.set(key, r); return r
  }
}
export const niceName = m => { const n = (m.name || '').replace(/§./g, '').trim(); return NAMES[flat(m.id)] || (n && flat(n) !== flat(m.id) ? n : /[A-Z]/.test(n) ? n : titled(m.id)) }
export const sameMod = (a, b) => !!a && !!b && (flat(a.id) === flat(b.id) || (a.file && a.file === b.file))
