# Scanned models: sources and licences

Every asset here is CC0 / public domain, downloaded without an account. Raw downloads were parsed with our own Node
code (`tools/gltf.mjs`, `tools/img.mjs`) and reprocessed by `tools/prep-model.mjs`; nothing from them was executed.

* **Poly Haven** (https://polyhaven.com, licence page https://polyhaven.com/license): every asset is released under
  CC0 1.0. Fetched from `https://api.polyhaven.com/files/<id>` (glTF variant, 1k textures; 2k for `gothic_statue` and
  `marble_bust_01`).
* **Smithsonian Open Access 3D** (https://3d.si.edu, API `https://3d-api.si.edu`): only objects whose Open Access record
  (`https://api.si.edu/openaccess/api/v1.0/content/<record>`) carries `"usage": {"access": "CC0"}` were used, and only
  uncompressed (non-Draco) GLB files. The "(c) Smithsonian, all rights reserved" line in the package's document.json is the
  generator's boilerplate; the record's CC0 statement governs.

| ids | source | licence | author |
|---|---|---|---|
| WoodenChair_01 | https://polyhaven.com/a/WoodenChair_01 | CC0 (Poly Haven) | Jake Mobley |
| antique_ceramic_vase_01 | https://polyhaven.com/a/antique_ceramic_vase_01 | CC0 (Poly Haven) | James Ray Cock |
| boulder_01 | https://polyhaven.com/a/boulder_01 | CC0 (Poly Haven) | Rico Cilliers |
| branch_a, branch_b, branch_c | https://polyhaven.com/a/dry_branches_medium_01 | CC0 (Poly Haven) | Rico Cilliers |
| bull_head | https://polyhaven.com/a/bull_head | CC0 (Poly Haven) | Tina |
| candelabrum, candleholder_double, candlestick_brass | https://polyhaven.com/a/brass_candleholders | CC0 (Poly Haven) | Tina |
| dandelion_a … dandelion_e | https://polyhaven.com/a/dandelion_01 | CC0 (Poly Haven) | Rob Tuytel, Rico Cilliers |
| dead_tree_trunk | https://polyhaven.com/a/dead_tree_trunk | CC0 (Poly Haven) | Rob Tuytel |
| fern_02_a … fern_02_d | https://polyhaven.com/a/fern_02 | CC0 (Poly Haven) | Rob Tuytel, Rico Cilliers |
| forearm_hand | https://3d.si.edu/object/3d/3d_package:7f2659ba-2953-47a5-9358-921da9b0ce16 | CC0 (Smithsonian Open Access, record edanmdm:saam_1968.155.136) | Hiram Powers (sculptor); Smithsonian American Art Museum |
| gothic_statue | https://polyhaven.com/a/gothic_statue | CC0 (Poly Haven) | Benny Weimer |
| greek_slave | https://3d.si.edu/object/3d/3d_package:8edffe56-c358-4c3a-a61f-019f615ccef0 | CC0 (Smithsonian Open Access, record edanmdm:saam_1968.155.8) | Hiram Powers (sculptor); Smithsonian American Art Museum |
| horse_head | https://polyhaven.com/a/horse_head | CC0 (Poly Haven) | Tina |
| horse_statue_01 | https://polyhaven.com/a/horse_statue_01 | CC0 (Poly Haven) | Rico Cilliers |
| lantern_chandelier_01 | https://polyhaven.com/a/lantern_chandelier_01 | CC0 (Poly Haven) | Kirill Sannikov |
| lion_head | https://polyhaven.com/a/lion_head | CC0 (Poly Haven) | Tina |
| marble_bust_01 | https://polyhaven.com/a/marble_bust_01 | CC0 (Poly Haven) | Rico Cilliers |
| metal_jug | https://polyhaven.com/a/metal_jug | CC0 (Poly Haven) | Anzor Lezhava |
| nettle_tall_a/b, nettle_med_a/b, nettle_small_a/b | https://polyhaven.com/a/nettle_plant | CC0 (Poly Haven) | Rob Tuytel, Rico Cilliers |
| old_bed_frame | https://polyhaven.com/a/old_bed_frame | CC0 (Poly Haven) | Luca B |
| rock_moss_a … rock_moss_f | https://polyhaven.com/a/rock_moss_set_01 | CC0 (Poly Haven) | Kless Gyzen |
| rock_moss_g … rock_moss_m | https://polyhaven.com/a/rock_moss_set_02 | CC0 (Poly Haven) | Kless Gyzen |
| root_cluster_01 | https://polyhaven.com/a/root_cluster_01 | CC0 (Poly Haven) | Jenelle van Heerden, Rico Cilliers |
| shrub_04 | https://polyhaven.com/a/shrub_04 | CC0 (Poly Haven) | Rico Cilliers |
| shrub_sorrel_01 | https://polyhaven.com/a/shrub_sorrel_01 | CC0 (Poly Haven) | Rico Cilliers |
| street_rat | https://polyhaven.com/a/street_rat | CC0 (Poly Haven) | Sean Buckley |
| tree_stump_01 | https://polyhaven.com/a/tree_stump_01 | CC0 (Poly Haven) | Rob Tuytel |
| weed_02_a … weed_02_e | https://polyhaven.com/a/weed_plant_02 | CC0 (Poly Haven) | Rob Tuytel, Rico Cilliers |
| wine_barrel_01 | https://polyhaven.com/a/wine_barrel_01 | CC0 (Poly Haven) | James Ray Cock |
| wooden_candlestick | https://polyhaven.com/a/wooden_candlestick | CC0 (Poly Haven) | Josh Dean |

## Left out, and why

Hard rules: no recognisable real persons, no religious figures or objects of a living religion, no national / political /
occult symbols, nothing sacred to a living culture; when in doubt, out.

| candidate | source | reason |
|---|---|---|
| Lincoln, Washington, Jackson, Garfield, Hayes, Roosevelt, Tecumseh, Helen Waterston busts / life masks; "The Fugitive's Story" | Smithsonian | real, recognisable persons |
| Buddha figures (several) | Smithsonian | religious figures of a living religion |
| Sunstone capital (Nauvoo temple) | Smithsonian | sacred architecture of a living religion |
| "The Old Arrow Maker" | Smithsonian | depicts a living culture (Indigenous), too close to the rule |
| "Kneeling winged monster" | Smithsonian | in doubt (possible ritual / mythological-cult reading) |
| "Figure of a Dancer" (chndm_1910-41-1) | Smithsonian | no CC0 Open Access record found |
| "Poor Cupid" 3D package (saam_1983.95.182) | Smithsonian | its CC0 record is a different object: licence of the scan not confirmed (download deleted) |
| "Woman and Child" | Smithsonian | licence not verifiable |
| "Girl Skating" | Smithsonian | Draco-compressed GLB only |

Judgement calls kept (flagged for the owner): `gothic_statue` is an allegorical, veiled and crowned figure in chains with a
book and an anchor-like blade — no halo, cross or other religious attribute. `greek_slave` is Powers' secular allegorical
figure; the original composition hangs a small locket and cross on the drapery post beside her. At the scan's resolution it
is an indistinct lump in the folds, but if the rule is read strictly, drop the id (and `forearm_hand`, its study) from the
zone or erode that spot (`models.erode(id, { spots: [{ at: [...] }] })`).
