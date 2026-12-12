import {
  codeOf,
  permissionOf,
  type PreparePhotoUploadRequest,
  schemas,
  usePreparePhotoUpload as usePreparePhotoUploadMutation,
} from "@cantilevr/lume-api-client";
import { useAction } from "@/platform/access/use-action";

export type PhotoUpload = PreparePhotoUploadRequest;

type Checked = { upload: PhotoUpload; refusal: null } | { upload: null; refusal: string };

const photoUploadSchema = schemas.PreparePhotoUploadBody;

export const acceptedPhotoTypes = photoUploadSchema.shape.contentType.options.join(",");

export function checkedPhoto(file: File): Checked {
  const checked = photoUploadSchema.safeParse({ contentType: file.type, size: file.size });
  if (checked.success) return { upload: checked.data, refusal: null };
  const [issue] = checked.error.issues;
  return { upload: null, refusal: issue ? codeOf(issue, photoUploadSchema) : "request.invalid" };
}

export function usePreparePhotoUpload(accountId: string, wineId: string) {
  const action = useAction({
    permission: permissionOf.preparePhotoUpload,
    mutation: usePreparePhotoUploadMutation(),
  });

  function run(upload: PhotoUpload) {
    return action.run({ accountId, wineId, data: upload });
  }

  return { ...action, run };
}
