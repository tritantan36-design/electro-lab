import ts from 'typescript';
// Test-server-only in-memory counter transform; no production files are written.
export function a11ProfilePlugin() {
  const targets = {
    '/src/features/standardCurves/curves.ts': ['normalizeStandardCurve'],
    '/src/ui/settings/CalibrationSummaryCard.tsx': ['curveForDisplay'],
    '/src/calculations/standardCurve.ts': ['linearRegression', 'validCurvePoints'],
    '/src/statistics/regression.ts': ['linearRegression'],
    '/src/ui/settings/calibration/StandardCurveManagerPage.tsx': ['StandardCurveManagerPage', 'StandardCurveTypePage'],
    '/src/ui/settings/calibration/FittedStandardCurveEditorPage.tsx': ['FittedStandardCurveEditorPage', 'CurveFitCard'],
  };
  return { name: 'a11-test-only-counts', enforce: 'pre', transform(code, id) {
    const path = Object.keys(targets).find(p => id.replaceAll('\\', '/').endsWith(p));
    if (!path) return null;
    const ast = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, path.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const edits = ast.statements.filter(n => ts.isFunctionDeclaration(n) && n.name && n.body && targets[path].includes(n.name.text)).map(n => {
      const name = path.includes('/statistics/') ? `numeric-${n.name.text}` : n.name.text;
      return { at: n.body.getStart(ast) + 1, text: `globalThis.__a11Counts[${JSON.stringify(name)}]=(globalThis.__a11Counts[${JSON.stringify(name)}]||0)+1;` };
    });
    for (const e of edits.sort((a, b) => b.at - a.at)) code = code.slice(0, e.at) + e.text + code.slice(e.at);
    return { code, map: null };
  } };
}
