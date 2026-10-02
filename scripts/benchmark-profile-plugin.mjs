import ts from 'typescript';

// In-memory Vite transform ONLY when PHASE_7I_PROFILE=1. No file/source mutation.
const targets = {
  'src/database/db.ts': ['getActiveRecords'],
  'src/features/backup/databaseSnapshot.ts': ['readDatabaseSnapshot'],
  'src/viewmodels/recordsViewModel.ts': ['buildRecordsViewModel', 'buildRecordItem'],
  'src/features/experiments/filters.ts': ['applyRecordFilters'],
  'src/viewmodels/insightsViewModel.ts': ['buildInsightsViewModel', 'buildMaterialRanking', 'mapPotentialSeries', 'insightRecordRow'],
  'src/features/insights/material.ts': ['buildMaterialInsight', 'filterInsightRecords', 'assessInsightComparability', 'checkRecordComparability', 'summarizeMonthlyInsights', 'aggregateYieldByPotential'],
  'src/features/insights/bestCondition.ts': ['aggregateFeByCompleteCondition', 'getCompleteConditionKey', 'conditionFor'],
  'src/calculations/replicates.ts': ['normalizeLegacyRecord'],
  'src/features/export/recordsExport.ts': ['buildRecordExportRows', 'recordsToFlatCsv', 'exportTime'],
  'src/features/export/spreadsheetSafety.ts': ['quoteCsvCell'],
  'src/utils/format.ts': ['formatNumber', 'formatCompact', 'formatDateTime'],
  'src/statistics/descriptive.ts': ['mean', 'sampleStandardDeviation'],
};

/** @returns {import('vite').Plugin} */
export function benchmarkProfilePlugin() {
  return { name: 'phase7i-diagnostic-only', enforce: 'pre', transform(code, id) {
    const path = Object.keys(targets).find(path => id.replaceAll('\\', '/').endsWith('/' + path));
    if (!path) return null;
    const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const edits = [];
    const stage = (label, text) => `globalThis.__phase7iProfile!.stage(${JSON.stringify(label)},()=>(${text}))`;
    for (const fn of source.statements) {
      if (!ts.isFunctionDeclaration(fn) || !fn.name || !fn.body || !targets[path].includes(fn.name.text)) continue;
      const name = fn.name.text;
      edits.push({ start: fn.body.getStart(source) + 1, end: fn.body.getStart(source) + 1, text: `const __phase7iFinish=globalThis.__phase7iProfile!.enter(${JSON.stringify(name)});try{` });
      edits.push({ start: fn.body.end - 1, end: fn.body.end - 1, text: '}finally{__phase7iFinish();}' });
      if (name === 'buildMaterialRanking') {
        const visit = node => {
          if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'best' && node.initializer) edits.push({ start: node.initializer.getStart(source), end: node.initializer.end, text: stage('best complete-condition selection', node.initializer.getText(source)) });
          ts.forEachChild(node, visit);
        };
        ts.forEachChild(fn.body, visit);
      }
      for (const statement of fn.body.statements) {
        if (name === 'buildMaterialRanking' && ts.isReturnStatement(statement) && statement.expression) edits.push({ start: statement.expression.getStart(source), end: statement.expression.end, text: stage('ranking sort and rank mapping', statement.expression.getText(source)) });
        if (ts.isReturnStatement(statement) && statement.expression && ts.isCallExpression(statement.expression) && ts.isPropertyAccessExpression(statement.expression.expression) && statement.expression.expression.name.text === 'sort') {
          const call = statement.expression;
          const base = call.expression.expression.getText(source);
          const args = call.arguments.map(arg => arg.getText(source)).join(',');
          const label = name === 'applyRecordFilters' ? 'record filter predicates' : name === 'aggregateFeByCompleteCondition' ? 'Mean SD aggregate mapping' : 'ranking selection and mapping';
          edits.push({ start: statement.getStart(source), end: statement.end, text: `const __phase7iBase=${stage(label, base)};return ${stage(name + ' sort', `__phase7iBase.sort(${args})`)};` });
        }
        if (name === 'aggregateFeByCompleteCondition' && ts.isForOfStatement(statement)) {
          edits.push({ start: statement.getStart(source), end: statement.end, text: `globalThis.__phase7iProfile!.stage("complete condition grouping",()=>{${statement.getText(source)}});` });
        }
        if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) {
          const variable = declaration.name.getText(source);
          if (name === 'getActiveRecords' && declaration.initializer && ['all', 'normalized'].includes(variable)) {
            const init = declaration.initializer.getText(source);
            const text = variable === 'all' ? `await globalThis.__phase7iProfile!.stageAsync("IndexedDB query (includes fakeIDB clone)",async()=>(${init}))` : stage('normalization/application mapping', init);
            edits.push({ start: declaration.initializer.getStart(source), end: declaration.initializer.end, text });
          }
          if (declaration.initializer && ['activeRecords', 'conditionFilteredRecords', 'materialOptions', 'electrolyteOptions', 'materialRanking', 'chartSeries', 'best', 'bestPotential', 'bestMaterial'].includes(variable)) {
            edits.push({ start: declaration.initializer.getStart(source), end: declaration.initializer.end, text: stage(name + '/' + variable, declaration.initializer.getText(source)) });
          }
        }
      }
    }
    for (const edit of edits.sort((a, b) => b.start - a.start)) code = code.slice(0, edit.start) + edit.text + code.slice(edit.end);
    return { code, map: null };
  } };
}
