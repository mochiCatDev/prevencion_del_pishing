import { API_BASE_URL } from "./auth";

/** Resultado real devuelto por el buscador del backend. */
export interface WebResult {
  title: string;
  url: string;
  snippet: string;
}

export interface WebSearchResponse {
  query: string;
  /** Proveedor que respondió: "duckduckgo", "bing" o "wikipedia". */
  source: string;
  results: WebResult[];
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/** Pide al backend una búsqueda web real para el texto dado. */
export async function searchWeb(query: string): Promise<WebSearchResponse> {
  const response = await fetch(
    `${API_BASE_URL}/web/search?q=${encodeURIComponent(query)}`,
  );
  const data = await readJson(response);

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : "No se pudo realizar la búsqueda";
    throw new Error(message);
  }

  return data as WebSearchResponse;
}
