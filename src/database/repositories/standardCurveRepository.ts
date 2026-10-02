import { db } from "@/src/database/db";
import type { ExperimentRecord, StandardCurve } from "@/src/types/domain";

export interface StandardCurveTransaction {
  list(): Promise<StandardCurve[]>;
  get(id: string): Promise<StandardCurve | undefined>;
  put(curve: StandardCurve): Promise<string>;
  putMany(curves: StandardCurve[]): Promise<void>;
  update(id: string, changes: Partial<StandardCurve>): Promise<number>;
  delete(id: string): Promise<void>;
}

export interface StandardCurveAndRecordsTransaction extends StandardCurveTransaction {
  listRecords(): Promise<ExperimentRecord[]>;
}

function standardCurveTransaction(): StandardCurveTransaction {
  return {
    list: () => db.standardCurves.toArray(),
    get: (id) => db.standardCurves.get(id),
    put: (curve) => db.standardCurves.put(curve),
    putMany: async (curves) => { await db.standardCurves.bulkPut(curves); },
    update: (id, changes) => db.standardCurves.update(id, changes),
    delete: (id) => db.standardCurves.delete(id),
  };
}

/** Keep curve lifecycle decisions in the same read-write transaction as their writes. */
export async function runStandardCurveTransaction<T>(operation: (repository: StandardCurveTransaction) => Promise<T>): Promise<T> {
  return db.transaction("rw", db.standardCurves, () => operation(standardCurveTransaction()));
}

/** Deletion checks references as well, so both tables are locked through the decision and delete. */
export async function runStandardCurveAndRecordsTransaction<T>(operation: (repository: StandardCurveAndRecordsTransaction) => Promise<T>): Promise<T> {
  return db.transaction("rw", db.standardCurves, db.experimentRecords, () => operation({
    ...standardCurveTransaction(),
    listRecords: () => db.experimentRecords.toArray(),
  }));
}
