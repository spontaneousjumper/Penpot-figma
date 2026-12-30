# Penpot to Figma Importer Plugin 🚀

An open-source Figma plugin that seamlessly imports Penpot design files (`.penpot`) directly onto the Figma canvas with pixel-accurate layout fidelity, native Auto Layout, vector icons, image fills, visual effects, and interactive prototyping connections intact.

---

## ✨ Features

* **📦 Direct `.penpot` File Upload**: Extracts Penpot ZIP packages in-browser, parsing manifest, multi-page hierarchies, shape trees, and embedded media assets.
* **📐 Native Flex Auto-Layout**:
  * Automatically maps Penpot Flex containers to Figma Auto Layout (`HORIZONTAL` and `VERTICAL`).
  * Full support for Flex Wrap (`WRAP`).
  * Primary and Counter-Axis alignment (`MIN`, `CENTER`, `MAX`, `SPACE_BETWEEN`, `BASELINE`).
  * Directional row/column gaps (`itemSpacing` and `counterAxisSpacing`).
  * 4-sided padding (`paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft`).
  * Child sizing modes (`FIXED`, `HUG`, `FILL` / `layoutGrow = 1`, `layoutAlign = 'STRETCH'`).
  * Absolute positioning inside Auto Layout (`layoutPositioning = 'ABSOLUTE'`).
* **🎨 High-Impact Visual Styling**:
  * **Shadows**: Drop Shadows and Inner Shadows with RGBA color, offset $(x, y)$, blur radius, spread, and blend modes.
  * **Blurs**: Layer Blur and Background Blur (frosted glass effects).
  * **Gradients**: Linear and Radial gradients with mathematically exact 2x3 affine transformation matrices (`gradientTransform`) and multi-stop color ramps.
  * **Image Fills**: Embedded raster assets (`.png`, `.jpg`, `.webp`) are extracted from the `.penpot` archive, decoded, uploaded via `figma.createImage()`, and cached.
* **🖋️ Precision Vector & Icon Engine**:
  * Normalizes Penpot SVG paths using a custom Bézier path converter (`svg-path-parser`).
  * Translates quadratic curves and elliptical arcs to cubic Béziers strictly compliant with Figma's `vectorPaths` WASM engine (`M`, `L`, `C`, `Z`).
  * Cleans whitespace, strips invalid commas, and offsets coordinate baselines to avoid positioning drift.
  * Preserves boolean operations (`union`, `difference`, `intersection`, `exclude`) and raw SVGs.
* **🔗 Prototyping & Interactions**:
  * Two-pass prototype connection engine connects triggers (`ON_CLICK`, `ON_HOVER`, `ON_PRESS`, `ON_DRAG`, `AFTER_TIMEOUT`).
  * Mapped actions: `NAVIGATE` to destination frames, `OVERLAY` for modals/menus, `URL` for external links, and `BACK`.
  * Preserves transitions (`DISSOLVE`, `SMART_ANIMATE`) with easing and duration.
* **🔤 Smart Typography & Font Loading**:
  * Imports Penpot library typography as native Figma Text Styles.
  * Creates typography Variables for bindable text properties: family, size, style, weight, line height, and letter spacing.
  * Preserves text case and decoration in Text Styles.
  * Checks font family candidates with style and weight matching before rendering text characters.
  * Sets explicit pixel line-heights and letter-spacing to prevent baseline drift.
* **🎛️ Design Tokens, Variables & Modes**:
  * Reads Penpot token sets, themes, active themes, aliases, and per-layer `appliedTokens`.
  * Creates a Figma Variable Collection with modes generated from Penpot themes (for example Light / Dark).
  * Imports color, dimension, spacing, sizing, opacity, font, and other supported scalar tokens.
  * Binds Figma fill/stroke paints, typography, radii, dimensions, padding, and Auto Layout gaps to Variables where the Figma API supports binding.
  * Reuses importer-owned collections and styles on subsequent imports instead of creating duplicates.
* **📦 Modern Penpot Archive Support**:
  * Reads legacy per-shape exports and chunked Penpot v2/v3 page archives.
  * Decompresses Zstandard-compressed v3 chunks with the pure-JavaScript `fzstd` decoder.

---

## 📖 Step-by-Step Usage Guide

### 1. Export Your Design from Penpot
1. Open your project on [Penpot](https://design.penpot.app) (or your self-hosted Penpot instance).
2. Click the Penpot menu (top-left) $\rightarrow$ **File** $\rightarrow$ **Export file**.
3. Save the downloaded `.penpot` file to your computer.

### 2. Install the Plugin in Figma
1. Clone this repository or download it to your local machine:
   ```bash
   git clone https://github.com/Subha06-chak20/Penpot-figma.git
   ```
2. Open the **Figma Desktop App** (or Figma in Google Chrome / Brave / Edge).
3. In Figma, navigate to any design file.
4. Click on the main Figma menu $\rightarrow$ **Plugins** $\rightarrow$ **Development** $\rightarrow$ **Import plugin from manifest...**.
5. Browse to the cloned `Penpot-figma` folder and select `manifest.json`.
6. The plugin **Penpot Importer** is now available under your Development Plugins list!

### 3. Import Your Penpot Design
1. Run **Penpot Importer** from the Plugins menu (or search for it with `Ctrl + /` or `Cmd + /`).
2. The plugin dialog will appear:
   * **Drag and drop** your `.penpot` file into the upload zone, or click **Browse Files** to select it.
3. Review the parsed file summary:
   * Document title, page count, artboard count, shape count, fonts detected, and embedded media assets.
4. Click **Import into Figma**.
5. Watch the progress bar as your pages, Auto Layout frames, vector icons, images, and prototype links are created on the canvas.
6. Once complete, Figma will automatically select and zoom into your newly imported design!

---

## 🛠️ Development & Build Setup

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or higher recommended)
* `npm`

### Install Dependencies
```bash
npm install
```

### Build for Production
Compiles the Figma background sandbox script (`dist/code.js`) with esbuild and the single-file React/Tailwind UI (`dist/index.html`) with Vite:
```bash
npm run build
```

### Development Watch Mode
```bash
npm run dev
```

### Typecheck & Test Suite
Run TypeScript verification across both plugin sandbox and UI tsconfigs:
```bash
npm run typecheck
```

Run the automated test pipeline (including design token parsing, Penpot v2/v3 archives, Zstandard decompression, vector paths, visuals, Auto Layout, and prototypes):
```bash
npm test
```

---

## 🏗️ Architecture & Codebase Overview

```
Penpot-figma/
├── manifest.json              # Figma plugin manifest (points to dist/code.js & dist/index.html)
├── package.json               # Build scripts, test runner, and dependencies
├── tsconfig.json              # Base TypeScript configuration
├── tsconfig.plugin.json       # Figma sandbox TypeScript configuration
├── tsconfig.ui.json           # React UI TypeScript configuration
├── vite.config.ts             # Vite configuration with single-file HTML bundler
├── plugin-src/
│   └── code.ts                # Main Figma plugin controller (UI messaging & lifecycle)
├── ui-src/
│   ├── App.tsx                # Plugin dialog UI (tabs, dropzone, stats, progress)
│   ├── types.ts               # Raw Penpot file and ZIP schema types
│   └── utils/
│       └── penpotZip.ts       # ZIP extraction, manifest parsing & media asset indexing
├── src/
│   ├── core/
│   │   ├── ir.ts              # Canonical Intermediate Representation (IR) node tree
│   │   ├── parser.ts          # Penpot JSON -> IR converter (tokens, applied bindings, fills, effects, flex, prototypes)
   │   ├── designTokens.ts    # Penpot token catalog normalization
│   │   ├── path.ts            # SVG Bézier normalizer (converts arcs & quads to strict M/L/C/Z)
│   │   ├── color.ts           # Hex / RGBA color conversion utilities
│   │   └── font.ts            # Font candidate resolver and weight matching
│   └── renderer/
│       ├── designSystemImporter.ts # Figma Variables, Modes, Text Styles and layer bindings
│       └── figmaRenderer.ts   # Canvas renderer (Auto Layout, fills, effects, reactions)
└── tests/
    ├── test-ir-parser.mjs            # Synthetic IR parser checks
    ├── test-real-file.mjs            # End-to-end .penpot ZIP parsing
    ├── test-text-path.mjs            # Text & vector path generation
    ├── test-alignment.mjs            # Center-pivot rotation & coordinate precision
    ├── test-icons.mjs                # Composite icons, booleans, and component instances
    ├── test-vector-path-fix.mjs      # Stress test on 2,703 vector paths from real user design
    ├── test-visuals.mjs              # Shadows, blurs, gradient affine transforms, and images
    └── test-flex-and-prototypes.mjs  # Flex Auto-Layout mapping & 2-pass prototyping connections
```

---

## 📄 License

This project is licensed under the [Mozilla Public License 2.0 (MPL-2.0)](LICENSE).
