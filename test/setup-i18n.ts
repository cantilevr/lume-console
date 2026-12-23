import { beforeAll, beforeEach } from "vitest";
import { startLanguage } from "@/app/i18n";
import { changeLanguage } from "@/platform/i18n/language";

beforeAll(startLanguage);

beforeEach(() => changeLanguage("en"));
