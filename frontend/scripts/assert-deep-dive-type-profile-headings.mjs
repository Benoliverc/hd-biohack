/** Locked brief 94b01b1a…: structured full Type essays and canonical Profile headings. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
globalThis.React = React;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root,p),'utf8');
const sha = text => createHash('sha256').update(text).digest('hex');
const { deepDiveTypeSections } = await import('../src/lib/essays/deepDiveTypeCopy.ts');
const { profilePresentation } = await import('../src/lib/profilePresentation.ts');
const { SnapshotProfileBody } = await import('../src/components/SnapshotProfileBody.tsx');
const { resolveHdCopy } = await import('../src/lib/essays/resolveHdCopy.ts');
const { snapshotProfileOtherLine } = await import('../src/lib/essays/snapshotOtherPersonCopy.ts');
const locales = ['en','nl'];
const types = ['Generator','Manifesting Generator','Manifestor','Projector','Reflector'];
const headings = [
 '1/3: Investigator / Martyr', '1/4: Investigator / Opportunist',
 '2/4: Hermit / Opportunist', '2/5: Hermit / Heretic',
 '3/5: Martyr / Heretic', '3/6: Martyr / Role Model',
 '4/6: Opportunist / Role Model', '4/1: Opportunist / Investigator',
 '5/1: Heretic / Investigator', '5/2: Heretic / Hermit',
 '6/2: Role Model / Hermit', '6/3: Role Model / Martyr',
];
const subheads = {
 en:['Lived meaning','Energy and role','Practical approach','Pitfalls'],
 de:['Gelebte Bedeutung','Energie und Rolle','Praktischer Ansatz','Stolperfallen'],
 es:['Significado vivido','Energía y papel','Enfoque práctico','Trampas'],
 fr:['Sens vécu','Énergie et rôle','Approche pratique','Pièges'],
 nl:['Geleefde betekenis','Energie en rol','Praktische aanpak','Valkuilen'],
};
const formal = {en:/$^/, de:/\b(Sie|Ihr|Ihnen)\b/, es:/\b(usted|ustedes)\b/i, fr:/\b(vous|votre|vos)\b/i, nl:/\b(u|uw)\b/i};
const second = {en:/\b(you|your)\b/i, de:/\b(du|dein\w*|dich|dir)\b/i, es:/\b(tú|tu|tus|eres|tienes|recoges|necesitas)\b/i, fr:/\b(tu|toi|ton|ta|tes)\b/i, nl:/\b(je|jij|jouw|jou)\b/i};
for (const l of locales) {
 for (const type of types) {
  for (const name of [undefined,'Juno $&']) {
   const sections = deepDiveTypeSections(type,l,name);
   assert.equal(sections.length,4);
   assert.deepEqual(sections.map(s=>s.heading),subheads[l]);
   const text=sections.map(s=>s.heading+' '+s.body).join(' ');
   const words=text.replaceAll('Juno $&','{name}').split(/\s+/).length;
   assert.ok(words>=200 && words<=320,`${l}/${type}/${name}: ${words} words`);
   assert.doesNotMatch(text,formal[l]);
   for(const feature of ['Type','Strategy','Authority']) assert.ok(text.includes(feature),`${l} ${feature}`);
   assert.doesNotMatch(text,/Core rows|Core-rijen|Type names this energy|Type benoemt/);
   assert.doesNotMatch(text,/\[\[|\]\]|\{name\}/);
   if(name) {assert.ok(text.includes(name));assert.doesNotMatch(text,second[l]);}
   else assert.doesNotMatch(text,/Juno/);
   if(l==='fr') assert.doesNotMatch(text,/'/, 'French typographic apostrophes only');
   if(l!=='en') assert.notDeepEqual(sections,deepDiveTypeSections(type,'en',name),'no silent English essay fallback');
  }
 }
 for(const want of headings) {
  const profile=want.split(': ')[0];
  assert.equal(profilePresentation(profile).value,want);
  for (const name of [undefined,'Juno']) {
   const copy = name ? snapshotProfileOtherLine(profile,l,name) : resolveHdCopy(l).profilePlainLine(profile);
   const {sections}=profilePresentation(profile,copy);
   const expected=copy.split('\n\n').slice(1).map(x=>x.slice(x.indexOf(': ')+2));
   assert.deepEqual(sections.map(s=>s.brief),expected,'briefs byte-for-byte unchanged');
   assert.deepEqual(sections.map(s=>s.name),want.split(': ')[1].split(' / '));
   const html=renderToStaticMarkup(React.createElement(SnapshotProfileBody,{profile,copy}));
   assert.equal((html.match(/<h3 class="font-semibold">/g)||[]).length,2);
   assert.equal((html.match(/<p class="mt-1 font-normal">/g)||[]).length,2);
   assert.ok(!html.includes(profile+' - '),'no duplicate names line');
   assert.ok(!html.includes('Outward (line'),'legacy labels removed');
  }
 }
}
for(const invalid of ['', '9/1','1/9','x','5/']) {
 assert.equal(profilePresentation(invalid).value,invalid);
 assert.deepEqual(profilePresentation(invalid).sections,[]);
 assert.ok(!profilePresentation(invalid).value.includes('?'));
}
assert.deepEqual(deepDiveTypeSections('unknown','nl'),[]);
const dd=read('src/components/ChartDeepDive.tsx');
assert.doesNotMatch(dd,/deep-dive-type-pointer|TYPE_COPY/);
const coreRowIds = ['deep-dive-type','deep-dive-profile','deep-dive-strategy','deep-dive-inner-authority','deep-dive-definition'];
const coreRowAt = coreRowIds.map(id => {
 const needle = `id="${id}"`;
 const at = dd.indexOf(needle);
 assert.ok(at >= 0, `${id} present`);
 assert.equal(dd.indexOf(needle, at + needle.length), -1, `${id} is unique`);
 return at;
});
for (let i = 1; i < coreRowAt.length; i++) {
 assert.ok(coreRowAt[i - 1] < coreRowAt[i], `Core row order ${coreRowIds[i - 1]} before ${coreRowIds[i]}`);
}
const definitionAt = coreRowAt[coreRowAt.length - 1];
const joiningUse = dd.indexOf('<JoiningGateBlock', definitionAt);
const definitionEssayAt = dd.indexOf('DEFINITION_COPY[definition]', definitionAt);
assert.match(dd, /data-testid="deep-dive-joining-gate"/);
assert.ok(joiningUse > definitionAt && definitionEssayAt > joiningUse, 'Joining gate block is inside Definition, the last Core row, above the essay');
assert.match(dd,/deepDiveTypeSections\(hdType, locale, personName\)/);
assert.match(dd,/title="Profile" subtitle=\{profilePresentation\(profile\)\.value\}/);
assert.match(dd,/profileLearnMore\(profile\)/,'existing combo resolver remains');
assert.match(dd,/deepDiveProfileLearnMore\(profile, locale, personName\)/);
assert.match(dd,/scrollMarginTop: "var\(--chart-scroll-mt\)"/);
assert.match(dd,/if \(!details.open\) return/);
assert.match(dd,/top - stickyBottom/);
assert.match(dd,/<h3 className="font-semibold">\{heading\}<\/h3>/);
assert.match(dd,/<p className="mt-1 font-normal">\{body\}<\/p>/);
const page=read('src/app/profile/page.tsx');
assert.match(page,/<ChartDeepDive\s+personName=\{snapshotPersonName\}/);
assert.match(page,/value=\{<span className="min-w-0 break-words">\{profilePresentation\(profileStr\)\.value\}/);
assert.match(page,/<SnapshotProfileBody\s+profile=\{profileStr\}/);
// Frozen copy and geometry hashes stay on main. Brief 17353706… lifts en/nl catalog pins
// and ChartTypeBox to its final bytes (Read more link, then Type-open memory).
// Scope change 27 Nov 2026 10:06 PM Bangkok: de/es/fr catalogs stay at main 87bd4665.
// First-chart drawing re-pins en/nl for the one key chart.firstRun.writing.
// Chart How to read re-pins hdCopy, en, and nl. Essay bundles in the frozen list stay put.
// Protocols PR 1 re-pins en/nl for the Shelf usual-time caption only. de/es/fr stay.
// Baseline Settings re-pins en/nl for the settings page copy only. de/es/fr stay.
// Public delete account re-pins en/nl for the public deletion page copy only. de/es/fr stay.
// Settings polish & Appearance re-pins en/nl for Appearance/error copy only. de/es/fr stay.
// Sky deep dive bridge ends re-pins en/nl for the two tiles and joins line. de/es/fr stay.
// Mind style re-pins en/nl for the Chart row, sheet, and Settings copy only. de/es/fr stay.
// Beta removal re-pins en/nl/de/es/fr after dropping beta strings and updating privacy.intro.
const frozen = {
  "src/lib/hdCopy.ts": "abab6b572167e8303441063004455cb4ed62c217b320f7c165627f66507af3aa",
  "src/lib/essays/hdCopy.es.ts": "6a3ef4a98a66e5a12349814c5a217675bd864281eb4ac7d63d09379d5fee1e9b",
  "src/lib/essays/hdCopy.nl.ts": "5e7ce45c57ce0768cf7ba8a600a4b3c6135618fd49af36386947e5d52e8dd9d8",
  "src/lib/hdProfileCombos.ts": "76775452924593bd587c3b4aefd3e668b6dc5d8d7bc57db2d8803ed14506d5f5",
  "src/lib/essays/hdProfileCombos.es.ts": "ce6620e9b919611bfa4490f491defb5df907f11ad5faf9a620f83be57daddf01",
  "src/lib/essays/hdProfileCombos.nl.ts": "886c64e5ba64c46544162c25689af8543bb06bdb223aedb5daa61c228116b6b9",
  "src/components/ChartTypeBox.tsx": "8bbacbc2b98414fbc8e649b91ff35c753d2d90a2b722081a5e4f874e7f80ba44",
  "src/components/BodyGraph.tsx": "1757ed4ea021ab269686d057241403b59a5c6c3240b11536f729f3c083fe1184",
  "src/lib/essays/snapshotOtherPersonCopy.ts": "d8ad8587e84b53485684abd151ec3a0ec7ac6d153e922608fe5159148d69282e",
  "src/lib/essays/resolveHdCopy.ts": "4570dee7e789fc7d0b26435eee19b95ae9985153e7cda64e9e3d5d3a53adac05",
  "src/lib/i18n/messages/en.ts": "dddcd2b125c66486b8bc1b2812391d401c399ee0cf023530cb20d73ba6ea1916",
  "src/lib/i18n/messages/de.ts": "bea02becb767738eb89c8ca93570ae4cfb0bc764f8f2f7567d08a658e1108923",
  "src/lib/i18n/messages/es.ts": "fa0e19085807e8826a55eadbbf263e16156eb359adbe4fd5b674f96b32d3358e",
  "src/lib/i18n/messages/fr.ts": "005a47a174d89f6adad19f47a268ba175de17438b8da6a629de3121e226a83e2",
  "src/lib/i18n/messages/nl.ts": "aacb275921d6980a848449332463bf79cbfdaced045cb4cc4594993a51dd1180"
};
for(const [path,hash] of Object.entries(frozen)) assert.equal(sha(read(path)),hash,`${path} frozen`);
const essayHashes = {
  "en": "c63294b1b08c1eeaa17b1797f6dd9bcae46f62cb1c41b3d92d15271c0f6b47b7",
  "de": "f50079b187b81e3b63948e062368014c2ca00697a90cd56cf5f3c3fb547ff768",
  "es": "698a6db7d41f0e25820835bfba4e45581e35e5b901390aa878bfcdba3489d8a1",
  "fr": "42a981c27b7724b30e28038f112639af44ae6392915923f6050a8d0572d05ba3",
  "nl": "0ee43a1515be30fbaaa36cd035df51409c24cb920ab82144fc5c28658d8664ef"
};
for(const [l,hash] of Object.entries(essayHashes)) assert.equal(sha(read(`src/lib/essays/deepDiveType.${l}.json`)),hash,`${l} locked essays`);
console.log('PASS: 50 complete Type essays; 12 Profile headings × 5 locales × 2 voices; original briefs/combos/Type box frozen.');
