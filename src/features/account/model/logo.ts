export type LogoType = "image/png" | "image/jpeg" | "image/webp";

export type LogoUpload = {
  contentType: LogoType;
  size: number;
};

export type LogoUploadTarget = {
  url: string;
  key: string;
};

export type LogoChange = {
  key: string;
  version: number;
};
