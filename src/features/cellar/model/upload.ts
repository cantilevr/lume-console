/** The image types a wine's photo can be. */
export type PhotoType = "image/png" | "image/jpeg" | "image/webp";

/** A photo about to be uploaded: what's asked before uploading it. */
export type PhotoUpload = {
  contentType: PhotoType;
  size: number;
};

/** A technical sheet about to be uploaded: what's asked before uploading it. */
export type SheetUpload = {
  contentType: "application/pdf";
  size: number;
};

/** Where a file is uploaded to, and the key that names it once it's there. */
export type UploadTarget = {
  url: string;
  key: string;
};
