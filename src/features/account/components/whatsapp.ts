import { parsePhoneNumberFromString } from "libphonenumber-js";

export function formattedWhatsapp(phone: string) {
  return parsePhoneNumberFromString(phone)?.formatInternational() ?? phone;
}
