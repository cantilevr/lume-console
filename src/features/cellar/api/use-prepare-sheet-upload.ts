import {
  codeOf,
  permissionOf,
  schemas,
  usePrepareSheetUpload as usePrepareSheetUploadMutation,
} from "@cantilevr/lume-api-client";
import type { SheetUpload, UploadTarget } from "@/features/cellar/model/upload";
import { useAction } from "@/platform/access/use-action";

type Checked = { upload: SheetUpload; refusal: null } | { upload: null; refusal: string };

const sheetUploadSchema = schemas.PrepareSheetUploadBody;

export const acceptedSheetTypes = sheetUploadSchema.shape.contentType.options.join(",");

export function checkedSheet(file: File): Checked {
  const checked = sheetUploadSchema.safeParse({ contentType: file.type, size: file.size });
  if (checked.success) return { upload: checked.data, refusal: null };
  const [issue] = checked.error.issues;
  return { upload: null, refusal: issue ? codeOf(issue, sheetUploadSchema) : "request.invalid" };
}

export function usePrepareSheetUpload(accountId: string, wineId: string) {
  const action = useAction({
    permission: permissionOf.prepareSheetUpload,
    mutation: usePrepareSheetUploadMutation(),
  });

  async function run(upload: SheetUpload): Promise<UploadTarget> {
    const { url, key } = await action.run({ accountId, wineId, data: upload });
    return { url, key };
  }

  return { ...action, run };
}
