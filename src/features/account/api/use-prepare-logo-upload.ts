import {
  codeOf,
  permissionOf,
  type PrepareLogoUploadRequest,
  schemas,
  usePrepareLogoUpload as usePrepareLogoUploadMutation,
} from "@cantilevr/lume-api-client";
import { useAction } from "@/platform/access/use-action";

export type LogoUpload = PrepareLogoUploadRequest;

type Checked = { upload: LogoUpload; refusal: null } | { upload: null; refusal: string };

const logoUploadSchema = schemas.PrepareLogoUploadBody;

export const acceptedLogoTypes = logoUploadSchema.shape.contentType.options.join(",");

export function checkedLogo(file: File): Checked {
  const checked = logoUploadSchema.safeParse({ contentType: file.type, size: file.size });
  if (checked.success) return { upload: checked.data, refusal: null };
  const [issue] = checked.error.issues;
  return { upload: null, refusal: issue ? codeOf(issue, logoUploadSchema) : "request.invalid" };
}

export function usePrepareLogoUpload(accountId: string) {
  const action = useAction({
    permission: permissionOf.prepareLogoUpload,
    mutation: usePrepareLogoUploadMutation(),
  });

  function run(upload: LogoUpload) {
    return action.run({ accountId, data: upload });
  }

  return { ...action, run };
}
