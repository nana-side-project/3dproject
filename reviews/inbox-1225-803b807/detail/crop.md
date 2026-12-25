ANSWER
CHOICE: ハマササゲ (別名 ハマアズキ), Vigna marina, マメ科. The choice survived checking. The orange ball fruit is wrong for it; replace it with bunches of bean pods, green then near-black.

OWNER LINE (Japanese): 「畑の作物はハマササゲ。八重山の砂浜に自生するつる性の豆で、種は海水に浮いて運ばれ、塩気のあるサンゴ砂でも育ちます。黄色い花が咲き、莢は緑から黒く熟します。」 Do not say it is confirmed on 嘉弥真島; that species list was not found.

WHY
- Native to the area: genebank survey 2011 collected it wild at 5 sites on Ishigaki and 5 on Iriomote; the museum report lists it with no alien mark on Hatoma, Aragusuku and Kuroshima.
- No people needed: seeds float at least 30 days in seawater and still germinate once the coat is pierced.
- Soil: common on most Kiribati and Tuvalu atolls, salt tolerant, nitrogen-fixing.
- Food: green pods cooked (ACIAR atoll factsheet), seeds grown for food in the Maldives (PROSEA). No toxicity test found and no Okinawan record of eating it, so say "cooked", never "raw". Dot does not eat: harvest only raises the 食料 count.
- Seed and fruit: 種をまく and 実を収穫する both stay true (a pod is a fruit).

OTHERS REJECTED
- 雑草メロン / シマウリ: best shape (small yellow fruit), but native or drift arrival is not shown; one Japanese study suggests introduction.
- ツルナ: native and sea-borne, but a leaf crop. Reserve if the owner accepts changing 実.
- ボタンボウフウ: leaf crop (its measurements not rechecked).
- タシロイモ: pale orange 4-5 cm fruit, but the food is a tuber needing detoxifying; presence in Yaeyama not shown.
- ハマナタマメ: larger pods, but reported as not used for food in Okinawa.
- グンバイヒルガオ: no known food fruit; good wild neighbour at the edge.
- イラブナスビ: orange-red 8-10 mm berry, critically endangered, and the Okinawa red data book says it is not recorded from Yaeyama.
- アツバクコ: in Okinawa, Daito islands only.
So orange fruit is not right for any suitable crop.

SHAPE (cm)
- Habit: trailing, 3-5 runners per plant, stem 0.3-0.5 thick, mat 15-25 high (estimate).
- Leaf: three leaflets on a 5-11 stalk. Leaflet 5-7 x 4-6, broad egg shape, blunt, glossy (Japanese sheet 3-6 long, PROSEA 5-8.5).
- Flower: yellow pea flower 1.5-2, a few open at the end of an upright stalk 4-13 long, at or just above the leaves.
- Pod: 4-6 x 0.8-1.0, nearly straight, pinched between the seeds, 3-4 from one stalk end. Closed when ripe.
- Seed: 0.45-0.6, olive to grey-brown.

COLOURS (sRGB, from photos, approximate)
- Leaf #45954E; shade #1B6C06; sunlit or young #6EB964.
- Stem #87AF50.
- Flower #E8E040; shade #D2CE0D.
- Unripe pod #7AA958; highlight #A4C767.
- Ripe pod #3A2A1C, range #1A1815 to #5A4028.
- Seed #91874A.
The ripe pod is almost the plot soil colour in code (#4A3527). Dark pods must sit against leaves, never on soil.

STAGES (per plant; timing and counts are design, not measured)
- 0%: tilled plot with sowing marks, nothing green. (Today a 25% plant shows at once.)
- 25%: 5-7 high, 12-15 across, 3-5 small three-part leaves.
- 50%: 12-15 high, 40-50 across, 3-4 runners, 15-20 leaves, soil visible between plants, first flowers.
- 60%: first green pod bunches must be visible, because early harvest starts here.
- 75%: 15-20 high, plants touching, 70-80% cover, 6-10 flowers, 3-4 green bunches.
- 100%: 18-25 high, nearly full cover, 5-7 bunches mostly near-black with a few green pods, 1-3 flowers, some leaves yellowing (#B9B24A).
Grow by adding leaves and runners at near-constant leaf size. Do not scale one finished plant.

LEGIBILITY (corrected)
The normal lens is 70 degrees, not 40. On a 1080-high picture:
- at 3 m: pod 13 x 2.3 px, flower 5 px, plot 296 px
- at 5 m: pod 8 x 1.4 px, flower 3 px, plot 177 px
- at 8 m: pod 5 x 0.9 px, flower 2 px, plot 111 px
Single pods read only within about 3 m. At 5-8 m the viewer reads the green mat, its cover, yellow specks and dark specks. Therefore:
- Keep true sizes, but group flowers and pods in bunches 6-10 cm across, held above the leaves on the outer side.
- Beyond about 5 m draw each bunch as one merged clump, to avoid sub-pixel shimmer.
- Show the harvest in Dot's hands or basket.
- Run tools/lab/flicker.cjs and look at 3, 5 and 8 m.

IMPLEMENTATION NOTES
- Keep runners inside each 1.15 m plot: gaps to the next plot are only 0.20 m and 0.30 m.
- Creating a different number of three.js objects shifts Math.random and so the island's days (comment above sameDraws, residents.ts about 383). Keep the number of ids drawn the same.
- Merge or instance: 24 plants in all.
- Keep the rules (36 h, 60%, 4 and 2 food) unchanged.
- Words can stay. Clearer options: 「豆をまく」「豆の莢を収穫する」, "harvesting the beans". If changed, change options, status, diary, 「畑の実」 (also a stored key in village.prepSaved, so keep the key or read both), src/live/en.ts and src/ui/pov.ts together.

TIME (flag only)
No sowing-to-harvest figure for ハマササゲ was found. Relatives: cowpea from about 55 days (fastest) to 210-240; V. luteola flowers at 50-90 days. Reasonable statement: about 2 to 4 months, inferred. 36 island hours (2.76 real hours) is therefore tens of times too fast (60 days = 40x, 120 days = 80x). A 90-day crop on the island calendar would take about 7 real days. The viewer already sees 「収穫まで 1.5日」 in src/ui/pov.ts.

TYPHOON
Flattening is defensible: surveyors blamed typhoon-blown seawater for wilted plants on one Kurima beach. The plant is low, so show it wilted or browned, not toppled.

MISSED
[
 "The app's normal camera lens is 70 degrees (src/main.ts:1383), 84 on a narrow upright screen, so everything is about half the size the answer stated.",
 "Ripe pod colour #3A2A1C nearly equals the plot soil colour 0x4A3527: ripe pods would be invisible on soil.",
 "Dot is a robot and does not eat: docs/rehearsal/findings/R-017-action-reasons.md says stats.food is only displayed and the harvest has no use. Edibility explains the word 食料, but who the food is for remains open for the owner.",
 "Where Dot's first seed comes from is not explained: in the lines I read, sowing needs only a tilled plot. The natural answer is gathering ripe pods of wild ハマササゲ on the beach, but the Kayama flora list in src/data/locations.ts (~467) does not include it.",
 "src/ui/pov.ts:18 shows 「収穫まで 1.5日」 and 「食料を蓄える」, further places that use crop wording.",
 "「畑の実」 is a stored value in village.prepSaved and compared at residents.ts:1170; renaming it needs old saves to be read.",
 "The number of three.js objects affects the island's random draws (sameDraws comment); a new crop model must keep them the same.",
 "Plot gaps are only 0.20 m and 0.30 m, which limits a trailing plant.",
 "The fastest cowpeas give dry seed about 55 days after sowing according to the same page the answer cited.",
 "PROSEA calls the plant 'biennial or short-lived perennial', not simply perennial.",
 "The museum report cites Chinen 1993: aliens are under 4% of species on the uninhabited islands including 嘉弥真島, which supports a native-only flora. The Okinawa red data book lists several plants from 嘉弥真島, but being about threatened plants it cannot settle whether ハマササゲ grows there.",
 "Not established by me either: the ハマササゲ record on 嘉弥真島, its own growing time, a toxicity test, Fujishita's papers on island weedy melons, and how the plant looks when rendered (nothing was built)."
]

NOTEST
[
 "Whether ハマササゲ is recorded on 嘉弥真島 itself. The museum report cites surveys by 知念 (1989, 1993) that included Kayama, but I did not find their species list.",
 "A published sowing-to-flower or sowing-to-harvest time for V. marina; the 70-110 days is inferred from relatives.",
 "A laboratory toxicity or anti-nutrient test of V. marina seeds. Food use is documented for Pacific atolls and the Maldives; I found no Okinawan record of people eating it.",
 "Whether weedy melon could have reached the Ryukyus by sea. Fujishita's 1977 and 1982 papers on wild weedy melons of small Japanese islands were found only as titles, and YList and Kew's plant database could not be opened.",
 "Whether タシロイモ is native in Yaeyama; I found no Japanese flora statement, only its absence from three island lists.",
 "The species list in Nakanishi 1988 (sea dispersal of 17 Ryukyu maritime plants); only its abstract was seen, through a search summary, so I do not cite it for ハマササゲ.",
 "Toxicity of ハマナタマメ itself; the evidence is for close relatives and a newspaper's 'not used as food'.",
 "How the plant actually reads on screen: no model was built or rendered, and no repository files were changed."
]

VERDICTS
{"claim": "The present crop is a placeholder: leaf ball r 0.16 (0x6a9a40), orange fruit r 0.09 (0xe08a2e), 4 plants 0.55 m apart in a 1.15 m plot, scaled 25-100%, fruit only at growth 1.", "verdict": "holds", "why": "Re-read src/robots/residents.ts:381 and 406-429 at 803b807. All values match. The leaf ball is also flattened to 0.6 in height."}
{"claim": "Growth is 36 h of island clock = 2.76 real hours; early harvest needs growth >= 0.6 and gives 2 food instead of 4; the plot returns to tilled.", "verdict": "holds", "why": "residents.ts:421, 2889, 2890 and island-time.ts ISLAND_RATE = 365/28; 36/13.036 = 2.76. Not mentioned: src/ui/pov.ts:18 shows the viewer 「収穫まで 1.5日」, so the duration is also on-screen text."}
{"claim": "ハマササゲ is a trailing perennial of sandy beaches from Yakushima to Okinawa, Ogasawara and the tropics; leaflets 3-6 cm, flowers 15-18 mm, pods ripen black.", "verdict": "holds", "why": "Opened the Forestry Agency sheet h244; text and photo match. It says leaflets 3-6 cm. The answer's build size (5-8 x 4-7 cm) follows PROSEA instead and does not say that the Japanese sheet gives smaller leaves."}
{"claim": "Listed without an alien mark on Hatoma, Aragusuku and Kuroshima; on Hatoma a 1977 record, not found in 2013.", "verdict": "unverified", "why": "The main part holds: I rebuilt the table rows of the museum report by coordinates, and Vigna marina has no [帰化] or [栽培逸出] mark in any of the three lists, while S. americanum etc. do. The Hatoma survey detail is unchecked: that row has a single mark (●), but I did not read the legend that says which survey it stands for. Do not repeat the 1977/2013 detail without checking."}
{"claim": "2011 genebank survey: 22 wild accessions, 5 on Ishigaki, 5 on Iriomote, the rest in the Miyako area; pod set, insect damage and wind-blown seawater observations.", "verdict": "holds", "why": "Read in the report text: 5 Ishigaki, 5 Iriomote, 2 Kurima, 7 Miyako, 2 Irabu, 1 Ikema. The wilting sentence is at Nagama hama, Kurima. Useful for the game: a typhoon's salt spray does wilt this plant in places."}
{"claim": "Seeds float at least 30 days with 100% germination, and stay viable after up to 25 years of flotation; the seed coat must be pierced.", "verdict": "holds", "why": "The MDPI text says 'at least 30 days' and '100% germination', with a pinhole made to break dormancy. The JCU title says up to 25 years; its abstract says some of the last seeds were germinated and grown in 2010. '100%' is for artificially pierced seed. PROSEA adds that the unopened inflated pods may themselves float."}
{"claim": "Suits coral-sand soil: common on most Kiribati and Tuvalu atolls, fixes nitrogen, salt tolerant; other legume cover crops do poorly there.", "verdict": "holds", "why": "The ACIAR factsheet 07 says this literally."}
{"claim": "Edible: green pods recommended cooked, seeds grown for food in the Maldives, one database lists no known hazards.", "verdict": "holds", "why": "All three quotes are present, but the case is a little thinner than it sounds. The factsheet is in a leafy-vegetable series and mainly promotes young leaves. The two databases are not independent (theferns cites PROSEA). 'None known' means no report, not a test. Cooking is specified. A USDA germplasm record is reported in a search summary as 'Young pods edible. Mature pods black' (page not opened)."}
{"claim": "Dimensions from PROSEA (petiole 5-11.5, leaflets 5-8.5 x 5-8, flower 1.5-2, peduncle 4-7(-13), pod 4-6 x 1 cm, seed 4.5-6 mm) and tropicalforages (pods 3.5-6 cm x 7-9 mm).", "verdict": "holds", "why": "PROSEA matches literally. The database citing Flora of China gives pods 3.5-6 cm x 8-9 mm with 2-6 seeds. I found no source for the answer's 'some sources up to 8 cm'; drop it. PROSEA adds 6-12 flowers per stalk."}
{"claim": "Sources disagree on ripe pod colour and splitting; the Miyako photo shows dark brown to near-black pods.", "verdict": "overstated", "why": "Colour agrees well enough: the Forestry Agency and PROSEA say black, and genebank Photo 12 shows very dark brown. PROSEA says 'indehiscent' and 'non-shattering'. The contrary Hawaiian page could not be opened by either of us, although a photo caption at theferns reads 'Seedpods opening to show the seed'. Use near-black to dark brown, closed pods."}
{"claim": "Colour samples from photos.", "verdict": "holds", "why": "My own unfiltered boxes on the Forestry Agency photo gave leaf #1E6B07 (shade) to #85D065 (sun), green pod #86CA62, dry pod #3C4131. These agree in hue; the photo is overexposed, so treat them as +/-15%. Problem for use: ripe pod #3A2A1C is almost the same as the plot soil in code (0x4A3527), so dark pods lying on soil would vanish."}
{"claim": "Green pods hang 3-4 together from one stalk end, and flowers stand at the top of the leaf mat.", "verdict": "holds", "why": "Seen at 300 dpi: the inset has 3-4 pods from one point. The main photo has flowers at or just above the leaves, and a cluster with ripe black and green pods together, so mixed ripeness is real."}
{"claim": "Weedy melon fails the no-people rule: a Japanese study concludes it was introduced, and there is no Cucumis in the three island lists; fruit yellow, young fruit bitter.", "verdict": "overstated", "why": "Quotes and the zero hits are correct. But the abstract says 'These results suggest', not concludes, and 'introduced' there concerns lineage. Bitter young fruit is Korean material and does not exclude ripe use. Fujishita's work on wild weedy melons of small Japanese islands was seen only as titles. Rejection is still the safer choice, because native or drift arrival is not shown."}
{"claim": "ツルナ is native, on all three islands and sea-dispersed, but young leaves and stems are what is eaten.", "verdict": "holds", "why": "Three unmarked rows in the museum report; Japanese Wikipedia says 「熟すと水に浮くため、海流散布する」 and that young leaves and stems are picked."}
{"claim": "タシロイモ: pale orange 4-5 cm fruit, leaves to 120 cm wide, poisonous bitter tuber, spread by people, absent from the three lists.", "verdict": "holds", "why": "English Wikipedia text confirms each point, and the report has zero hits. I also found no entry in the Okinawa red data plant text. Wikipedia calls it native to the islands of Southeast Asia; status in Yaeyama remains unestablished."}
{"claim": "ハマナタマメ has 5-10 cm pods; an Okinawan newspaper says it is not used for food; mature seeds of the related C. rosea are to be avoided.", "verdict": "holds", "why": "Ryukyu Shimpo says 「食用には利用されていない」; the Forestry Agency sheet h247 gives pods of 5-10 cm. The eattheweeds page did not open (406), so the toxicity part stays a search summary about a relative."}
{"claim": "Native Solanaceae do not fit: アツバクコ only on the Daito islands; イラブナスビ (red 1 cm berry) only Miyako and Irabu, critically endangered; S. americanum and S. nigrum marked 帰化 on Hatoma.", "verdict": "holds", "why": "Conclusion holds, with corrections. The Okinawa red data book says イラブナスビ ripens 橙赤色 (orange-red), 8-10 mm, is recorded from Miyako, Irabu and Kurima, and 「八重山諸島からは記録されておらず」, which is a stronger reason to reject it. S. miyakojimense is also reported from Taiwan."}
{"claim": "ボタンボウフウ is a leaf crop 60-100 cm tall with 5-9 mm dry fruits; グンバイヒルガオ is a sea-dispersed beach vine with a dry splitting capsule.", "verdict": "unverified", "why": "The ボタンボウフウ page returned an error (429), so I did not confirm its numbers. I opened the グンバイヒルガオ page but did not extract the capsule statement. Neither changes the choice."}
{"claim": "Growth times of relatives: V. luteola flowered about 90 days after sowing, one accession at 50; cowpea extra-early 60-90 days, slowest 210-240.", "verdict": "holds", "why": "Both sources say this. The same cowpea page also says some cultivars start flowering within 30 days and are ready for dry seed 25 days later (about 55 days). The answer left this out, so the true lower bound of the relatives is about 55."}
{"claim": "ハマササゲ sown from seed probably needs about 70-110 days to ripe pods, so 36 island hours is roughly 45-75 times too fast.", "verdict": "overstated", "why": "Arithmetic is right, but the range is narrower than the evidence. V. marina itself has no figure, and relatives span 55 to 240 days. Say 'about 2 to 4 months, inferred from relatives; tens of times too fast'."}
{"claim": "At 1080p with a 40 degree lens a pod is 25 px at 3 m, 15 at 5 m, 9 at 8 m; the present ball is 53 px at 5 m.", "verdict": "wrong", "why": "The arithmetic is right for 40 degrees, but the app's normal lens is 70 degrees (src/main.ts:1383), 84 on a narrow upright screen. Then at 3/5/8 m on a 1080-high picture: pod 13x2.3, 7.7x1.4, 4.8x0.9 px; 2 cm flower 5, 3, 2 px; present ball 46, 28, 17 px; whole plot 296, 177, 111 px. Single pods and flowers are at or below pixel width by 5 m, so legibility is about half what the answer promised and flicker is a real risk."}
{"claim": "Mat height, runners per plant, stage split and flower and pod counts are design estimates.", "verdict": "holds", "why": "Honestly labelled. One internal mismatch: 1-2 cm flowers and pods at these counts will not carry the picture under the real 70 degree lens unless grouped and lifted above the leaves."}