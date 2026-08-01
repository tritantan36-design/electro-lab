declare const __BUILD_ID__: string;
declare const __BUILD_TIME__: string;
declare const __COMMIT_SHA__: string;
declare const __BUILD_DIRTY__: boolean;

export const BUILD_ID = typeof __BUILD_ID__ === "string" ? __BUILD_ID__ : "development";
export const BUILD_TIME = typeof __BUILD_TIME__ === "string" ? __BUILD_TIME__ : "development";
export const COMMIT_SHA = typeof __COMMIT_SHA__ === "string" ? __COMMIT_SHA__ : "unknown";
export const BUILD_DIRTY = typeof __BUILD_DIRTY__ === "boolean" ? __BUILD_DIRTY__ : false;
