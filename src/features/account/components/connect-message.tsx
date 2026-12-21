import { useFocusOnMount } from "@/platform/document/use-focus-on-mount";
import { CardPage } from "@/ui/card-page";

type Props = {
  icon: React.ReactNode;
  title: string;
  description: string;
  languageLinks: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
};

export function ConnectMessage({
  icon,
  title,
  description,
  languageLinks,
  footer,
  children,
}: Props) {
  const titleRef = useFocusOnMount<HTMLHeadingElement>();
  return (
    <CardPage
      icon={icon}
      title={title}
      titleRef={titleRef}
      description={description}
      smallPrint={languageLinks}
      footer={footer}
    >
      {children}
    </CardPage>
  );
}
