export type PhotoType = "image/png" | "image/jpeg" | "image/webp";

export type PhotoUpload = {
  contentType: PhotoType;
  size: number;
};

export type SheetUpload = {
  contentType: "application/pdf";
  size: number;
};

export type UploadTarget = {
  url: string;
  key: string;
};
