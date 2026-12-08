import { resolveApiBase } from "./api";

export interface AppVersion {
  name: string;
  version: string;
  commit: string;
}

/**
 * Llama a `GET /api/version` (RF-01 de app-version). Usa `resolveApiBase()`
 * para funcionar tanto en cliente (navegador) como en SSR dentro de Docker.
 * Nunca lanza: ante error, timeout o respuesta no-OK devuelve `null` para que
 * el llamador (IronDeckFooter, RF-03) pueda degradar a "Versión no disponible"
 * sin romper el render del resto de la página.
 */
export async function fetchVersion(): Promise<AppVersion | null> {
  try {
    const res = await fetch(`${resolveApiBase()}/api/version`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<AppVersion>;
    if (!data.version || !data.commit) return null;
    return {
      name: data.name ?? "",
      version: data.version,
      commit: data.commit,
    };
  } catch {
    return null;
  }
}
