#!/usr/bin/env node
/**
 * Разделители между секциями ставятся сами: человек добавляет секцию или
 * комбо из каталога — сверху (от «потолка») и между соседними секциями
 * появляется разделитель, если его там нет. Агентские вставки не трогаются.
 */
import { readFileSync } from "node:fs";
import vm from "node:vm";
import path from "node:path";
import url from "node:url";
import assert from "node:assert/strict";

const repoRoot = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(repoRoot, "public", "constructor.js"), "utf8");
const extractFn = (name) => {
  const m = new RegExp(`(?:^|\\n)function ${name}\\s*\\(`).exec(src);
  if (!m) throw new Error(`нет функции ${name}`);
  const start = m.index === 0 ? 0 : m.index + 1;
  const endRe = /\n\}/g; endRe.lastIndex = start;
  return src.slice(start, endRe.exec(src).index + 2);
};
const sandbox = {
  console, JSON, alert() {},
  document: { getElementById: () => null, querySelectorAll: () => [], querySelector: () => null },
  renderCanvas() {}, renderInspector() {}, syncPaletteToSelection() {}, scheduleLivePreview() {}, maybeOpenInnerCatalog() {},
};
vm.createContext(sandbox);
vm.runInContext([
  "sameUid", "blockById", "blockForEntry", "entryByUid", "placementOf", "isInnerBlock", "childSlotsFor",
  "slotAcceptsBlock", "chooseChildSlot", "childrenOf", "descendantUids", "rootOuterEntry", "latestSectionEntry",
  "createEntry", "defaultSlotsFor", "insertEntryAfterSiblings", "addToCanvas", "instantiateCombo",
  "ensureOuterForMutation", "finishCanvasMutation", "isDividerBlock", "isDividerEntry", "isLineDivider", "markManualDivider", "normalizeDividers", "outerSectionGap", "isSectionSpacerBlock", "sectionSpacerBlock", "autoSpaceSections",
].map(extractFn).join("\n\n") + `
function nextUid() { return state._uid++; }
function findDefaultBlock(p) { return state.library.find((b) => placementOf(b) === p) || null; }
function slotPresetAssignments() { return null; }
function markEntrySlotExplicit() {}
function catalogSourceAllowed() { return true; }
function blockAllowedInKit() { return true; }
function blockBelongsToOtherBrand() { return false; }
let _canvasUndo = [];
function flashCanvasHint() {}
function pushCanvasUndo() {}
`, sandbox);

const LIB = [
  { id: "wrap", placement: "outer", source: "canonical", slots: [], childSlots: [{ id: "sections", marker: "S", accepts: ["section", "both"] }] },
  { id: "card", placement: "section", source: "canonical", slots: [], childSlots: [{ id: "content", marker: "INNER_BLOCKS", accepts: ["inner"] }] },
  { id: "iq-section-spacer", placement: "section", source: "canonical", tags: ["combo-divider"], slots: [{ id: "height", kind: "number", default: "20" }] },
  { id: "foot", placement: "section", source: "canonical", slots: [] },
  { id: "combo2", placement: "section", source: "canonical", combo: true, slots: [],
    children: [{ id: "card", role: "container", slots: {} }, { id: "foot", role: "tail", slots: {} }] },
];
const reset = () => { sandbox.state = { _uid: 1, selectedUid: null, library: LIB, canvas: [] }; };
const add = (id, origin = "catalog") => vm.runInContext(`addToCanvas(blockById(${JSON.stringify(id)}), { origin: ${JSON.stringify(origin)} })`, sandbox);
const order = () => vm.runInContext("childrenOf(rootOuterEntry().uid, 'sections').map((e) => e.blockId + (e.blockId === 'iq-section-spacer' ? ':' + e.slots.height : ''))", sandbox);

reset(); add("card");
assert.deepEqual(order(), ["iq-section-spacer:30", "card"], "первой секции — отбивка от потолка");
add("card");
assert.deepEqual(order(), ["iq-section-spacer:30", "card", "iq-section-spacer:12", "card"], "между секциями — разделитель");
add("iq-section-spacer"); add("card");
assert.deepEqual(order(), ["iq-section-spacer:30", "card", "iq-section-spacer:12", "card", "iq-section-spacer:20", "card"],
  "после разделителя, поставленного руками, второй не ставится");
console.log("✓ отбивка сверху и разделители между секциями ставятся сами");

reset(); add("combo2");
assert.deepEqual(order(), ["iq-section-spacer:30", "card", "foot"], "части одного комбо идут вплотную");
console.log("✓ части одного комбо — без разделителя между ними");

reset(); add("card", "agent"); add("card", "agent");
assert.deepEqual(order(), ["card", "card"], "агентские вставки не трогаются");
console.log("✓ вставки агента правило не трогает");
// Не больше одного разделителя подряд: лишние авто — убираются, ручные — остаются.
reset(); add("card"); add("card");
vm.runInContext(`{ const o = rootOuterEntry(); const sp = createEntry(blockById("iq-section-spacer"), { parentUid: o.uid, slotId: "sections" });
  insertEntryAfterSiblings(sp, childrenOf(o.uid, "sections")[2].uid); finishCanvasMutation(null); }`, sandbox);
assert.deepEqual(order(), ["iq-section-spacer:30", "card", "iq-section-spacer:12", "card"], "два авто-разделителя подряд → один");
vm.runInContext(`{ const o = rootOuterEntry(); const cards = childrenOf(o.uid, "sections").filter((e) => e.blockId === "card"); state.canvas = state.canvas.filter((e) => e.uid !== cards[1].uid); finishCanvasMutation(null); }`, sandbox);
assert.deepEqual(order(), ["iq-section-spacer:30", "card"], "удалили последнюю секцию — под ней ничего нет, и разделителя нет");
reset(); add("card"); add("iq-section-spacer"); add("iq-section-spacer");
assert.equal(order().filter((x) => x.startsWith("iq-section-spacer")).length, 3, "два разделителя, вытянутых руками, + отбивка сверху — все остаются");
console.log("✓ не больше одного разделителя подряд (кроме поставленных руками)");
// Обёртка сама держит отступ между секциями (gap, как sys-outer) — спейсеры не ставятся, неручные убираются.
LIB.push({ id: "gapwrap", placement: "outer", source: "canonical", slots: [{ id: "gap", kind: "number", default: 16 }], childSlots: [{ id: "sections", marker: "S", accepts: ["section", "both"] }] });
vm.runInContext(`state.canvas = []; { const o = createEntry(blockById("gapwrap")); state.canvas.push(o); }`, sandbox);
add("card"); add("card");
assert.equal(order().join(","), "card,card", "у обёртки свой gap — спейсеров нет");
vm.runInContext(`{ const o = rootOuterEntry(); const sp = createEntry(blockById("iq-section-spacer"), { parentUid: o.uid, slotId: "sections" }); insertEntryAfterSiblings(sp, childrenOf(o.uid, "sections")[0].uid); finishCanvasMutation(null); }`, sandbox);
assert.equal(order().join(","), "card,card", "старый авто-спейсер при gap убран");
add("iq-section-spacer");
assert.equal(order().filter((x) => x.startsWith("iq-section-spacer")).length, 1, "вытянутый руками остаётся");
console.log("✓ при gap обёртки спейсеры между секциями не двоят отступ");
console.log("\nauto-section-spacers: ok");
