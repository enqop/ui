import type { Meta, StoryObj } from "@storybook/react-vite";
import { Anchor, Map as MapIcon, Tent, Waves, X } from "lucide-react";
import * as React from "react";
import { expect } from "storybook/test";
import { IconButton, type SortableItem, SortableList } from "@/components/ui";

const steps: SortableItem[] = [
  { id: "map", label: "Read the map", icon: <MapIcon />, note: "5 min" },
  { id: "tide", label: "Check the tide", icon: <Waves />, note: "2 min" },
  { id: "boat", label: "Load the boat", icon: <Anchor />, note: "20 min" },
  { id: "camp", label: "Set up camp", icon: <Tent />, note: "1 h" },
];

const meta = {
  title: "Forms/SortableList",
  component: SortableList,
  args: { label: "What to do first", items: steps, onItemsChange: () => {} },
  argTypes: { items: { control: false } },
} satisfies Meta<typeof SortableList>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Drag a row, or focus its handle and press an arrow key. */
export const Playground: Story = {
  render: function Plan(args) {
    const [items, setItems] = React.useState([...args.items]);
    return <SortableList {...args} items={items} onItemsChange={setItems} className="w-80" />;
  },
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("button", { name: "Move Check the tide" }).focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(canvas.getAllByRole("listitem")[0]).toHaveTextContent("Check the tide");
    await expect(canvas.getByRole("button", { name: "Move Check the tide" })).toHaveFocus();
  },
};

/** A row can have its own button. Stop the press there, or the row is picked up instead. */
export const WithButton: Story = {
  render: function Plan(args) {
    const [items, setItems] = React.useState([...args.items]);
    const remove = (id: string) => setItems(items.filter((item) => item.id !== id));
    return (
      <SortableList
        {...args}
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
  },
  play: async ({ canvas, userEvent }) => {
    const handle = () => canvas.getByRole("button", { name: "Move Check the tide" });
    handle().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(handle()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(canvas.getAllByRole("listitem")[3]).toHaveTextContent("Check the tide");
    await expect(handle()).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Remove Load the boat" }));
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
  },
};
