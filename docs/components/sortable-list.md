# SortableList

Rows that people put in their own order. A row is picked up like a card, and the others make
room for it. The handle also works with the arrow keys.

**Use** for up to about ten things whose order means something: priorities, steps, favourites.

**Avoid** it for long lists, and for an order that a rule can make: sort those.

```tsx
import { SortableList } from "@/components/ui/sortable-list";
```

| Prop | Type | |
| --- | --- | --- |
| `label` | `string` | **Required.** What is put in order: "What to do first". Read by screen readers. |
| `items` | `readonly SortableItem[]` | **Required.** |
| `onItemsChange` | `(items: SortableItem[]) => void` | **Required.** Called with the new order when a row is let go. |
| `className` | `string` |  |

## Types

```ts
export interface SortableItem {
  id: string;
  label: string;
  /** An icon or a picture at the start. */
  icon?: React.ReactNode;
  /** A few words at the end, before the handle. */
  note?: React.ReactNode;
}
```

## Examples

### Basic

Drag a row, or focus its handle and press an arrow key.

```tsx
const steps: SortableItem[] = [
  { id: "map", label: "Read the map", icon: <MapIcon />, note: "5 min" },
  { id: "tide", label: "Check the tide", icon: <Waves />, note: "2 min" },
  { id: "boat", label: "Load the boat", icon: <Anchor />, note: "20 min" },
  { id: "camp", label: "Set up camp", icon: <Tent />, note: "1 h" },
];

function Plan() {
  const [items, setItems] = React.useState([...steps]);
  return (
    <SortableList
      label="What to do first"
      items={items}
      onItemsChange={setItems}
      className="w-80"
    />
  );
}
```

### With button

A row can have its own button. Stop the press there, or the row is picked up instead.

```tsx
// `steps` is the same as above.

function Plan() {
  const [items, setItems] = React.useState([...steps]);
  const remove = (id: string) => setItems(items.filter((item) => item.id !== id));
  return (
    <SortableList
      label="What to do first"
      items={items.map((item) => ({
        ...item,
        note: (
          <span onPointerDown={(event) => event.stopPropagation()}>
            <IconButton
              size="sm"
              tooltip={false}
              label={`Remove ${item.label}`}
              icon={<X />}
              onClick={() => remove(item.id)}
            />
          </span>
        ),
      }))}
      onItemsChange={setItems}
      className="w-80"
    />
  );
}
```
