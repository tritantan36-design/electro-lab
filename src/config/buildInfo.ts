declare const __BUILD_ID__: string;
declare const __BUILD_TIME__: string;

export const BUILD_ID = typeof __BUILD_ID__ === "string" ? __BUILD_ID__ : "development";
export const BUILD_TIME = typeof __BUILD_TIME__ === "string" ? __BUILD_TIME__ : "development";
