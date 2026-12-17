import { X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSuggestions } from "@/features/cellar/api/use-suggestions";
import { filterTextOf, hasFilters, wineStatusOf } from "@/features/cellar/api/use-wines";
import type { SuggestField } from "@/features/cellar/model/suggestion";
import type { WineFilterValues } from "@/features/cellar/model/wine";
import { Button } from "@/ui/button";
import { Combobox } from "@/ui/combobox";
import { FilterBar, FilterBarSkeleton } from "@/ui/filter-bar";
import { ToggleGroup, ToggleGroupItem } from "@/ui/toggle-group";

type Props = {
  accountId: string;
  filters: WineFilterValues;
  onFiltersChange: (changed: WineFilterValues) => void;
  onClear: () => void;
};

const all = "ALL";

const textFields: SuggestField[] = ["producer", "region", "grape"];

export function WineFilters({ accountId, filters, onFiltersChange, onClear }: Props) {
  const { t } = useTranslation("cellar");
  return (
    <FilterBar>
      <ToggleGroup
        label={t("status")}
        variant="outline"
        value={filters.status ?? all}
        onValueChange={(chosen) => onFiltersChange({ status: wineStatusOf(chosen) })}
      >
        <ToggleGroupItem value={all}>{t("all")}</ToggleGroupItem>
        <ToggleGroupItem value="DRAFT">{t("drafts")}</ToggleGroupItem>
        <ToggleGroupItem value="PUBLISHED">{t("published")}</ToggleGroupItem>
      </ToggleGroup>
      {textFields.map((field) => (
        <TextFilter
          key={field}
          accountId={accountId}
          field={field}
          value={filters[field]}
          onApply={(value) => onFiltersChange({ [field]: value })}
        />
      ))}
      {hasFilters(filters) && (
        <Button variant="ghost" onClick={onClear}>
          <X data-icon="inline-start" />
          {t("clearFilters")}
        </Button>
      )}
    </FilterBar>
  );
}

type TextFilterProps = {
  accountId: string;
  field: SuggestField;
  value: string | undefined;
  onApply: (value: string | undefined) => void;
};

function TextFilter({ accountId, field, value, onApply }: TextFilterProps) {
  const { t } = useTranslation("cellar");
  const [text, setText] = useState(value ?? "");
  const [typed, setTyped] = useState("");
  const [applied, setApplied] = useState(value);
  const suggestions = useSuggestions(accountId, field, typed);

  if (value !== applied) {
    setApplied(value);
    setText(value ?? "");
    setTyped("");
  }

  function type(given: string) {
    setText(given);
    setTyped(given);
  }

  function apply(given: string) {
    const chosen = filterTextOf(given);
    setText(chosen ?? "");
    setTyped("");
    if (chosen !== value) onApply(chosen);
  }

  return (
    <Combobox
      label={t(field)}
      aria-label={t(field)}
      placeholder={t(field)}
      value={text}
      onValueChange={type}
      suggestions={suggestions}
      onPick={apply}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) apply(text);
      }}
      onBlur={() => apply(text)}
    />
  );
}

export function WineFiltersSkeleton() {
  return <FilterBarSkeleton fields={textFields.length} />;
}
