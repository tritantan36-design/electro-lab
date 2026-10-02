import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { isNativeRuntime } from "@/src/platform/runtime";

function bytesToBase64(bytes: Uint8Array): string { let binary = ""; for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000)); return btoa(binary); }
function webDownload(filename: string, content: string | Blob, mimeType: string) { const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType }); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url); }
export async function saveOrShareFile(params: { filename: string; content: string | Blob; mimeType: string; dialogTitle?: string }): Promise<"downloaded" | "shared"> {
  if (!isNativeRuntime()) { webDownload(params.filename, params.content, params.mimeType); return "downloaded"; }
  const bytes = typeof params.content === "string" ? new TextEncoder().encode(params.content) : new Uint8Array(await params.content.arrayBuffer());
  const written = await Filesystem.writeFile({ path: params.filename, data: bytesToBase64(bytes), directory: Directory.Cache, recursive: true });
  try { await Share.share({ title: params.dialogTitle ?? "导出文件", dialogTitle: params.dialogTitle ?? "保存或分享文件", url: written.uri }); return "shared"; }
  finally { await Filesystem.deleteFile({ path: params.filename, directory: Directory.Cache }).catch(() => undefined); }
}
