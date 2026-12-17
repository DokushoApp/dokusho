import React, {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {DndContext, DragOverlay, PointerSensor, useSensor, useSensors} from "@dnd-kit/core";
import {horizontalListSortingStrategy, SortableContext, useSortable} from "@dnd-kit/sortable";
import {cn} from "@/lib/utils";

// Direction A "Quiet" (design canvas: Dokusho shelf chips, DESIGN.md → Design decisions). 32px pills, 16px sides.
// Current: a soft raised fill (10% text over the ground) and bold text. Others: ash text; hover a fainter fill (4%).
// Counts: 12px tabular, ash at 80%, never for 0. Low contrast so the covers stay the hero.
const PILL = "flex h-8 shrink-0 items-center gap-2 rounded-full px-4 text-sm leading-none whitespace-nowrap";
const CURRENT = "bg-[color-mix(in_oklab,var(--foreground)_10%,var(--background))]";
const HOVER = "hover:bg-[color-mix(in_oklab,var(--foreground)_4%,var(--background))]";
const look = (active) => active
  ? `${CURRENT} font-bold text-foreground`
  : `${HOVER} font-medium text-muted-foreground hover:text-foreground`;

const Content = ({item}) => (
  <>
    <span>{item.label}</span>
    {item.count > 0 && <span className="text-xs font-medium tabular-nums text-muted-foreground/80">{item.count}</span>}
  </>
);

/** A chip that drags. While it's away, its place in the row is the drop zone: a dotted pill, the same size. */
const Chip = ({item, active, onChange}) => {
  const {attributes, listeners, setNodeRef, transform, transition, isDragging} = useSortable({
    id: item.id, transition: {duration: 150, easing: "cubic-bezier(0.22, 1, 0.36, 1)"},
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      role="tab"
      aria-selected={active}
      aria-roledescription={attributes["aria-roledescription"]}
      onClick={() => onChange(item.id)}
      {...listeners}
      style={{transform: transform ? `translate3d(${transform.x}px, 0, 0)` : undefined, transition}}
      className={cn(PILL, "cursor-grab transition-colors will-change-transform",
        isDragging ? "bg-transparent outline-2 -outline-offset-2 outline-shu/60 outline-dashed" : look(active))}
    >
      <span className={cn("contents", isDragging && "invisible")}><Content item={item}/></span>
    </button>
  );
};

/**
 * Library shelves as chips (DESIGN.md → Library): filters over one grid, so pills rather than section tabs.
 * Drag a chip to reorder: it starts after 4px of movement (no hold; a click stays a click). The dragged chip
 * becomes a glass pill that follows the pointer anywhere, above everything; near the row the chip whose centre is
 * nearest the pointer's x makes room, so the order follows the pointer without jumps at the gaps. Let go near the
 * row to place it, anywhere else to put it back. `onReorder(activeId, overId)`.
 */
const ShelfChips = ({items, value, onChange, onReorder, label}) => {
  const sensors = useSensors(useSensor(PointerSensor, {activationConstraint: {distance: 4}}));
  const [dragged, setDragged] = useState(null);
  const draggedItem = items.find(i => i.id === dragged);
  const rowRef = useRef(null);

  // Target = the chip nearest the pointer's x while the pointer is within 32px of the row; elsewhere none.
  // Uses the rects measured when the drag began, so each move is one pass over the chips.
  const nearestToPointer = ({pointerCoordinates: p, droppableContainers, droppableRects}) => {
    const row = rowRef.current?.getBoundingClientRect();
    if (!p || !row || p.y < row.top - 32 || p.y > row.bottom + 32) return [];
    let best = null;
    for (const container of droppableContainers) {
      const r = droppableRects.get(container.id);
      if (!r) continue;
      const value = Math.abs(r.left + r.width / 2 - p.x);
      if (!best || value < best.data.value) best = {id: container.id, data: {droppableContainer: container, value}};
    }
    return best ? [best] : [];
  };
  const start = (id) => { setDragged(id); document.body.style.cursor = 'grabbing'; };
  const end = () => { setDragged(null); document.body.style.cursor = ''; };
  useEffect(() => () => { document.body.style.cursor = ''; }, []); // leaving mid-drag mustn't strand the cursor

  return (
    <DndContext sensors={sensors} collisionDetection={nearestToPointer}
                onDragStart={({active}) => start(active.id)}
                onDragCancel={end}
                onDragEnd={({active, over}) => { end(); if (over && active.id !== over.id) onReorder(active.id, over.id); }}>
      <div ref={rowRef} role="tablist" aria-label={label} className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 py-1">
        <SortableContext items={items.map(i => i.id)} strategy={horizontalListSortingStrategy}>
          {items.map(item => <Chip key={item.id} item={item} active={item.id === value} onChange={onChange}/>)}
        </SortableContext>
      </div>
      {/* In a portal on <body>: no scrolling or transformed ancestor can clip it or become its frame. */}
      {createPortal(
        <DragOverlay zIndex={100} dropAnimation={{duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)"}}>
          {draggedItem && (
            <div className={cn(PILL, "w-fit scale-[1.06] cursor-grabbing backdrop-blur-md backdrop-saturate-150",
              "shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_14%,transparent),0_18px_36px_-14px_rgba(0,0,0,.65)]",
              "bg-card/55 text-foreground", draggedItem.id === value ? "font-bold" : "font-medium")}>
              <Content item={draggedItem}/>
            </div>
          )}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
};

export default ShelfChips;
