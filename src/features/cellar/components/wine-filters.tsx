import { X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { type SuggestionField, useSuggestions } from "@/features/cellar/api/use-suggestions";
import {
  filterTextOf,
  hasFilters,
  type WineFilterValues,
  wineStatusOf,
} from "@/features/cellar/api/use-wines";
import { Button } from "@/ui/button";
import { Combobox } from "@/ui/combobox";
import { FilterBar, FilterBarSkeleton } from "@/ui/filter-bar";
import { ToggleGroup, ToggleGroupItem } from "@/ui/toggle-group";

type Props = {
  accountId: string;
  filters: WineFilterValues;
  onFiltersChange: (filters: WineFilterValues) => void;
};

const all = "ALL";

const textFields: SuggestionField[] = ["producer", "region", "grape"];

export function WineFilters({ accountId, filters, onFiltersChange }: Props) {
  const { t } = useTranslation("cellar");
  const change = (changed: WineFilterValues) => onFiltersChange({ ...filters, ...changed });
  return (
    <FilterBar>
      <ToggleGroup
        label={t("status")}
        variant="outline"
        value={filters.status ?? all}
        onValueChange={(chosen) => change({ status: wineStatusOf(chosen) })}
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
          onApply={(value) => change({ [field]: value })}
        />
      ))}
      {hasFilters(filters) && (
        <Button variant="ghost" onClick={() => onFiltersChange({})}>
          <X data-icon="inline-start" />
          {t("clearFilters")}
        </Button>
      )}
    </FilterBar>
  );
}

type TextFilterProps = {
  accountId: string;
  field: SuggestionField;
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
