<p align="center"><img src="public/icon-192.png" width="84" alt="Electrocatalysis Lab"></p>
<h1 align="center">Electrocatalysis Lab</h1>
<p align="center"><strong>电催化实验记录与计算 App</strong><br>Offline-first experiment tracking and analysis for electrocatalysis</p>
<p align="center"><a href="README.md">中文</a> · <a href="README.en.md">English</a> · <a href="docs/USER_GUIDE.md">User guide (Chinese)</a></p>
<p align="center"><code>Local Stable 1.0.65 · vc66</code> <code>Android</code> <code>Web / PWA</code> <code>TypeScript</code> <code>React + Capacitor</code></p>

Calculate Faradaic efficiency (FE) and yield rate from absorbance or NMR measurements, then compare materials across potentials. The app interface is primarily in Chinese. The signed Local Stable build has passed manual acceptance. No public APK is listed on GitHub Releases.

## Interface preview

> Illustrative interface previews with synthetic demonstration data. They do not represent actual research results. All four views use the same six simulated experiments.

<table>
<tr><th width="25%">Calculate</th><th width="25%">Records</th><th width="25%">Insights</th><th width="25%">Settings</th></tr>
<tr>
<td><a href="docs/images/screenshots/calculate.png"><img src="docs/images/screenshots/calculate.png" width="200" alt="Calculate · NMR peak and pulse settings"></a></td>
<td><a href="docs/images/screenshots/records.png"><img src="docs/images/screenshots/records.png" width="200" alt="Records · Saved experiments and FE"></a></td>
<td><a href="docs/images/screenshots/insights.png"><img src="docs/images/screenshots/insights.png" width="200" alt="Insights · Material ranking by FE"></a></td>
<td><a href="docs/images/screenshots/settings.png"><img src="docs/images/screenshots/settings.png" width="200" alt="Settings · Templates, calibration and data management"></a></td>
</tr>
</table>

## What you can do

Keep a measurement with its calibration version, experimental conditions and calculated results. Compare nitrate/nitrite reduction and cyclohexanone oxime electrosynthesis runs without re-entering values in a spreadsheet. The app does not control instruments. Keep original spectra, instrument logs and independent quality checks.

## Reactions and measurements

| Reaction | Measurement | Electrons per product molecule |
| --- | --- | ---: |
| NO₃⁻ → NH₃ | Absorbance | 8 |
| NO₂⁻ → NH₃ | Absorbance | 6 |
| NO₃⁻ → cyclohexanone oxime | NMR relative integral | 6 |
| NO₂⁻ → cyclohexanone oxime | NMR relative integral | 4 |

Nitrate reduction to ammonia optionally tracks nitrite as a byproduct (2 electrons). Oxime runs support an additional ammonia assay. Select either 1.35 or 1.95 ppm for oxime quantification and use that peak’s calibration curve. Check the concentration basis and dilution factor against your method before using any preset.

## From measurement to comparison

1. **Settings.** Select a reaction template and electrolyte preset. Enter slope and intercept or fit standard points. Review the range, R² and residuals where available. Changing the current calibration leaves saved results intact.
2. **Calculate.** Enter the material, potential and reference, elapsed time, charge, volume, electrode area and measurements. FE uses the product amount in moles and the charge passed. Yield rate is normalized by time and electrode area. Ammonia uses nitrogen mass (mg-N), oxime uses product mass (mg). Check current density and partial current density alongside FE. See [formulas and units](docs/formulas.md).
3. **Save and continue.** Fixed-time continuation retains elapsed time. Fixed-charge continuation retains Q. Both keep shared conditions and notes and clear the potential, other stopping value, measurements and results. Grey placeholders are empty fields.
4. **Records.** Search or filter runs, inspect calculation snapshots, review revisions and derive new drafts. Check flagged results before drawing conclusions. The app flags out-of-range measurements, unusual FE, excessive total FE and replicate deviations without renormalizing FE. Deleted records can be restored from the recycle bin.
5. **Insights.** Filter by reaction, time, material and electrolyte. Compare potentials for one material or performance across materials. Multiple readings from one run are analytical replicates. Only separate runs count as independent electrolysis replicates. The highest single FE can differ from the best Mean FE across complete condition groups. Historical best values do not establish causality.

### Pulse electrolysis

Enable pulse mode in the test note. The reduction potential follows the main potential. Enter the reduction duration, the second-stage potential (positive, zero or negative) and its duration. Reuse up to three recent notes or configurations. Pulse filenames include a Pulse marker.

Use the **absolute cumulative cathodic reduction charge** for Q and actual total elapsed time including both stages. The app applies no further duty-cycle correction. Enter a new potential after continuation. Incomplete pulse settings are temporary and may be lost on restart.

<details>
<summary>Ideal waveform from demonstration settings, not a measured trace</summary>

<img src="docs/images/screenshots/pulse.png" width="340" alt="Two-stage pulse with a 75-second period and 80% reduction duty cycle">

</details>

Quality checks include all four structured pulse parameters for every material, alongside reaction, material, potential, reference, electrolyte, volume, area and stopping conditions. Free text cannot establish pulse identity. The dedicated MC comparison cards require a single material named MC or starting with MC followed by whitespace, case insensitive. At a common potential and reference, each comparison needs at least two eligible variants. Other conditions may vary between the best groups.

## Export and protect your data

Export filtered or all active records to XLSX for analysis. Each raw measurement stays paired with its point results. Summary-only historical records are kept separately. Calibration exports support method review. Use a full JSON backup for recovery. Restoring replaces local data. Back up first and keep a copy outside the app. Older readers may reject backups containing structured pulses.

Data lives in local IndexedDB. Clearing site storage or uninstalling the app may erase it. Initial Web access and resource downloads may require a network. See the [Chinese user guide](docs/USER_GUIDE.md).

## Architecture and development

Start with the Web version on a fresh checkout. The Android Debug configuration references a maintainer-local keystore that is not distributed with the source. Configure your own local debug signing environment. A differently signed build cannot be assumed to update the installed Stable app.

React, TypeScript and Tailwind CSS provide the UI. Web builds use Vinext and Vite. Capacitor hosts the Android WebView. Both share calculation, statistics, application and persistence layers. Dexie manages IndexedDB, Recharts renders charts and write-excel-file produces spreadsheets.

Use Node.js ≥22.13.0 and Java 21. Android builds require an Android SDK configured via `android/local.properties` or `ANDROID_HOME`. Set `JAVA_HOME` to the JDK.

```powershell
npm ci
npm run browser:install
npm run browser:check
npm run dev
npm test
npm run lint
npm run typecheck
```

Use `npm run build` for Web, `npm run build:mobile` for mobile assets and `npm run apk:debug` for a development APK. Linux CI uses `npm run browser:install -- --with-deps`. Project launchers scope temporary files, browser binaries and build caches to the checkout. Playwright tests use the pinned browser and two workers by default. Missing browsers are not silently downloaded or skipped.

The [Local Stable record](docs/LOCAL_STABLE_AUTHORITY.json) identifies the accepted binary. Source HEAD can differ. Debug builds do not confer Stable status. Offline recovery remains unverified, with no public or immutable distribution certification. Use `npm run release:target -- --version X.Y.Z --version-code N` for a read-only check. Adding `--candidate` checks version progression. Signing and publication require separate authorization and release gates.

[Architecture](docs/ARCHITECTURE.md) · [Calculation regression cases](docs/calculation-golden-cases.md) · [Documentation index](docs/CURRENT_DOCUMENTATION_INDEX.md) · [Release governance](docs/RELEASE_GOVERNANCE.md) · [APK delivery](docs/APK_DELIVERY_RULES.md)
