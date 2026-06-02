import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { motion } from 'framer-motion';
import { RankingItem } from '@/data/types';

interface RankingQuestionProps {
  questionId: string;
  items: RankingItem[];
  value?: string[];
  onChange: (order: string[]) => void;
}

/** Deterministic shuffle so the same question always starts the same way. */
function seededShuffle<T>(arr: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function SortableRow({ item, index }: { item: RankingItem; index: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-3 sm:p-4 rounded-xl border-2 bg-background/70 backdrop-blur transition-colors ${
        isDragging ? 'border-primary glow-sm' : 'border-border hover:border-primary/40'
      }`}
    >
      <span className="flex-shrink-0 w-7 h-7 rounded-full gradient-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
        {index + 1}
      </span>
      <span className="flex-1 text-foreground/90 text-sm sm:text-base">{item.label}</span>
      <button
        type="button"
        className="flex-shrink-0 touch-none p-2 -m-2 text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing"
        aria-label="Sleep om te verplaatsen"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-5 h-5" />
      </button>
    </div>
  );
}

export default function RankingQuestion({ questionId, items, value, onChange }: RankingQuestionProps) {
  const initial = useMemo(
    () => (value && value.length === items.length ? value : seededShuffle(items, questionId).map((i) => i.id)),
    [questionId, items, value],
  );
  const [order, setOrder] = useState<string[]>(initial);

  // Sync initial order outward on first mount so "Volgende" is enabled.
  useEffect(() => {
    if (!value) onChange(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = order.indexOf(active.id as string);
    const newIndex = order.indexOf(over.id as string);
    const next = arrayMove(order, oldIndex, newIndex);
    setOrder(next);
    onChange(next);
  };

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
        Sleep om te ordenen, bovenaan = beste
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {order.map((id, idx) => {
              const item = byId.get(id);
              if (!item) return null;
              return <SortableRow key={id} item={item} index={idx} />;
            })}
          </div>
        </SortableContext>
      </DndContext>
    </motion.div>
  );
}
