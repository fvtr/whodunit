// Three made-up crashes to try the page with. They are written the way the game writes them;
// nobody's real log is in here. The noise around the crash is generated, always the same.
const MODS = 'modmenu lithium phosphor lazydfu starlight dynamicfps cullleaves lambdynamiclights okzoomer appleskin betterf3 craftpresence dashloader entityculling ferritecore hydrogen illuminations inventoryprofiles kronhud litematica malilib minihud tweakeroo mousewheelie notenoughanimations physicsmod presencefootsteps roughlyenoughitems shulkerboxtooltip smoothboot travelersbackpack voicechat waystones wthit xaerominimap xaeroworldmap zoomify'.split(' ')
const rng = s => () => (s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0, ((s ^ (s >>> 13)) >>> 0) / 4294967296)

function noise(n, seed, loader, start, harmless = 0) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], hex = k => Array.from({ length: k }, () => '0123456789abcdef'[Math.floor(r() * 16)]).join('')
  let ms = start; const out = []
  const at = () => { ms += r() < .045 ? 1 : 0; return `[${[ms / 3600, ms / 60 % 60, ms % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':')}]` }
  while (out.length < n) {
    const m = pick(MODS), k = r()
    if (r() < harmless) { // errors that look terrible and mean nothing: every big pack has them
      out.push(`${at()} [Render thread/ERROR]: Parsing error loading recipe ${m}:${pick(['crafting', 'smelting', 'cutting'])}/${pick(['oak', 'iron', 'copper', 'stone'])}_${pick(['gear', 'plate', 'lamp', 'panel'])}`, `com.google.gson.JsonSyntaxException: Unknown item '${pick(MODS)}:${pick(['wrench', 'dust', 'ingot', 'rod'])}'`)
      for (let i = 5 + Math.floor(r() * 9); i--;) out.push(`\tat net.minecraft.class_${1000 + Math.floor(r() * 8000)}.method_${10000 + Math.floor(r() * 30000)}(class_${1000 + Math.floor(r() * 8000)}.java:${20 + Math.floor(r() * 700)})`)
      continue
    }
    out.push(k < .16 ? `${at()} [main/INFO]: Loading mod ${m} ${Math.floor(r() * 4)}.${Math.floor(r() * 12)}.${Math.floor(r() * 9)}`
      : k < .3 ? `${at()} [main/WARN]: @Inject target class net/minecraft/class_${Math.floor(r() * 4000)} in ${m}.mixins.json was already transformed`
      : k < .44 ? `${at()} [Worker-Main-${Math.floor(r() * 8)}/INFO]: Preparing models for ${m}, ${Math.floor(r() * 900)} parts, hash ${hex(16)}`
      : k < .56 ? `${at()} [Render thread/WARN]: Missing sound for event: ${m}:block.${pick(['lamp', 'gear', 'crate', 'bell', 'door'])}.${pick(['open', 'close', 'step', 'hum'])}`
      : k < .68 ? `${at()} [Worker-Main-${Math.floor(r() * 8)}/WARN]: Unable to resolve texture reference: #${pick(['side', 'top', 'all', 'particle'])} in ${m}:block/${hex(6)}`
      : k < .76 ? `${at()} [main/WARN]: Error loading class: ${pick(['com', 'net', 'dev'])}/${m}/compat/${pick(['Optional', 'Extra', 'Legacy'])}Plugin (java.lang.ClassNotFoundException)`
      : k < .88 ? `${at()} [Render thread/INFO]: Created: 1024x${pick(['512', '1024', '2048'])}x4 ${loader}:textures/atlas/${m}.png-atlas`
      : `${at()} [Render thread/INFO]: Registered ${Math.floor(r() * 400)} entries from ${m} in ${Math.floor(r() * 90)} ms`)
  }
  return out
}
const trace = list => list.trim().split('\n').map(l => '\tat ' + l.trim())

function clash() {
  const mixin = 'sodium.mixins.json:features.chunk_rendering.MixinWorldRenderer', frames = trace(`
    org.spongepowered.asm.mixin.injection.struct.InjectionInfo.postInject(InjectionInfo.java:468)
    org.spongepowered.asm.mixin.transformer.MixinTargetContext.applyInjections(MixinTargetContext.java:1362)
    org.spongepowered.asm.mixin.transformer.MixinApplicatorStandard.applyInjections(MixinApplicatorStandard.java:1051)
    org.spongepowered.asm.mixin.transformer.MixinApplicatorStandard.applyMixin(MixinApplicatorStandard.java:400)
    org.spongepowered.asm.mixin.transformer.MixinApplicatorStandard.apply(MixinApplicatorStandard.java:325)
    org.spongepowered.asm.mixin.transformer.TargetClassContext.applyMixins(TargetClassContext.java:383)
    org.spongepowered.asm.mixin.transformer.MixinProcessor.applyMixins(MixinProcessor.java:365)
    org.spongepowered.asm.mixin.transformer.MixinTransformer.transformClass(MixinTransformer.java:250)
    net.fabricmc.loader.launch.knot.KnotClassDelegate.getPostMixinClassByteArray(KnotClassDelegate.java:157)
    net.fabricmc.loader.launch.knot.KnotClassLoader.loadClass(KnotClassLoader.java:143)`)
  const deep = trace(`
    net.minecraft.class_310.<init>(class_310.java:512)
    net.minecraft.client.main.Main.main(Main.java:177)
    me.jambl3r.optifabric.mod.OptifabricSetup.run(OptifabricSetup.java:61)
    net.fabricmc.loader.game.MinecraftGameProvider.launch(MinecraftGameProvider.java:226)
    net.fabricmc.loader.launch.knot.Knot.init(Knot.java:146)
    net.fabricmc.loader.launch.knot.KnotClient.main(KnotClient.java:28)`)
  return ['[21:14:02] [main/INFO]: Loading for game Minecraft 1.16.5', '[21:14:02] [main/INFO]: Loading Minecraft 1.16.5 with Fabric Loader 0.11.7', `[21:14:03] [main/INFO]: Loading ${MODS.length + 3} mods:`, '\t- optifabric 1.11.20', '\t- sodium 0.2.0+build.4', '\t- fabric 0.42.0+1.16', ...MODS.map((m, i) => `\t- ${m} 1.${i % 9}.${i % 5}`), '[21:14:05] [main/INFO]: OptiFabric found OptiFine_1.16.5_HD_U_G8.jar',
    ...noise(620, 7, 'minecraft', 76447, .05),
    `[21:14:41] [Render thread/ERROR]: Mixin apply failed ${mixin} -> net.minecraft.class_761`,
    '---- Minecraft Crash Report ----', '// Surprise! Haha. Well, this is awkward.', '', 'Time: 27.12.26 21:14', 'Description: Initializing game', '',
    'java.lang.RuntimeException: Mixin transformation of net.minecraft.class_761 failed', ...frames.slice(8), ...deep,
    'Caused by: org.spongepowered.asm.mixin.transformer.throwables.MixinTransformerError: An unexpected critical error was encountered', ...frames.slice(6), '\t... 9 more',
    `Caused by: org.spongepowered.asm.mixin.injection.throwables.InjectionError: Critical injection failure: Redirector renderLayer in ${mixin} from mod sodium failed injection check, (0/1) succeeded. Scanned 1 target(s). Using refmap sodium-refmap.json`, ...frames, '\t... 12 more', '',
    'A detailed walkthrough of the error, its code path and all known details is as follows:', '---------------------------------------------------------------------------------------', '',
    '-- Head --', 'Thread: Render thread', 'Stacktrace:', ...frames, ...deep, '', '-- System Details --', 'Details:', '\tMinecraft Version: 1.16.5', '\tMinecraft Version ID: 1.16.5', '\tOperating System: Windows 11 (amd64) version 10.0', '\tJava Version: 1.8.0_51, Oracle Corporation', '\tMemory: 1201473808 bytes (1145 MB) / 2147483648 bytes (2048 MB) up to 4294967296 bytes (4096 MB)', '\tCPUs: 12', ...frames.map((f, i) => `\tFabric state ${i}: ${f.trim()}`), '#@!@# Game crashed! Crash report saved to: #@!@# crash-2026-12-27_21.14.41-client.txt', 'Process exited with code -1'].join('\n')
}
function missing() {
  return ['[18:02:11] [main/INFO] [cpw.mods.modlauncher.Launcher/MODLAUNCHER]: ModLauncher running: args [--version, neoforge-21.1.211, --fml.neoForgeVersion, 21.1.211, --fml.mcVersion, 1.21.1]', ...noise(260, 21, 'minecraft', 64931, .02),
    '[18:02:19] [main/ERROR] [net.neoforged.fml.loading.ModSorter/LOADING]: Missing or unsupported mandatory dependencies:', "\tMod ID: 'create', Requested by: 'createdeco', Expected range: '[6.0.0,)', Actual version: '[MISSING]'",
    '[18:02:19] [main/FATAL] [net.neoforged.fml.ModLoader/CORE]: Error during pre-loading phase', 'net.neoforged.fml.ModLoadingException: Loading errors encountered:', '\t- Mod createdeco requires create 6.0.0 or above', ...trace(`
    net.neoforged.fml.ModLoader.gatherAndInitializeMods(ModLoader.java:97)
    net.neoforged.neoforge.client.loading.ClientModLoader.begin(ClientModLoader.java:57)
    net.minecraft.client.main.Main.main(Main.java:112)`), '[18:02:20] [main/FATAL]: Crash report saved to crash-reports/crash-2026-12-27_18.02.20-fml.txt', '\tMinecraft Version: 1.21.1', '\tJava Version: 21.0.7, Microsoft', '\tMod List:', '\t\tcreatedeco-2.0.3-1.21.1-neoforge.jar |Create Deco |createdeco |2.0.3 |Manifest: NOSIGNATURE', '\t\tneoforge-21.1.211-universal.jar |NeoForge |neoforge |21.1.211 |Manifest: NOSIGNATURE'].join('\n')
}
function memory() {
  return [...noise(340, 3, 'minecraft', 85670, .03), '---- Minecraft Crash Report ----', '// I let you down. Sorry :(', '', 'Time: 2026-12-27 23:48:10', 'Description: Exception in server tick loop', '', 'java.lang.OutOfMemoryError: Java heap space', ...trace(`
    java.base/java.util.Arrays.copyOf(Arrays.java:3537)
    it.unimi.dsi.fastutil.longs.Long2ObjectOpenHashMap.rehash(Long2ObjectOpenHashMap.java:1346)
    net.minecraft.world.level.chunk.LevelChunk.<init>(LevelChunk.java:97)
    net.minecraft.server.level.ChunkMap.schedule(ChunkMap.java:612)
    net.minecraft.server.MinecraftServer.runServer(MinecraftServer.java:677)`), '', '-- System Details --', 'Details:', '\tMinecraft Version: 1.20.1', '\tOperating System: Windows 11 (amd64) version 10.0', '\tJava Version: 17.0.8, Microsoft', '\tMemory: 18874368 bytes (18 MiB) / 2147483648 bytes (2048 MiB) up to 2147483648 bytes (2048 MiB)', '\tFabric Loader 0.15.11'].join('\n')
}
export const EXAMPLES = [
  { name: 'two mods that fight', file: 'latest.log', text: clash }, { name: 'a missing mod', file: 'latest.log', text: missing }, { name: 'no memory left', file: 'crash-2026-12-27.txt', text: memory },
]
