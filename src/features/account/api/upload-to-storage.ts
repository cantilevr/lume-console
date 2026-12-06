import { LumeApiError } from "@cantilevr/lume-api-client";

export async function uploadToStorage(url: string, file: File) {
  const response = await put(url, file);
  if (!response.ok) throw noAnswer(response.status);
}

async function put(url: string, file: File) {
  try {
    return await fetch(url, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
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
