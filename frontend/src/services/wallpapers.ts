import { API_BASE_URL } from "./auth";

/** Fondo guardado en el backend (subido por el atacante). */
export interface UploadedWallpaper {
  id: string;
  label: string;
  url: string;
}

interface WallpaperApiItem {
  id: string;
  label: string;
  url: string;
  mime?: string;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof (data as { error: unknown }).error === "string"
  ) {
    return (data as { error: string }).error;
  }
  return fallback;
}

function toUploadedWallpaper(item: WallpaperApiItem): UploadedWallpaper {
  return {
    id: item.id,
    label: item.label,
    // El backend devuelve rutas /api/...: se resuelven contra su origen.
    url: new URL(item.url, API_BASE_URL).href,
  };
}

/** Lista los fondos guardados en el backend (requiere sesión). */
export async function listUploadedWallpapers(
  token: string,
): Promise<UploadedWallpaper[]> {
  const response = await fetch(`${API_BASE_URL}/web/wallpapers`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await readJson(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "No se pudieron cargar los fondos"));
  }

  const items = (data as { wallpapers?: WallpaperApiItem[] }).wallpapers ?? [];
  return items.map(toUploadedWallpaper);
}

/** Elimina un fondo subido (solo la cuenta admin lo consigue en el servidor). */
export async function deleteUploadedWallpaper(
  token: string,
  wallpaperId: string,
): Promise<void> {
  const numericId = wallpaperId.replace(/^uploaded-/, "");
  const response = await fetch(
    `${API_BASE_URL}/web/wallpapers/${encodeURIComponent(numericId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const data = await readJson(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "No se pudo eliminar el fondo"));
  }
}

/** Sube una imagen como fondo nuevo (solo la sesión atacante lo consigue). */
export async function uploadWallpaper(
  token: string,
  file: File,
): Promise<UploadedWallpaper> {
  const response = await fetch(`${API_BASE_URL}/web/wallpapers`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": file.type || "application/octet-stream",
      "X-File-Name": encodeURIComponent(file.name),
    },
    body: file,
  });
  const data = await readJson(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "No se pudo subir el fondo"));
  }

  const item = (data as { wallpaper?: WallpaperApiItem }).wallpaper;
  if (!item) {
    throw new Error("Respuesta no válida del servidor");
  }
  return toUploadedWallpaper(item);
}
