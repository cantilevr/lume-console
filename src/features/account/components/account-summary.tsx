import { parsePhoneNumberFromString } from "libphonenumber-js";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account/api/use-account";
import { Badge } from "@/ui/badge";
import { DescriptionItem, DescriptionList } from "@/ui/description-list";

type Props = {
  accountId: string;
};

export function AccountSummary({ accountId }: Props) {
  const { t } = useTranslation("account");
  const { t: tPlatform } = useTranslation("platform");
  const { whatsapp, products } = useAccount(accountId);

  return (
    <DescriptionList>
      <DescriptionItem term={t("whatsapp")} isPlaceholder={whatsapp === null}>
        {whatsapp === null ? t("notSet") : formatted(whatsapp)}
      </DescriptionItem>
      <DescriptionItem term={t("products")} isPlaceholder={products.length === 0}>
        {products.length === 0
          ? t("noProducts")
          : products.map((product) => (
              <Badge key={product} variant="secondary">
                {tPlatform(product)}
              </Badge>
            ))}
      </DescriptionItem>
    </DescriptionList>
  );
}

function formatted(phone: string) {
  return parsePhoneNumberFromString(phone)?.formatInternational() ?? phone;
}
