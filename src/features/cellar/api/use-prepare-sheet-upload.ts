import {
  codeOf,
  permissionOf,
  type PrepareSheetUploadRequest,
  schemas,
  usePrepareSheetUpload as usePrepareSheetUploadMutation,
} from "@cantilevr/lume-api-client";
import { useAction } from "@/platform/access/use-action";

export type SheetUpload = PrepareSheetUploadRequest;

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

  function run(upload: SheetUpload) {
    return action.run({ accountId, wineId, data: upload });
  }

  return { ...action, run };
}
