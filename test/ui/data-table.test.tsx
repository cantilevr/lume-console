import "@/ui/index.css";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Wine } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { type Column, DataTable, DataTableSkeleton } from "@/ui/data-table";
import { Thumbnail } from "@/ui/thumbnail";

type Wine = { id: string; name: string; region: string; price: string };

const wines: Wine[] = [
  { id: "1", name: "Quinta da Pedra", region: "Dão", price: "12,50 €" },
  { id: "2", name: "Casa do Monte", region: "Douro", price: "8,00 €" },
];

const columns: Column<Wine>[] = [
  { key: "name", header: "Name", cell: (wine) => wine.name },
  { key: "region", header: "Region", cell: (wine) => wine.region },
  { key: "price", header: "Price", cell: (wine) => wine.price, align: "end" },
];

function centreOf(element: Element) {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

describe("DataTable", () => {
  it("shows its columns' headers and a row per item", () => {
    // when
    render(<DataTable columns={columns} rows={wines} rowKey={(wine) => wine.id} />);

    // then
    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent);
    expect(headers).toEqual(["Name", "Region", "Price"]);
    const [, quinta, casa] = screen.getAllByRole("row") as [HTMLElement, HTMLElement, HTMLElement];
    const cells = within(quinta)
      .getAllByRole("cell")
      .map((cell) => cell.textContent);
    expect(cells).toEqual(["Quinta da Pedra", "Dão", "12,50 €"]);
    expect(within(casa).getByText("Casa do Monte")).toBeDefined();
  });

  it("aligns a column to the end", () => {
    // when
    render(<DataTable columns={columns} rows={wines} rowKey={(wine) => wine.id} />);

    // then
    expect(getComputedStyle(screen.getByText("12,50 €")).textAlign).toBe("end");
    expect(getComputedStyle(screen.getByRole("columnheader", { name: "Price" })).textAlign).toBe(
      "end",
    );
  });

  it("shows each row's media first, under an empty header", () => {
    // when
    render(
      <DataTable
        columns={columns}
        rows={wines}
        rowKey={(wine) => wine.id}
        media={(wine) => <span>{`photo of ${wine.name}`}</span>}
      />,
    );

    // then
    const [header, quinta] = screen.getAllByRole("row") as [HTMLElement, HTMLElement];
    expect(header.firstElementChild?.textContent).toBe("");
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
    expect(quinta.firstElementChild?.textContent).toBe("photo of Quinta da Pedra");
  });

  it("draws its first column in medium weight", () => {
    // when
    render(<DataTable columns={columns} rows={wines} rowKey={(wine) => wine.id} />);

    // then
    expect(getComputedStyle(screen.getByText("Quinta da Pedra")).fontWeight).toBe("500");
    expect(getComputedStyle(screen.getByText("Dão")).fontWeight).toBe("400");
  });

  it("mutes a cell that holds a placeholder, at normal weight", () => {
    // given
    const named: Column<Wine> = {
      key: "name",
      header: "Name",
      cell: (wine) => wine.name || "No name",
      isPlaceholder: (wine) => wine.name === "",
    };
    const unnamed = { id: "3", name: "", region: "Douro", price: "" };

    // when
    render(
      <DataTable
        columns={[named, ...columns.slice(1)]}
        rows={[...wines, unnamed]}
        rowKey={(wine) => wine.id}
      />,
    );

    // then
    const placeholder = getComputedStyle(screen.getByText("No name"));
    const name = getComputedStyle(screen.getByText("Quinta da Pedra"));
    expect(placeholder.fontWeight).toBe("400");
    expect(placeholder.color).not.toBe(name.color);
  });

  it("mutes a column it's told to", () => {
    // given
    const mutedRegion: Column<Wine> = { ...columns[1], isMuted: true };

    // when
    render(
      <DataTable
        columns={[columns[0], mutedRegion, columns[2]]}
        rows={wines}
        rowKey={(wine) => wine.id}
      />,
    );

    // then
    const region = getComputedStyle(screen.getByText("Dão"));
    expect(region.color).not.toBe(getComputedStyle(screen.getByText("12,50 €")).color);
  });

  it("has no links when it's given none", () => {
    // when
    render(<DataTable columns={columns} rows={wines} rowKey={(wine) => wine.id} />);

    // then
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("makes each row a link named by its first column", () => {
    // when
    render(
      <DataTable
        columns={columns}
        rows={wines}
        rowKey={(wine) => wine.id}
        rowLink={(wine) => <a href={`/wines/${wine.id}`} />}
      />,
    );

    // then
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Quinta da Pedra" }).getAttribute("href")).toBe(
      "/wines/1",
    );
    expect(screen.getByRole("link", { name: "Casa do Monte" }).getAttribute("href")).toBe(
      "/wines/2",
    );
  });

  it("opens each row's own link from anywhere on that row", async () => {
    // given
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={wines}
        rowKey={(wine) => wine.id}
        media={() => <span>photo</span>}
        rowLink={(wine) => (
          <a
            href={`/wines/${wine.id}`}
            onClick={(event) => {
              event.preventDefault();
              onOpen(wine.id);
            }}
          />
        )}
      />,
    );

    // when
    for (const price of ["12,50 €", "8,00 €"]) {
      const { x, y } = centreOf(screen.getByText(price));
      const hit = document.elementFromPoint(x, y);
      if (!hit) throw new Error(`nothing at ${price}`);
      await user.click(hit);
    }

    // then
    expect(onOpen.mock.calls).toEqual([["1"], ["2"]]);
  });

  it("stops once at each row's link when tabbing through it", async () => {
    // given
    const user = userEvent.setup();
    render(
      <DataTable
        columns={columns}
        rows={wines}
        rowKey={(wine) => wine.id}
        rowLink={(wine) => <a href={`/wines/${wine.id}`} />}
      />,
    );

    // when
    await user.tab();
    const first = document.activeElement?.textContent;
    await user.tab();

    // then
    expect(first).toBe("Quinta da Pedra");
    expect(document.activeElement?.textContent).toBe("Casa do Monte");
  });
});

describe("DataTableSkeleton", () => {
  it("stands in five rows of its columns while the table loads", () => {
    // when
    render(<DataTableSkeleton columns={3} />);

    // then
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(6);
    expect(rows.map((row) => row.querySelectorAll("[data-slot=skeleton]").length)).toEqual([
      3, 3, 3, 3, 3, 3,
    ]);
  });

  it("stands in the rows it's asked for", () => {
    // when
    render(<DataTableSkeleton columns={2} rows={2} />);

    // then
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("stands in a row as tall as a loaded one", () => {
    // given
    const loaded = render(<DataTable columns={columns} rows={wines} rowKey={(wine) => wine.id} />);
    const loadedHeight = screen.getAllByRole("row")[1]?.getBoundingClientRect().height;
    loaded.unmount();

    // when
    render(<DataTableSkeleton columns={3} />);

    // then
    expect(screen.getAllByRole("row")[1]?.getBoundingClientRect().height).toBe(loadedHeight);
  });

  it("stands in a row's media with a 40px square, as tall as a loaded row", () => {
    // given
    const loaded = render(
      <DataTable
        columns={columns}
        rows={wines}
        rowKey={(wine) => wine.id}
        media={() => <Thumbnail src={null} icon={<Wine />} />}
      />,
    );
    const [, loadedRow] = screen.getAllByRole("row");
    const loadedHeight = loadedRow?.getBoundingClientRect().height;
    loaded.unmount();

    // when
    render(<DataTableSkeleton columns={3} hasMedia />);

    // then
    const [, row] = screen.getAllByRole("row");
    const square = row?.querySelector("[data-slot=skeleton]");
    expect(square && [square.clientWidth, square.clientHeight]).toEqual([40, 40]);
    expect(row?.getBoundingClientRect().height).toBe(loadedHeight);
  });
});
