# Riset SketchUp: toolbar, menu, fitur, keluhan UX, dan prioritas Sibambo

**Versi 1.0 · 12 Oktober 2026 · Asia/Jakarta.** Riset untuk arah produk; bukan MASTER IMPLEMENTATION PLAN dan bukan otorisasi implementasi seluruh backlog. Bug underside sudah dikerjakan terpisah: [summary v1.9](../implementation-summary/IMPLEMENTATION_SUMMARY_2026-10-12_EDITOR-SKETCHUP-INTERACTION-001_v1.9.md), commit Editor `5388047f19ca5f72b438cdb1fcaae4fdd7f7c103`.

## Cakupan dan cara membaca

Tujuan produk: pengguna dapat menyelesaikan pekerjaan modeling dan dokumentasi yang sekarang mereka lakukan di SketchUp, kemudian mendapatkan interaksi yang lebih konsisten, penyimpanan yang aman, dan biaya komputasi yang terukur. Menambahkan tombol saja belum membuktikan penggantian workflow.

Riset memakai tujuh screenshot pengguna, Help Center resmi, release notes Desktop 2026/2026.2, referensi SDK resmi, dan laporan orang pertama di SketchUp Community. Baseline dokumentasi yang diperiksa termasuk **Desktop 2026.2**, bukan hasil identifikasi versi aplikasi pada screenshot. Platform, paket langganan, ekstensi terpasang, dan konteks seleksi dapat mengubah isi menu. [Antarmuka resmi](https://help.sketchup.com/en/sketchup/user-interface), [release notes 2026.2](https://help.sketchup.com/en/sketchup-desktop-20262).

Dua lampiran mempertahankan cakupan agar agent berikutnya tidak mulai dari nol:

- [Inventaris CSV: 597 entri dalam 88 kelompok](SKETCHUP_FEATURE_INVENTORY_2026-10-12.csv): capability, subperilaku, platform, sumber, prioritas kelompok, dan status audit Editor. Beberapa perilaku muncul pada produk berbeda; angka ini **bukan 597 fitur unik yang sudah diverifikasi satu per satu**.
- [Snapshot indeks resmi: 747 URL unik](SKETCHUP_OFFICIAL_DOC_INDEX_2026-10-12.json), termasuk 198 URL di bagian `/en/sketchup/`. Ini indeks navigasi yang diambil dari situs resmi, termasuk administrasi, troubleshooting, dan produk historis; bukan klaim telah membaca 747 artikel. Sumber pengambilan: [Help Center](https://help.sketchup.com/en/sketchup/toolbars).

Pada CSV, `BODY_REFERENCE` berarti isi artikel rujukan telah diperiksa untuk keluarga tersebut; `INDEX_REFERENCE` berarti rujukan ditemukan pada navigasi resmi dan detailnya belum seluruhnya dibaca. Keduanya belum merupakan tes kesetaraan. `NOT_AUDITED` berarti implementasi Sibambo belum diperiksa untuk kemampuan itu, bukan otomatis tidak ada. Daftar adalah inventaris cakupan dengan kedalaman bukti yang terlihat.

## 1. Toolbar pada screenshot, urutan kiri → kanan

Identifikasi visual dicocokkan dengan dokumentasi. Isi dropdown tertutup tidak terlihat di screenshot; alternatif tool berikut berasal dari dokumentasi, bukan asumsi bahwa semua sedang aktif.

| Kontrol | Fungsi untuk desainer | Sumber resmi |
| --- | --- | --- |
| Search | Menemukan tool, perintah, konsep, ekstensi | [Search](https://help.sketchup.com/en/sketchup/search-tools-commands-and-extensions) |
| Select / dropdown Lasso | Memilih face, edge, objek; seleksi area | [Selection](https://help.sketchup.com/en/sketchup/selecting-geometry) |
| Eraser | Menghapus edge/geometry; modifier untuk hide/soften | [Drawing basics](https://help.sketchup.com/en/sketchup/introducing-drawing-basics-and-concepts) |
| Line / Freehand | Membuat edge dan loop tertutup | [Freehand](https://help.sketchup.com/en/sketchup/drawing-freehand-shapes) |
| Arc | Arc pusat, 2 titik, 3 titik, Pie | [Arcs](https://help.sketchup.com/en/sketchup/drawing-arcs) |
| Rectangle / bentuk | Rectangle, Rotated Rectangle, Circle, Polygon | [Shapes](https://help.sketchup.com/en/sketchup/drawing-basic-shapes) |
| Push/Pull | Ekstrusi dan pengurangan face planar | [Push/Pull](https://help.sketchup.com/en/sketchup/pushing-and-pulling-shapes-3d) |
| Offset | Membuat batas sejajar untuk ketebalan/profil | [Offset](https://help.sketchup.com/en/sketchup/offsetting-line-existing-geometry) |
| Move | Memindah, menyalin, merenggangkan geometry, array linear | [Move](https://help.sketchup.com/en/sketchup/moving-entities-around) |
| Rotate | Rotasi, copy berotasi, array radial | [Rotation/arrays](https://help.sketchup.com/en/sketchup/flipping-mirroring-rotating-and-arrays) |
| Scale | Skala seragam/nonseragam dan dimensi | [Scale](https://help.sketchup.com/en/sketchup/scaling-your-model-or-parts-your-model) |
| Flip | Pencerminan terhadap bidang | [Flip](https://help.sketchup.com/en/sketchup/flipping-mirroring-rotating-and-arrays) |
| Tape Measure | Mengukur serta membuat construction guides | [Precision](https://help.sketchup.com/en/sketchup/measuring-angles-and-distances-model-precisely) |
| Paint Bucket | Material, warna, tekstur, sampling | [Materials](https://help.sketchup.com/en/sketchup/adding-colors-and-textures-materials) |
| Orbit | Memutar pandangan kamera | [Camera](https://help.sketchup.com/en/sketchup/viewing-model) |
| Pan | Menggeser pandangan kamera | [Camera](https://help.sketchup.com/en/sketchup/viewing-model) |
| Zoom | Memperbesar/memperkecil pandangan | [Camera](https://help.sketchup.com/en/sketchup/viewing-model) |
| Zoom Extents | Membingkai keseluruhan model | [Camera](https://help.sketchup.com/en/sketchup/viewing-model) |
| 3D Warehouse | Mengambil/berbagi model dan aset | [3D Warehouse](https://help.sketchup.com/en/3d-warehouse/3d-warehouse) |
| Extension Warehouse | Menemukan dan memasang ekstensi | [Extension Warehouse](https://help.sketchup.com/en/extension-warehouse/extension-warehouse) |
| Send to LayOut | Membuka model sebagai viewport dokumen | [Send to LayOut](https://help.sketchup.com/en/sketchup/sending-sketchup-model-layout) |
| SketchUp AI | Akses AI Assistant dan workflow AI | [AI Assistant dan ikon resmi](https://help.sketchup.com/en/ai-assistant) |
| Account | Akun dan akses layanan; bukan tool geometri | [Account management](https://help.sketchup.com/en/accounts-and-administration) |

Toolbar bawaan yang juga masuk cakupan: Add Location, Camera, Classifier, Construction, Drawing, Dynamic Components, Edit, Getting Started, Large Tool Set, Measurements, Principal, Sandbox, Section, Shadows, Solid Tools, Standard, Styles, Tags, Trimble Connect, Views, Warehouse. Ada pula palette Advanced Camera Tools sesuai platform/instalasi. [Daftar resmi toolbar](https://help.sketchup.com/en/sketchup/toolbars).

## 2. Semua tray pada screenshot dan panel lain

| Panel | Kemampuan yang harus dicakup | Nilai utama |
| --- | --- | --- |
| Tags | Visibility, folder, pencarian, warna, dashes, assignment | Mengendalikan kompleksitas; tag tidak menggantikan isolasi geometry. [Tags](https://help.sketchup.com/en/sketchup/controlling-visibility-tags) |
| Materials | Koleksi, in-model, pilih/edit, sample, texture scale/position, opacity, PBR | Memilih dan merevisi finishing. [Materials](https://help.sketchup.com/en/sketchup/adding-colors-and-textures-materials) |
| Components | Browser, instance/definition, replace/reload, edit, statistics, Dynamic/Live | Furnitur dan modul berulang. [Components](https://help.sketchup.com/en/sketchup/components) |
| Styles | Preset, edit/mix, face/edge/background, watermark, AO | Presentasi dan performa tampilan. [Styles](https://help.sketchup.com/en/sketchup/creating-and-editing-style) |
| Environments | HDRI/OpenEXR, lighting/background, orientasi dan pengaturan | Preview pencahayaan. [Environments](https://help.sketchup.com/en/sketchup/adding-environment-to-models) |
| Shadows | Waktu/tanggal/zona, light/dark, faces/ground/edges | Studi matahari. [Shadows](https://help.sketchup.com/en/sketchup/casting-real-world-shadows) |
| Advanced Shadows | Analisis rentang waktu dan hasil spasial melalui Analysis Hub | Studi paparan matahari lebih lanjut; tombol di screenshot cocok dengan fitur 2026.2. [Analysis Hub](https://help.sketchup.com/en/extending-sketchup/analysis-hub) |
| Scenes | View tersimpan dengan pilihan properti dan pembaruan | Presentasi, potongan, output konsisten. [Scenes](https://help.sketchup.com/en/sketchup/creating-scenes) |
| Instructor | Panduan tool dan modifier sesuai konteks | Membantu belajar tanpa meninggalkan model. [Trays](https://help.sketchup.com/en/sketchup/dialog-boxes-and-trays) |
| Entity Info | Tipe, nama, tag, material, ukuran/area/volume yang relevan | Inspeksi dan perubahan properti. [Entity Info](https://help.sketchup.com/en/sketchup/inspecting-entity) |

Shadows dan Advanced Shadows di atas adalah dua kemampuan pada panel yang sama; screenshot memuat **sembilan tray utama**. Panel tambahan yang tidak tampak: Outliner, Fog, Match Photo, Soften Edges, dan Overlays. Outliner sangat penting untuk model bertingkat. [Daftar tray](https://help.sketchup.com/en/sketchup/dialog-boxes-and-trays), [Outliner](https://help.sketchup.com/en/sketchup/working-hierarchies-outliner).

## 3. Semua menu utama: peta kemampuan

Kesembilan menu Windows yang tampak sudah tercakup. Tabel ini memetakan tanggung jawab menu dan command families; bukan dump verbatim setiap menu pada satu instalasi. Nama/lokasi item yang bergantung versi, OS, SKU, seleksi, atau ekstensi harus dicatat saat audit parity per versi. [Menu bar resmi](https://help.sketchup.com/en/sketchup/user-interface).

| Menu | Cakupan yang harus dipertahankan dalam backlog |
| --- | --- |
| File | New/template; Open/recent; Save/Save As/copy/revert; import/export; model cloud/share; Send to LayOut; print dan output. [File saving](https://help.sketchup.com/en/sketchup/saving-model), [interoperability](https://help.sketchup.com/en/sketchup/using-sketchup-data-other-modeling-programs-or-tools) |
| Edit | Undo/Redo; Cut/Copy/Paste/Paste in Place; Delete; selection; hide/unhide; lock; Group/Component; edit context dan operasi entity yang tersedia. [Editing](https://help.sketchup.com/en/sketchup/erasing-and-undoing), [Groups](https://help.sketchup.com/en/sketchup/grouping-geometry), [Context actions](https://help.sketchup.com/en/context-menu-items-entities) |
| View | Toolbar/panel dan scene tabs; axes/guides; hidden geometry/objects; face/edge display; shadows/fog; section display; animation/view presentation. [Toolbars](https://help.sketchup.com/en/sketchup/toolbars), [Styles](https://help.sketchup.com/en/sketchup/creating-and-editing-style) |
| Camera | Standard views; parallel/perspective/two-point; Orbit/Pan/Zoom/Window/Extents; view history; field of view; Position Camera/Look Around/Walk. [Viewing](https://help.sketchup.com/en/sketchup/viewing-model), [Walk](https://help.sketchup.com/en/sketchup/walking-through-model) |
| Draw | Line/Freehand; Rectangle/Rotated Rectangle/Circle/Polygon; empat Arc; membuat/split face dari edge; keluarga Sandbox pada instalasi terkait. [Shapes](https://help.sketchup.com/en/sketchup/drawing-basic-shapes), [Terrain](https://help.sketchup.com/en/sketchup/modeling-terrain-and-other-rounded-shapes) |
| Tools | Select/Lasso/Eraser/Paint; Move/Rotate/Scale/Flip; Push/Pull/Follow Me/Offset; Tape/Protractor/Axes; Text/3D Text/Dimensions; Section Plane; Solid Tools; component interaction. [Modeling](https://help.sketchup.com/en/sketchup/modeling-complex-3d-shapes-solid-tools), [Annotations](https://help.sketchup.com/en/sketchup/adding-text-labels-and-dimensions-model) |
| Window | Model Info; Preferences; tray/dialog management; unit/template/graphics/shortcut configuration. Pengelola ekstensi/console dapat berpindah lokasi antargenerasi. [Preferences](https://help.sketchup.com/en/sketchup/preferences), [Trays](https://help.sketchup.com/en/sketchup/dialog-boxes-and-trays) |
| Extensions | Command ekstensi, install/manage/migrate, AI Assistant, Analysis Hub, Scan dan integrasi yang terpasang. Isinya dinamis. [Extensions](https://help.sketchup.com/en/extension-warehouse/extension-warehouse), [AI](https://help.sketchup.com/en/ai-assistant) |
| Help | Search, bantuan/pembelajaran, informasi produk dan dukungan, akses Instructor sesuai versi. [Search](https://help.sketchup.com/en/sketchup/search-tools-commands-and-extensions) |

Menu konteks juga bagian parity: tindakan selection; edge/curve divide/explode/center; face orientation/intersection/texture/area; group/component edit/unique/reload/axes/scale/lock; image reload/export/material; text/dimension styling; section slice/reverse/align. **Modify Face** saat ini didokumentasikan melalui Live Component: Chamfer, Fillet, Inflate, Twist, Wave. Jangan menyebutnya fillet B-rep universal pada semua face/versi. [Entity context menus](https://help.sketchup.com/en/context-menu-items-entities).

Menu aplikasi macOS dan toolbar web/iPad perlu matriks tersendiri. Fungsi sama belum berarti susunan menu sama. Ribuan kemungkinan command ekstensi pihak ketiga merupakan cakupan ekosistem terbuka, bukan daftar menu bawaan yang berhingga.

## 4. Inventaris kemampuan di luar screenshot

CSV memecah daftar berikut menjadi entri individual dengan ID. Setiap kelompok tetap harus mempunyai bukti workflow ketika diimplementasikan.

| Keluarga / ID CSV | Cakupan yang perlu dicapai | Rujukan |
| --- | --- | --- |
| FILE, CLIP, TEMPLATE, UNITS | Dokumen lokal, templates, satuan/precision, history, clipboard antar model, backup/recovery, versi file | [Saving](https://help.sketchup.com/en/sketchup/saving-model), [Templates](https://help.sketchup.com/en/sketchup/setting-templates), [Units](https://help.sketchup.com/en/managing-units-measurement) |
| UI, SHORTCUT, SEARCH, OVERLAY, ADMIN | Layout panel, shortcut kustom, command search, contextual help, graphics, accessibility, migrasi workspace | [Preferences](https://help.sketchup.com/en/sketchup/preferences), [Accessibility](https://help.sketchup.com/en/sketchup/accessibility-0), [Shortcuts](https://help.sketchup.com/en/creating-and-editing-shortcuts) |
| SELECT, ERASE, LINE, INFER, MEASURE, GUIDE, AXES | Seleksi, sticky geometry, face healing/split, snapping endpoint/midpoint/center/intersection/tangent, axis/plane locks, guides, coordinate frame | [Drawing/inference concepts](https://help.sketchup.com/en/sketchup/introducing-drawing-basics-and-concepts), [Guides](https://help.sketchup.com/en/using-guides) |
| SHAPE, ARC, FREEHAND, PUSHPULL, OFFSET | Primitive, lengkungan, subdivision, ekstrusi positif/negatif, repeated distance, nested loops, bukaan | [Push/Pull](https://help.sketchup.com/en/sketchup/pushing-and-pulling-shapes-3d), [Offset](https://help.sketchup.com/en/sketchup/offsetting-line-existing-geometry) |
| MOVE, ROTATE, SCALE, FOLLOW | Move/copy, linear/radial arrays, stretch, mirror, dimensional scaling, profile sweep | [Arrays](https://help.sketchup.com/en/sketchup/flipping-mirroring-rotating-and-arrays), [Follow Me](https://help.sketchup.com/en/sketchup/extruding-follow-me) |
| GROUP, COMP, TREE, TAGS, DASH, ENTITY, SNAPS | Isolasi/nesting, reusable instances, Outliner, visibility/folders, dashes, properties, pemasangan komponen | [Groups](https://help.sketchup.com/en/sketchup/grouping-geometry), [Snaps](https://help.sketchup.com/en/sketchup/snaps), [Entity Info](https://help.sketchup.com/en/sketchup/inspecting-entity) |
| DYNAMIC, LIVE, MODIFY, CREATOR | Parametric attributes/formulas/functions/operators, configure/redraw/interact, repeats, grips; authoring Live Components; face modifiers | [Dynamic reference](https://help.sketchup.com/en/sketchup/referencing-dynamic-component-attributes-functions-html-tags-and-operators), [Live Components](https://help.sketchup.com/en/sketchup-live-components), [Creator](https://help.sketchup.com/en/trimble-creator) |
| CAM, WALK, ACT | Navigasi, projection/FOV, walkthrough, advanced film-camera workflow | [Camera](https://help.sketchup.com/en/sketchup/viewing-model), [Walk](https://help.sketchup.com/en/sketchup/walking-through-model) |
| EDGES, FACE, STYLE, MATERIAL, UV, ENV, AO, FOG, PHOTO | Face orientation, soften/smooth/hide, styles, PBR/texture placement, HDRI, AO/fog, Match Photo | [Materials](https://help.sketchup.com/en/sketchup/adding-colors-and-textures-materials), [UV](https://help.sketchup.com/en/sketchup/positioning-textures), [Photo Match](https://help.sketchup.com/en/sketchup/matching-photo-model-or-model-photo) |
| SCENE, ANIM, SHADOW, SECTION, ANNOT, PRINT | View presets, animation, sun studies, cut/fill/slice, text/dimensions, print/3D-print workflow | [Scenes](https://help.sketchup.com/en/sketchup/creating-scenes), [Sections](https://help.sketchup.com/en/sketchup/slicing-model-peer-inside), [Printing](https://help.sketchup.com/en/sketchup/printing-views-sketchup) |
| TERRAIN, GEO | Terrain from contour/grid, Smoove, Stamp, Drape, Add Detail, Flip Edge; imagery/georeferencing | [Terrain](https://help.sketchup.com/en/sketchup/modeling-terrain-and-other-rounded-shapes), [Add Location](https://help.sketchup.com/en/sketchup/add-location-sketchup-desktop-0) |
| SOLID | Outer Shell, Union, Subtract, Trim, Intersect, Split; solid validity dan Solid Inspector pada Web berbayar | [Solid Tools](https://help.sketchup.com/en/sketchup/modeling-complex-3d-shapes-solid-tools) |
| CAD, FORMATS | CAD, mesh, image, BIM, AR, print interchange; units/origin/material/instances | [Format matrix](https://help.sketchup.com/en/sketchup/using-sketchup-data-other-modeling-programs-or-tools), [GLB](https://help.sketchup.com/en/sketchup/working-gltf-files) |
| BIM, QTY | IFC classification/properties, schemas, SKC, quantities and attribute reports | [Classification](https://help.sketchup.com/en/sketchup/classifying-objects), [Reports](https://help.sketchup.com/en/sketchup/generate-report) |
| WAREHOUSE | Model/material/environment discovery, collections, catalogs, upload/download, metadata | [3D Warehouse](https://help.sketchup.com/en/3d-warehouse/3d-warehouse) |
| EXT, API, CAPI | Extension management, version migration, Ruby API/Console, observers/custom tools, native SDK/interchange | [Ruby API](https://help.sketchup.com/en/sketchup/developing-tools-sketchup-ruby-api-and-console), [C API](https://extensions.sketchup.com/developers/sketchup_c_api/sketchup/index.html) |
| CONNECT | Cloud projects, private/public sharing, access control, comments/measurements/live viewing | [Collaborate](https://help.sketchup.com/en/collaborate-sketchup) |
| LAYDOC, LAYDRAW, LAYMODEL, LAYANNOT, LAYOUTPUT | Drawing sheets, model viewports/scenes/scale, linked references, raster/vector/hybrid, dimensions, Auto-Text, Scrapbooks, tables, print/PDF/CAD | [LayOut tools](https://help.sketchup.com/en/layout/layout-tools), [Model viewports](https://help.sketchup.com/en/layout/sketchup-models-layout) |
| WEB, IPAD | Browser and touch/Pencil workflows, Autoshape, Markup, AR, presentation, file/version management, platform-specific panels | [Web](https://help.sketchup.com/en/sketchup-web/web-features), [iPad](https://help.sketchup.com/en/sketchup-ipad/primary-sketchup-ipad-tools) |
| SCAN, SCANSPACE, SPLAT, REVIT, CIVIL | Point clouds, capture/scan conversion, splats, RVT ingestion, civil field-data integration | [Scan Essentials](https://help.sketchup.com/en/scan-essentials-sketchup/using-scan-essentials), [Scan Space](https://help.sketchup.com/en/sketchup-labs/scan-space), [Revit](https://help.sketchup.com/en/extending-sketchup/revit-interoperability), [Civil](https://help.sketchup.com/en/site-contractor-extension-overview) |
| ANALYSIS, PREDESIGN, SEFAIRA, VRAY | Solar/daylight studies, climate-led design, building-energy analysis, photoreal renderer integration | [Analysis Hub](https://help.sketchup.com/en/extending-sketchup/analysis-hub), [PreDesign](https://help.sketchup.com/en/predesign-sketchup), [Sefaira](https://help.sketchup.com/en/extending-sketchup/sefaira), [V-Ray](https://help.sketchup.com/en/vray-sketchup) |
| AI, AIRENDER, AIMAT | Contextual AI help, generated 3D objects, image-based generation, render/inpainting workflow, generated materials, gallery/export | [Assistant](https://help.sketchup.com/en/ai-assistant), [AI Render](https://help.sketchup.com/en/sketchup-ai-render), [AI Materials](https://help.sketchup.com/en/sketchup/ai-materials) |
| HEALTH, STYLEBUILDER, VIEWER | Statistics/purge/diagnostics, custom line-style authoring, presentation/viewer capabilities, historical product coverage | [Performance](https://help.sketchup.com/en/sketchup/improving-performance), [Style Builder](https://help.sketchup.com/en/style-builder/style-builder), [Desktop Viewer retirement](https://help.sketchup.com/en/accounts-and-administration/end-support-viewer-desktop) |

### Batas kompatibilitas yang mudah salah dibaca

- **Import ≠ export.** Daftar resmi mencakup DWG/DXF, gambar, STL, DAE, 3DS, DEM/DDF, FBX, KMZ, OBJ, WRL, XSI, IFC, USDZ dan GLTF; arah dukungan/platform/edition berbeda. Untuk GLTF, halaman detail mendokumentasikan **GLB**, sehingga salah ketik pada tabel ringkasan tidak disalin sebagai ekstensi file. [Matrix](https://help.sketchup.com/en/sketchup/using-sketchup-data-other-modeling-programs-or-tools), [GLTF detail](https://help.sketchup.com/en/sketchup/working-gltf-files).
- **LayOut adalah companion app.** Trim/Extend/Fillet/Chamfer drafting 2D di LayOut bukan bukti fillet solid universal di SketchUp. [LayOut tools](https://help.sketchup.com/en/layout/layout-tools).
- **Collaborate bukan bukti simultaneous geometry co-editing.** Fitur yang diverifikasi adalah sharing, viewer interaction, komentar, dan pembaruan tampilan. [Sharing](https://help.sketchup.com/en/sharing-model).
- **Point cloud bukan geometry biasa di SKP.** Scan Essentials mendukung RWP/TZF/E57/LAS/LAZ/PLY dan menyimpan referensi ke sumber cloud. Dependency/relocation harus ikut dicatat pada parity. [Scan loading](https://help.sketchup.com/en/scan-essentials-sketchup/using-scan-essentials).
- **Labs ≠ stable core.** Advanced Shadows adalah fitur resmi Analysis Hub; analisis pencahayaan lain yang didokumentasikan masih diberi label Labs. Live Components/Creator, splats dan capture juga harus mempunyai status versi masing-masing. [Analysis Hub](https://help.sketchup.com/en/extending-sketchup/analysis-hub), [Labs](https://help.sketchup.com/en/sketchup-labs).
- **Dokumen historis bukan produk aktif.** Desktop Viewer berhenti tersedia untuk download mulai 22 April 2025. Kemampuan viewing tetap relevan, tetapi tidak dimasukkan sebagai produk Desktop Viewer aktif. [Pemberitahuan resmi](https://help.sketchup.com/en/accounts-and-administration/end-support-viewer-desktop).
- **Ruby/SKP compatibility perlu bukti tersendiri.** Menyediakan API plugin baru tidak otomatis menjalankan extension Ruby lama; reader BOMC bukan SKP writer. SDK resmi merupakan referensi integrasi, bukan bukti kompatibilitas produk kita. [C API](https://extensions.sketchup.com/developers/sketchup_c_api/sketchup/index.html).

## 5. Keluhan forum → peluang perbaikan

Laporan berikut adalah pengalaman pengguna dalam konteks tertentu, bukan prevalensi seluruh pengguna dan bukan bukti setiap masalah masih ada di build terbaru. Kolom improvement adalah usulan Sibambo, **belum diimplementasikan**. Tanggal adalah tanggal posting/thread yang diperiksa, bukan tanggal pengukuran kita.

| ID | Laporan dan konteks | Status bukti | Improvement yang bernilai / bukti hasil yang dibutuhkan |
| --- | --- | --- | --- |
| UX01 | [Inference memburuk](https://forums.sketchup.com/t/inferencing-has-gotten-worse/346738), 7 Mei 2026: snap terlihat benar tetapi commit meleset saat modeling cepat; pengajar juga melaporkan pada komputer mahasiswa | Laporan orang pertama dan balasan; tidak mereproduksi lokal | Preview dan commit memakai target yang sama; uji gerakan cepat, hidden geometry, active context, endpoint/midpoint |
| UX02 | [Scaling/inference tersentak](https://forums.sketchup.com/t/how-to-deal-with-jerkiness-or-undesired-snapping-as-though-there-were-an-inference/349187), Agustus 2026 | Kasus interaction tertentu | Lock/filter inference yang jelas; precision entry tidak dilawan snapping |
| UX03 | [Selection lag setelah pan](https://forums.sketchup.com/t/selection-tool-lags-unless-i-pan-on-the-screen/315969), Februari 2025; kamera/paint target terasa tidak sinkron | Laporan versi 2025 | Picking memakai camera pose/frame terbaru; aksi tidak boleh mengenai face berbeda dari highlight |
| UX04 | [Autosave membekukan interactive tool](https://forums.sketchup.com/t/autosave-interactive-tools-and-more/344680), Fredo6, 14 Februari 2026 | Feature request berbasis pengalaman; belum bukti solusi resmi | Snapshot/save di luar input kritis; history recovery berversi; ukur input latency selama save |
| UX05 | [Model makin boggy sepanjang sesi](https://forums.sketchup.com/t/sketchup-2026-gets-boggy-over-time-when-using-new-graphics-engine/348205), Juli 2026 | Dugaan penyebab/memory dari forum tidak diadopsi sebagai fakta | Long-session benchmark; pantau CPU/GPU memory setelah edit/delete/Undo/close; disposal dan cache bounded |
| UX06 | [Startup hampir dua menit](https://forums.sketchup.com/t/sketchup-2026-taking-nearly-2-minutes-to-open/347883), Juni 2026 | Satu lingkungan; bukan benchmark umum SketchUp | Cold/warm boot terpisah; ukur first editable frame dan kerja startup yang menahan interaksi |
| UX07 | [Geometri lambat saat material editor terbuka](https://forums.sketchup.com/t/very-slow-geometry-generation-in-v2026-when-the-material-editor-is-open/346922/5), Mei 2026 | Kondisi panel/system tertentu | Panel tidak meregenerasi thumbnail seluruh model pada setiap pointer move; benchmark panel terbuka/tertutup |
| UX08 | [Lag pada tugas desain](https://forums.sketchup.com/t/urgent-help-please-sketchup-super-laggy-assignment-due/346554), Mei 2026; aset berat | Kasus model tertentu | Info biaya aset sebelum insert, instance sharing, rendering adaptif; detail penuh tetap tersimpan |
| UX09 | [Drawing terasa hilang setelah aset berat](https://forums.sketchup.com/t/drawing-is-gone/341867), November 2025 | Diagnosis forum tergantung file | Asset audit: polygon/edge/texture cost; isolate/zoom selection dan recover camera tanpa menghapus kerja |
| UX10 | [Tray lepas/di luar layar](https://forums.sketchup.com/t/window-tray-redock-tray/346273), April 2026; multi-monitor | Kasus Windows | Restore workspace yang mudah; clamp panel ke layar aktif; uji perubahan monitor/DPI |
| UX11 | [Sulit dock Default Tray](https://forums.sketchup.com/t/cant-dock-the-default-tray/345340), Maret 2026 | Balasan memuat panduan docking; bukan otomatis bug universal | Drop target terlihat, reset panel, keyboard navigation; uji tugas docking tanpa panduan eksternal |
| UX12 | [Custom toolbar LayOut sulit ditemukan](https://forums.sketchup.com/t/custom-toolbar-in-layout-2026/341953), November 2025 | Discoverability dari fitur yang sudah ada | Search dapat menemukan customize toolbar/shortcut; perubahan workspace bisa disimpan dan dipulihkan |
| UX13 | [Permintaan dark mode](https://forums.sketchup.com/t/can-dark-mode-extension-be-released/349839), September 2026 | Permintaan; tidak menyimpulkan seluruh produk tidak punya tema gelap | Tema konsisten termasuk popup/tray; contrast dan ikon tidak hanya mengandalkan warna |
| UX14 | [Material Edit mencuri focus viewport](https://forums.sketchup.com/t/skp-2025-bug-undocked-materials-edit-tab-steals-focus-from-viewport/316543), 2025 | Historical regression report | Ownership keyboard jelas; Escape/Space/shortcut kembali ke canvas tanpa merusak text input |
| UX15 | [Pencarian material pasca-upgrade](https://forums.sketchup.com/t/materials-in-2025/323431), April 2025 | Perubahan library/workflow | Catalog searchable dengan migrasi/local favorites; bahan pengguna tidak hilang karena UI/library berubah |
| UX16 | [Editing material pada nested groups](https://forums.sketchup.com/t/mac-edit-material-2025/337267), Agustus 2025 | Platform/context-specific | Tampilkan level material inheritance; sample/paint target harus dapat diprediksi |
| UX17 | [Opacity glass pada graphics engine](https://forums.sketchup.com/t/glass-opacity-cannot-be-modified-with-sup-2025-new-graphic-engine-it-shows-as-fully-transparent/338338), 2025 | Versi/driver-specific; status build terbaru belum dipastikan | Regression matrix transparency/PBR/face sides; hasil tersimpan konsisten setelah reopen |
| UX18 | [Bounding box displaced pada empty group](https://forums.sketchup.com/t/displaced-bounding-box-when-modelling-after-creating-empty-group/341157), Oktober 2025 | File/topology-specific | Bounds invalidation setelah semua transaksi; validasi selection/zoom/clipping terhadap geometry sebenarnya |
| UX19 | [Clipping dan proyeksi](https://forums.sketchup.com/t/about-those-elevations-that-relied-on-the-clipping-bug/190865), Februari 2022; penjelasan staff | Historical; kamera/FOV turut berpengaruh | Fit near/far secara stabil, explicit Section tool, tidak memakai clipping tak sengaja sebagai fitur potongan |
| UX20 | [Face kecil untuk ulir printable](https://forums.sketchup.com/t/creating-100-solid-3d-printable-threads-in-sketchup-my-ruby-api-journey/348210), Juli 2026 | Kasus small geometry; workaround scaling dilaporkan | Uji geometri mm, bukaan tipis, slivers; diagnosis presisi yang jelas; jangan klaim robust hanya dari kubus |
| UX21 | [Revit instances menjadi unik](https://forums.sketchup.com/t/critical-issue-with-revit-importer-all-instances-as-unique-components/321050), Maret 2025 | Importer/version-specific | Preserve definition/instance/material identity; ukur ukuran dan memory pada repeated BIM objects |
| UX22 | [LayOut hybrid lambat](https://forums.sketchup.com/t/slow-performance-layout/326789), Mei 2025 | File/render-mode dependent | Update viewport terdampak saja; job rendering dapat dibatalkan; fidelity vector/hybrid tetap diuji |
| UX23 | [LayOut lambat dengan dokumen di Dropbox](https://forums.sketchup.com/t/layout-constantly-slow-could-it-be-that-i-am-working-from-files-on-dropbox/337169), Agustus 2025 | Ukuran dokumen, network/storage, references ikut memengaruhi | Local cache, dependency relink, status sync yang jelas; uji pindah folder dan sumber offline |
| UX24 | [Saving LayOut sangat lama](https://forums.sketchup.com/t/layout-realy-slow-saving-file/325620), Mei 2025 | Anecdotal saving time; tidak dipakai sebagai benchmark resmi | Save incremental/atomic; progress dan cancel yang aman; reopen membuktikan integritas |
| UX25 | [Color sliders terasa clunky](https://forums.sketchup.com/t/color-sliders-clunky/323927), April 2025 | Interaksi/pengaturan tertentu | Numeric color entry, feedback langsung, history per edit; profiling drag slider |
| UX26 | [Triple-click tidak bekerja](https://forums.sketchup.com/t/triple-click-does-not-work/321937), April 2025 | Kasus awal selesai lewat mouse settings; balasan iPad menyebut perbaikan versi | Sediakan command Select Connected yang mudah dicari; gesture bukan satu-satunya akses |
| UX27 | [Warehouse salah menampilkan limit](https://forums.sketchup.com/t/3d-warehouse-searching-with-image-problem/340289/27), Januari 2026 | Staff mengakui beberapa search error memicu pesan limit yang keliru | Bedakan quota, network, auth, parsing, service failure; retry hanya pada kondisi yang tepat |
| UX28 | [Lab/student menunggu video Warehouse](https://forums.sketchup.com/t/2026-lab-license-forcing-students-to-watch-videos-to-use-warehouse/350042), September 2026 | Keluhan akses layanan/produk tertentu | Local asset library yang dapat dicari; jalur modeling offline tetap tersedia |

Sumber resmi juga mengakui known issues 2026.2, termasuk penempatan toolbar, keterbatasan Fast Shadows, alpha pada Advanced Shadows, dan beberapa state UI/extension. Ini menguatkan kebutuhan tes kombinasi tool/render/panel, tetapi tidak membuktikan semua laporan forum di atas mempunyai penyebab sama. [Known issues resmi](https://help.sketchup.com/en/sketchup-desktop-20262).

Usulan UX tambahan yang tidak bergantung pada satu keluhan forum: command palette berbahasa Indonesia/Inggris, tooltip modifier yang mengikuti state, hierarchy breadcrumbs, ukuran target pointer yang memadai, shortcut yang dapat dipetakan, indikator unsaved/recovery, dan reason yang jelas saat operasi geometry ditolak. Ini rekomendasi produk kita, bukan klaim fitur SketchUp pasti tidak tersedia.

## 6. Posisi Editor Sibambo yang benar-benar diperiksa

Audit ini terbatas pada authoring entry point `sibambo-editor/apps/editor/src/routes/+page.svelte`, authoring tools/geometry/topology, dan tes yang relevan dengan bug. Tidak mengaudit seluruh repo/produk.

| Area | Status yang dapat diklaim |
| --- | --- |
| New / Save / reopen | Ada untuk writable BOMC subset; browser correction menguji file aktual tersimpan dan bisa diedit ulang |
| Rectangle / Line | Rectangle planar dan closed Line loops ada; general curve authoring belum terbukti |
| Push/Pull | Bounded planar/nested operations ada; underside child fix sekarang lulus tes, bukan bukti semua topologi SketchUp didukung |
| Tape Measure | Ada sebagai transient measurement; jangan dianggap persistent construction-guide system |
| Camera | Orbit/Pan/Zoom serta Top/Front/Isometric pada kontrol yang diperiksa |
| Move | Satu **imported occurrence** dengan identity stabil; bukan authored entity Move/Copy umum |
| Circle | Tombol ada tetapi disabled dalam authoring UI yang diperiksa |
| Select / Erase / Group / Component / Offset / Rotate / Scale | Full authoring workflow belum terbukti pada UI yang diperiksa; ini gap paling dekat dengan kebutuhan desain harian |
| Reader/progressive boot/writer/BOMC→SKP/complex round-trip | Milestone terpisah; bug fix ini tidak mengubah verdict historisnya |

Nama tool yang mirip tidak cukup untuk status parity. Contoh: measurement readout bukan guide creation; occurrence transform bukan raw-geometry Move; scene kamera bukan semua properti Scenes; rendering material impor bukan Paint Bucket authoring.

## 7. Prioritas berikutnya berdasarkan kebutuhan desainer

Urutan ini adalah **inferensi workflow**, bukan hasil telemetry penggunaan atau survei representatif. Dasarnya: berapa sering kemampuan dipakai selama membuat ruang/bangunan/furnitur, kerugian jika salah, kemampuan lain yang dibuka, dan kebutuhan mengirim hasil kepada orang lain. Tingkat kesulitan implementasi tidak dipakai sebagai alasan menurunkan kebutuhan.

Keamanan dokumen, Undo/Redo, numeric precision, picking/inference konsisten, dan performa interaktif merupakan **syarat setiap tahap**, bukan fitur yang ditunda ke akhir.

| Urutan | Deliverable | Alasan kebutuhan | Bukti user outcome sebelum dianggap selesai |
| --- | --- | --- | --- |
| 1 | **Seleksi entity, Erase, Group/Component dan edit context** | Hampir semua revisi dimulai dari memilih yang tepat; tanpa isolasi, dinding/furnitur saling menempel dan rusak | Pilih face/edge/objek dengan point/window/crossing; hapus yang dituju; edit group bertingkat; shared component vs Make Unique; Undo dan reopen mempertahankan identity |
| 2 | **Move/Copy + linear/radial arrays** | Menata ruang, furnitur, kolom, jendela dan modul berulang adalah pekerjaan inti | Anchor placement presisi; duplicate sebagai instance; array bisa direvisi/Undo; tidak hanya imported occurrence |
| 3 | **Offset + construction guides + dimensional entry/inference locks** | Ketebalan dinding, setback, kusen dan jarak berulang memakan banyak langkah tanpa ini | Denah irregular dan lubang menghasilkan wall thickness benar; guides tersimpan; endpoint commit sama dengan preview |
| 4 | **Rotate / Scale / Flip** | Orientasi furnitur, simetri bangunan, penyesuaian aset dan variasi modul | Numeric angle/size; pivot/axes jelas; group/instance/material tetap konsisten |
| 5 | **Circle / Arc / Polygon + Follow Me** | Tangga, bukaan melengkung, kolom, pipa, profil list dan railing | Curved openings dan swept profile pada model nyata; segment policy dan topology tidak merusak edit berikutnya |
| 6 | **Materials / texture positioning / sampling** | Finishing merupakan keputusan desain sehari-hari dan komunikasi kepada klien | Ganti bahan nested component tanpa salah konteks; skala UV/opacity/PBR survive save/reopen |
| 7 | **Tags / Outliner / Entity Info + asset library ringan** | Ketika model membesar, pencarian, visibility, properti dan repeated assets menentukan kelancaran kerja | Model bertingkat dengan banyak instance tetap mudah dipilih/diisolasi; biaya aset diketahui sebelum insert |
| 8 | **Scenes / Sections / Dimensions / text + parallel views** | Desainer perlu menjelaskan hasil dengan denah, potongan, elevasi dan ukuran | View/output terukur yang konsisten setelah edit; section bukan clipping kamera; dimensi mengikuti sumber geometry |
| 9 | **Pertukaran nyata: CAD, SKP bridge, IFC, GLB/OBJ/STL** | Migrasi dan kolaborasi bergantung file yang sudah dipakai; ini dapat naik urutan untuk proyek yang terhambat impor | Same real source: units/origin/instances/materials benar, export dibuka oleh consumer independen; lossy features dilaporkan |
| 10 | **Dokumentasi setara workflow LayOut** | Hasil kerja profesional berupa drawing set, bukan hanya model 3D | Linked viewports, scale, dimensions, pages, title blocks, PDF/CAD; update hanya viewport terdampak tanpa freeze |
| 11 | **Solid Tools + perbaikan geometri/diagnostics** | Joinery, bukaan kompleks, fabrikasi dan revisi boolean memerlukan operasi yang dapat dipercaya | Irregular/multi-hole/tiny-scale cases; operasi invalid tidak merusak dokumen; hasil editable dan printable bila ditujukan |
| 12 | **Terrain/geolocation, shadows/environments/style dan building analysis** | Penting untuk arsitektur/site, tetapi tidak menggantikan modeling/editing dasar | Real site coordinates, terrain, matahari dan output analysis tervalidasi per domain |
| 13 | **Dynamic/Live Components, plugin API, Revit/scan/civil integrations** | Membuka workflow spesialis dan ekosistem tanpa membebani semua pengguna | Parameter/instance/interchange semantics terbukti; extension lifecycle dan dependencies jelas |
| 14 | **Cloud collaboration, touch/AR, advanced rendering, AI** | Memperluas jangkauan dan eksplorasi setelah fondasi modeling produktif | Kolaborasi tidak menimpa revisi; output tetap dapat dimiliki/diekspor; AI tidak menyamarkan precision atau mengubah model diam-diam |

Urutan 1–3 paling layak untuk pengiriman berikutnya. Pengelompokan harus mendahului copy/array supaya repeated furniture dan building modules punya ownership/identity yang benar. Offset kemudian mengubah aplikasi dari pembuat bentuk dasar menjadi alat denah dan dinding yang efisien. Ini alasan workflow dan data integrity, bukan alasan karena fitur tersebut mudah.

Interoperability dapat menjadi kebutuhan pertama pada onboarding pengguna tertentu; prioritas tabel adalah baseline desainer arsitektur/interior/furnitur, bukan klaim semua profesi memakai urutan yang sama. CSV tetap menyimpan area spesialis agar tidak hilang dari target jangka panjang.

## 8. Bagaimana membuktikan “lebih optimized, lebih ringan, lebih baik”

Belum ada benchmark head-to-head pada tugas ini; tidak ada klaim Sibambo sudah lebih cepat/ringan dari SketchUp. Rekomendasi pengukuran:

| Dimensi | Ukur pada hardware, fixture, kualitas visual dan aksi yang sama |
| --- | --- |
| Boot/load | Cold dan warm, parse/geometry/appearance terpisah, time to first editable frame |
| Interaksi | Pointer-to-preview/commit latency, frame-time p50/p95/p99, stall terpanjang selama orbit/selection/drag |
| Model berat | Many instances vs unique geometry; repeated components; large textures; hidden layers/sections |
| Memory | Peak CPU/GPU memory, long-session growth, setelah delete/Undo/close; bedakan cache yang sah dari leak |
| Dokumen | Save/autosave duration, input stall, output size, recovery after interruption, independent reopen equality |
| Ketepatan | Units, topology, material/UV, instance identity, dimensions, imported coordinates; invalid operation atomic |
| Dokumen 2D | Viewport update time per affected view, PDF/vector correctness, reference relocation |
| UX | Task completion/time/error count oleh desainer; accidental edits dan waktu recovery; kebutuhan training |

Fixture representatif: denah irregular dengan lubang dan bukaan; rumah/interior dengan furniture berulang; proyek multi-lantai dengan sections/tags; BIM/import besar; curved joinery; detail mm untuk fabrikasi; dokumen drawing set multi-halaman. Kubus, rectangle, atau screenshot saja tidak mewakili semua ini.

Skenario ujung-ke-ujung utama: impor/ukur referensi → denah presisi → Offset dinding → Push/Pull → bukaan → komponen pintu/jendela → copy/array furniture → material → section/scene/dimensi → Save/reopen → drawing/export dibuka independen. Keberhasilan workflow ini lebih bernilai daripada jumlah tombol.

## 9. Coverage ledger dan tindak lanjut

**Sudah diselesaikan pada riset ini:** identifikasi toolbar dan sembilan tray screenshot; pemetaan kesembilan menu utama plus context menus; katalog keluarga Desktop dan companion/ecosystem; snapshot indeks resmi; register 28 laporan forum; rekomendasi prioritas dan bukti performa/UX.

**Belum merupakan bukti parity:** semua menu item literal pada tiap build/OS/SKU; setiap opsi/subfungsi dari 597 entri; seluruh extension pihak ketiga; fidelity semua import/export; platform/device runtime; survey frekuensi pemakaian. Beberapa CSV entries masih `INDEX_REFERENCE`. Tidak ada pengujian native SketchUp atau pembandingan throughput pada tugas ini.

Untuk mencegah fitur terlewat dalam pengembangan, setiap entri backlog perlu status `documented → specified → implemented → automated proof → user accepted`, versi/platform acuan, source fixture, dan dependency. Tambahan fitur baru masuk inventaris tanpa menghapus yang belum selesai. Ini mekanisme tracking yang direkomendasikan; bukan persentase parity yang sudah dicapai.

**Next user-visible deliverable yang direkomendasikan:** seleksi/erase dan isolasi Group/Component yang dapat dipakai membuat serta merevisi satu interior nyata; selesai ketika perubahan tidak merusak objek tetangga, Undo/Redo benar, shared instances terkontrol, dan Save/reopen mempertahankan hasil. Belum diimplementasikan dalam bug fix ini.

