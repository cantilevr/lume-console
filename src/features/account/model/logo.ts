/** The image types a logo can be. */
export type LogoType = "image/png" | "image/jpeg" | "image/webp";

/** A logo about to be uploaded: what's asked before uploading it. */
export type LogoUpload = {
  contentType: LogoType;
  size: number;
};

/** Where a logo is uploaded to, and the key that names it once it's there. */
export type LogoUploadTarget = {
  url: string;
  key: string;
};

/** What changing the logo sends: the uploaded logo's key. */
export type LogoChange = {
  key: string;
  version: number;
};
