import { textFor } from "@/platform/i18n/text-for";

export type FileProblem = {
  text: string;
  reference: string | null;
  isFileRefused: boolean;
};

const megabyte = 1_048_576;

export function fileRefusal(code: string, file: File): FileProblem {
  return {
    text: textFor({ code, params: { size: Math.ceil((file.size / megabyte) * 10) / 10 } }),
    reference: null,
    isFileRefused: true,
  };
}
