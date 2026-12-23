import { LumeApiError } from "@cantilevr/lume-api-client";

const UPLOAD_TIMEOUT_MS = 60_000;

export async function uploadToStorage(url: string, file: File, timeoutMs = UPLOAD_TIMEOUT_MS) {
  const response = await put(url, file, timeoutMs);
  if (!response.ok) throw noAnswer(response.status);
}

async function put(url: string, file: File, timeoutMs: number) {
  try {
    return await fetch(url, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (cause) {
    throw noAnswer(cause);
  }
}

function noAnswer(cause: unknown) {
  return new LumeApiError({
    status: null,
    code: "client.api.unreachable",
    traceId: null,
    cause,
  });
}
