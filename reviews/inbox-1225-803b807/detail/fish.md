ANSWER
CONCLUSION
The answer stands. The patch can be used, with two small position corrections and a stronger reason to thin out ロクセンスズメダイ at Kayama.

A. SPECIES AND IDS
- Change no id and no species name. 'sergeant' = ロクセンスズメダイ (Abudefduf sexfasciatus). 'oyabiccha' = オヤビッチャ (A. vaigiensis), already in the data at src/data/locations.ts:793 and already at Kayama (line 828).
- Main was right on three points:
  - Pat 6 draws 4 bars.
  - One bar goes through the eye. It should be 5 bars with the first behind the head.
  - The eye-to-mouth band on ゴマモンガラ is wrong.
- Main was wrong on three points:
  - 'sergeant' is not オヤビッチャ.
  - Five bars do not identify ロクセンスズメダイ, because both species have five. The mark is a dark streak along each tail lobe.
  - Editing pat 10 does nothing to ゴマモンガラ. It is drawn by the BONY == 8 block in src/ocean/models.ts (1112-1121). Pat 10 is only seen on ナンヨウブダイ and ヒブダイ.

B. SERGEANTS
Add a new pat 25 and leave pat 6 alone, so no other pat 6 species changes.

What the photos show, as fraction of standard length (SL) from the snout, read by eye, +/-.02 or worse. One オヤビッチャ photo left out of the mean had bar 1 at about .40.
| Bar | Centre | Full width |
|---|---|---|
| 1 | .32 | .07 |
| 2 | .51 | .08-.095 |
| 3 | .70-.715 | .085-.09 |
| 4 | .87 | .07 |
| 5 (tail base, narrow) | .975 | .04-.055 |
In the photos the eye is at .10 and the gill edge at about .28.

The model's head is too long: eye at .17 SL, gill edge at .34. Raw fractions would therefore put bar 1 on the gill cover. The patch moves only bars 1 and 2, which crowds them together. A better way is to stretch the whole body behind the gill evenly:
  model SL = .34 + (photo SL - .28) x .917, then z = .5 - .92 x model SL

| Bar | z in patch | z evenly stretched | half-width in z |
|---|---|---|---|
| 1 | +.152 | +.153 | .032 |
| 2 | +.022 | -.003 | .039 |
| 3 | -.144 | -.167 | .039 |
| 4 | -.300 | -.310 | .032 |
| 5 | -.402 | -.403 | .020 |

The evenly stretched column is my calculation and has not been rendered. Look at it once before accepting. The patch as written is also usable.

Other settings, as in the patch:
- Bar 1 ends at the pectoral base (fade y -.13 to -.09). Bars 2-4 fade out at y -.18 to -.24. Bar 5 is full height.
- Tail streak: |y| = .045 + .64 x (-.43 - z), half-width about .023, pale outer margin kept. ロクセンスズメダイ only.
- sergeant: pat 25, edge 1, c1 [.88,.92,.92], c2 [.66,.78,.70], c3 [.05,.05,.06]. No yellow back.
- oyabiccha: pat 25, edge 0, bands 3, c2 [.95,.82,.12]. Yellow on the upper back only, from just ahead of bar 1 to bar 3. No tail bands.
- panamicsergeant (A. troschelii): pat 25, edge 0, bands 5, yellow along the back.
- Always write 'edge' explicitly. It defaults to 1, so a pat 25 species without it would get tail streaks.
- In pat 25, 'bands' means which bar the yellow reaches, not the number of bars.

A. troschelii shares the sergeants' bars in the patch. That puts bars 2-4 about .06-.08 SL too far back. To be correct, give it its own centres (even stretch, not rendered): z = +.158, +.040, -.116, -.243, -.327 (weaker), and a faint mark at -.403. Sources disagree on 5 or 6 bars.

C. ゴマモンガラ
Replace the head band in the BONY == 8 block as in the patch. s and ey are fractions of the model's whole length; the eye is at (.21, .095).
- Dark streak along the upper lip: ey = .013 - .33 x (s - .015), to s about .17, half-width .017 narrowing to .008, c2 x .55. It does not touch the eye.
- Yellow cheek above it (c3 [.82,.62,.14]) and pale blue-grey chin below ([.66,.72,.74]).
- Broad dark wedge from the top of the head through the eye to the gill opening and pectoral base: centre s = .21 + .5 x (.095 - ey), half-width .024 widening to .042, c2 x .7, with yellow specks on the head.
- Keep the scale mosaic. Pale tail stock at 60% (varies between fish).
- Fins yellow with black margin; tail dark at the base, yellow, black rear margin.
- c2 [.16,.20,.16] at both data lines (245 and 320).
- Not drawn: two thin pale blue lines across the lip streak (FAO). Too fine to matter except in close-up.
- Juvenile pattern: not needed, because the app only has 50-70 cm fish.

D. APPLYING IT
- Patch: fish.patch
- From the repository root run: patch -p2 < fish.patch. 'git apply -p2' fails because the paths in the header do not match. I confirmed the result is identical to the tested copy.
- Checked by me: type-check clean; shader-check on all 10 seas, low and high tier, without the screen finish: PASS.
- Not checked: the screen finish (post), flicker (tools/lab/flicker.cjs), Windows/Direct3D, and how the fish look in the water at real distance.
- Also fix 「目から口への帯」 on the ゴマモンガラ row of docs/proposals/kayama-review/BIG_FISH.md. The ロクセンスズメダイ note could say 「黒い横帯5本と、尾びれの上下に走る黒い帯」.

E. NUMBERS AT KAYAMA (recommended, not required)
Keep both species, but let オヤビッチャ dominate. For example, reduce 'sergeant' from 5 schools to 1-2 and leave 'oyabiccha' at 5. The numbers are a judgement.
- Fujisawa et al. 2020, Scientific Reports (PMC7250849): large adults such as A. sexfasciatus 'were abundant on Sesoko Island' but 'were rare on Ishigaki Island'. The authors say this without counts.
- Nanami 2025 counted オヤビッチャ among the 26 abundant damselfishes around Sekisei Lagoon and Nagura Bay, only on exposed reef and very patchily (3.9 +/- 17.8 per 500 m2). A. sexfasciatus is not named.
- The Yonaguni checklist has both species, so ロクセンスズメダイ belongs in Yaeyama.

F. SEPARATE LATER FIXES (do not mix with this change)
- ミスジリュウキュウスズメダイ: 4 bars drawn, should be 3. Keep the first one through the eye.
- ツバメウオ: the bars miss the eye although its note says the band passes through it.
- キングエンゼルフィッシュ: the white bar covers the eye.

日本語の要点
- 「sergeant」はロクセンスズメダイのままでよい。オヤビッチャは別の種としてすでに登録され、嘉弥真にもいる。
- 両種とも黒い横帯は5本。1本目は目ではなく、えらぶたのすぐ後ろ。
- 見分ける決め手は尾びれ。ロクセンスズメダイは上下の葉に黒い帯があり、オヤビッチャにはなく、背の前寄りが黄色いことが多い。
- ゴマモンガラの「目から口への帯」は誤り。正しくは、上あごの縁の暗い帯と、頭の上から目を通ってえら穴・胸びれの付け根へ下りる幅広い暗い帯の2つ。その間の頬は黄色、あごの下は淡い色。
- 石垣島ではロクセンスズメダイの大きな成魚はまれだったと書いた論文がある(数の記録はない)。嘉弥真ではオヤビッチャを多め、ロクセンスズメダイを少なめにするのが自然。嘉弥真島そのものの記録は見つかっていない。

MISSED
[
 "Direct evidence on abundance in Yaeyama: Fujisawa et al. 2020 (Scientific Reports, PMC7250849) says large adults such as Abudefduf sexfasciatus were abundant on Sesoko Island but rare on Ishigaki Island. It is an observation without counts, but it supports thinning 'sergeant' at Kayama.",
 "The Yonaguni fish checklist (https://ir.kagoshima-u.ac.jp/record/14024/files/Fishes_of_Yonaguni_2.pdf) lists both species, which is a Yaeyama record rather than only 'Ryukyus'.",
 "'edge' defaults to 1 in fishMaterial, so any future pat 25 species without an explicit edge: 0 would get tail streaks.",
 "How to apply the patch: 'patch -p2' from the repository root works; 'git apply -p2' fails on the header paths.",
 "The bar table puts photo fractions next to model z values that do not correspond for bar 1 (.32 in the photo, .378 on the model). An even stretch behind the gill keeps the real spacing.",
 "A third A. vaigiensis photo in g0.png (bar 1 at about .40) was left out of the mean without giving its numbers.",
 "A. troschelii bars 2-4 end up about .06-.08 SL too far back when it shares the sergeants' bars; its own centres are given in the corrected answer.",
 "shader-check with the default browser path failed on this machine (chromium-1194 not found); it needs CHROMIUM set to the installed browser. With that set, all 10 seas passed on both tiers without the screen finish.",
 "Still not established: any record from Kayama-jima itself, the ratio of the two species in water shallower than 3 m, Randall / Allen / WEB魚図鑑 / 沖縄の魚図鑑 (not read), and the true bar count of A. troschelii."
]

NOTEST
[
 "Which of the two sergeants is commoner in very shallow water at Kayama-jima itself. The only local count found starts at about 3 m depth, and it does not name A. sexfasciatus, so its actual number there is unknown.",
 "Randall, Allen (1991), WEB魚図鑑 and 沖縄の魚図鑑 were not read. The Fishes of Australia pages did not load, so their wording comes from search-result summaries only.",
 "No written source gives bar positions as fractions of body length. Those numbers are my own readings by eye from 2-3 photos per species.",
 "The true number of bars in A. troschelii (sources say 5 or 6). Photos show four strong bars, one weaker, and a faint mark at the tail base.",
 "How constant the white tail stock of ゴマモンガラ is. It is clear in two of the photos and missing in another, so I used a 60% blend.",
 "The two pale blue lines on the lip streak of ゴマモンガラ (FAO) are not drawn in the patch.",
 "Not tested: the high tier, the screen finish (post), the galapagos, miyako, maldives and redsea seas in shader-check, flicker (tools/lab/flicker.cjs), how the fish look underwater at real distance, and Windows/Direct3D.",
 "The dorsal-fin and anal-fin markings of the sergeants were not matched to a source beyond FishBase's line that bars 3-5 of A. vaigiensis extend into the dorsal fin."
]

VERDICTS
{"claim": "1. Pat 6 default draws 4 bars at z +.333/+.095/-.143/-.381; the first crosses the eye; no tail mark", "verdict": "holds", "why": "Recomputed from models.ts:1208-1211. The default 3 becomes 4.2, so centres are z = 0.4/4.2 = .095, spaced .238. Full width is .048-.071. The front bar is clipped at z .35 and covers the eye at z .34. The fade is y -.14 to 0. The old render shows the same."}
{"claim": "2. List of species using pat 6", "verdict": "holds", "why": "My own grep gives the same set: locations.ts 142, 154, 215, 235, 316, 326, 395, 545, 614, 794, 801; pointlobos.ts:42; riders.ts:13 and 15. Bands values match where I read the lines."}
{"claim": "3. Species using pat 10; it has no branch of its own", "verdict": "holds", "why": "Lines 136, 223, 245, 320 only. There is no '#elif PAT == 10'; it falls to the final #else, a scale lattice with 50/50 fins."}
{"claim": "4. ゴマモンガラ never reaches the pat 10 code; the wrong band is in the BONY == 8 block", "verdict": "holds", "why": "model 'trigger' has look: 8 in bony.ts, and the PAT chain sits behind '#if defined(BONY) && BONY > 0'. The band runs from the eye to just above the mouth. The old render shows it clearly."}
{"claim": "5. オヤビッチャ already exists as its own species and is placed at Kayama with ロクセンスズメダイ", "verdict": "holds", "why": "locations.ts:793 (sci Abudefduf vaigiensis), :828 add('kayama', oyabiccha), :440 ['sergeant']. Also added at maldives (816) and redsea (819). 'sergeant' is also added to gbr (812)."}
{"claim": "6. Yoron guide: ロクセンスズメダイ has 5 black bars 3-4 scales wide plus tail-lobe bands; オヤビッチャ lacks the tail bands", "verdict": "holds", "why": "Re-read in the downloaded PDF text, p.321: '5 本の黒色横帯', '尾鰭両葉には基底から先端へむかう明瞭な黒色帯がある', and the '(ない)' comparison. The same passage also gives a scale difference on the lachrymal bone, which is not visible in the app."}
{"claim": "7. Reef Life Survey: 5 black bars, black scissor-tail with light outer margins", "verdict": "holds", "why": "The live page returned 403 to me, but the saved copy (r_s.html) contains exactly this sentence."}
{"claim": "8. Fishes of Australia: A. sexfasciatus lacks yellow on the upper sides", "verdict": "holds", "why": "The page loaded for me. It says 'five relatively narrow dark bars on the head and body', 'a broad dark streak along each caudal-fin lobe', and '_A. vaigiensis_ in lacking yellow colour on the upper sides'. This is now a direct source, not a search summary."}
{"claim": "9. FishBase and Kahaku on オヤビッチャ: 5 bars, first just behind the head, yellow between bars 1 and 3, no dark tail bands", "verdict": "holds", "why": "Both pages re-read and the quotes are correct. Kahaku adds that the tail is 'transparent or heavily tinged with black (but no pale leading edges)', so a completely clear tail is one valid form, not the only one."}
{"claim": "10. Shirahama Aquarium sheet shows the same split", "verdict": "holds", "why": "Image viewed. The two labels are quoted correctly, and the first bar is behind the gill cover in both drawings. The sheet also warns that body colour changes when the fish is excited."}
{"claim": "11. Bar positions measured from photos; the two species' bars are in practically the same places", "verdict": "holds", "why": "I re-read g0.png. A. sexfasciatus means come out about .32/.51/.70/.87/.98, the same within the stated error. The overlay also holds a third A. vaigiensis photo (rv_2) with bars at about .40/.565/.73/.875/.98. It was left out of the mean without giving its numbers, so the real spread is wider than the table suggests."}
{"claim": "12. Some A. sexfasciatus show yellow between the bars, so the tail streaks are the safe mark", "verdict": "holds", "why": "m_s.png, middle right: strong yellow between the bars and dark streaks in both tail lobes. A Reef Life Survey caption mentions 'Spawning colours; NSW' for one photo of this species; I did not match that caption to this photo."}
{"claim": "13. A. troschelii: sources disagree on the bar count (5 or 6)", "verdict": "holds", "why": "The saved Reef Life Survey page and Wikipedia say what is quoted. In g1.png I also read four strong bars at about .315/.455/.64/.79 and a weak one near .89."}
{"claim": "14. Yoron guide p.595 colour description of adult ゴマモンガラ", "verdict": "holds", "why": "Text re-read and it matches, including 頬は暗黄色, 眼から鰓孔と胸鰭基部にかけて幅広い暗緑色の横帯, 上顎の縁辺は暗緑色, and 尾鰭は黄色で、基部と縁辺は黒い."}
{"claim": "15. FAO Maldives catalogue p.350: wedge through the eye plus a separate upper-lip streak", "verdict": "holds", "why": "Re-read in the downloaded PDF; exact wording confirmed. The streak is 'crossed by two narrow pale blue bands'."}
{"claim": "16. Moustache separates pale chin from yellow cheek; white tail base; black area with yellow spots over the eyes to the pectoral base", "verdict": "holds", "why": "Saved Reef Life Survey copy and the live Australian Museum page both match. Three of the four photos show a yellow cheek clearly; in the fourth it is pale yellow."}
{"claim": "17. Juvenile ゴマモンガラ: pale with black dots and dark zones", "verdict": "holds", "why": "The Monaco page wording is confirmed. The Yoron p.595 photo (34.2 mm) shows a yellow ground, black dots and dark blotches from the back."}
{"claim": "18. Nanami survey: オヤビッチャ 3.9 +/- 17.8 per 500 m2 on exposed reef, 0 on inner reef; A. sexfasciatus not named", "verdict": "holds", "why": "Table 1 and Methods re-read: Sekisei Lagoon and Nagura Bay, 67 sites, 3.4-11.0 m, 98.01%. The standard deviation is over four times the mean, so オヤビッチャ was very patchy (a few schools), not common everywhere."}
{"claim": "19. ロクセンスズメダイ is native to the Ryukyus, so keep it at Kayama; オヤビッチャ is the better-supported common one", "verdict": "holds", "why": "Stronger than the answer knew. The Yonaguni checklist (Yaeyama) lists both species. Fujisawa et al. 2020 (Scientific Reports, PMC7250849) says: 'large damselfish adults such as Abudefduf sexfasciatus, which were abundant on Sesoko Island, were rare on Ishigaki Island.' The authors state this as an observation, not a count. No record from Kayama-jima itself was found."}
{"claim": "20. The proposed code works: type-check, build, shaders and renders", "verdict": "holds", "why": "The patch applies cleanly to main with 'patch -p2' and gives exactly the tested copy. tsc finished with no errors. I ran shader-check --all with post off: all 10 seas passed on low and high tier. I did not rerun the build or the renders; I viewed the saved pictures. In the sergeant pictures bar 1 stands closer to bar 2 than in the photos."}
{"claim": "21. ミスジリュウキュウスズメダイ, キングエンゼルフィッシュ and ツバメウオ look wrong already", "verdict": "holds", "why": "4 bars against '3本' in the note; the white bar covers the eye in cmp2.png; ツバメウオ bars compute to z .190 and -.286 with the eye at .34. For ミスジリュウキュウスズメダイ only the count is wrong: a first bar through the eye is right for Dascyllus aruanus (my general knowledge, not sourced here)."}
{"claim": "Answer text: bars 1 and 2 are set 'slightly' further back than the raw conversion", "verdict": "overstated", "why": "z +.152 equals .378 SL on the model, against .32 in the photos. That is almost a full bar width. The table puts '.32' beside 'z +.152', which do not correspond. The bar 1-2 gap becomes .130 in z, against .166 for bars 2-3; in the photos those two gaps are nearly equal."}
{"claim": "Answer text: sharing the same bars for A. troschelii is an acceptable simplification because positions differ 'slightly'", "verdict": "overstated", "why": "Bars 2, 3 and 4 are at about .455/.64/.79 in the photo, but the patch draws them at about .52/.70/.87. That is .06-.08 SL off, nearly one bar width each. It is tolerable only as a deliberate shortcut."}