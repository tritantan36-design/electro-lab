import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

async function contentBytes(content: string | Blob): Promise<Uint8Array> {
  return typeof content === "string"
    ? new TextEncoder().encode(content)
    : new Uint8Array(await content.arrayBuffer());
}

function webDownload(filename: string, content: string | Blob, mimeType: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function saveOrShareFile(params: {
  filename: string;
  content: string | Blob;
  mimeType: string;
  dialogTitle?: string;
}): Promise<"downloaded" | "shared"> {
  if (!Capacitor.isNativePlatform()) {
    webDownload(params.filename, params.content, params.mimeType);
    return "downloaded";
  }

  const bytes = await contentBytes(params.content);
  const written = await Filesystem.writeFile({
    path: params.filename,
    data: bytesToBase64(bytes),
    directory: Directory.Cache,
    recursive: true,
  });
  try {
    await Share.share({
      title: params.dialogTitle ?? "导出文件",
      dialogTitle: params.dialogTitle ?? "保存或分享文件",
      url: written.uri,
    });
    return "shared";
  } finally {
    await Filesystem.deleteFile({ path: params.filename, directory: Directory.Cache }).catch(() => undefined);
  }
}
