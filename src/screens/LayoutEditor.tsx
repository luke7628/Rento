import { useRef, useState, type PointerEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { newRoomId, roomsOf, saveRooms, useData, type Room } from '../data';
import { BottomSheet, Button, Icon, Segmented } from '../ui';
import { floorLabel } from '../ui/format';
import { Field, FieldGroup, Input, MoneyInput } from './common';

const COLS = 3;
const ROW_H = 84;
const GAP = 6;

type Drag = { id: string; mode: 'move' | 'resize'; dx: number; dy: number; moved: boolean; startX: number; startY: number };

function overlaps(a: Room, b: Room) {
  return a.floor === b.floor && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function LayoutEditor() {
  const { propertyId = '' } = useParams();
  const d = useData();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Room[]>(() => roomsOf(d, propertyId).map((r) => ({ ...r })));
  const [extraFloors, setExtraFloors] = useState<number[]>([]);
  const floors = [...new Set([0, ...draft.map((r) => r.floor), ...extraFloors])].sort((a, b) => a - b);
  const [floor, setFloor] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const property = d.property.find((p) => p.id === propertyId);

  const onFloor = draft.filter((r) => r.floor === floor);
  const rows = Math.max(3, ...onFloor.map((r) => r.y + r.h)) + 1;

  const cellAt = (clientX: number, clientY: number) => {
    const rect = gridRef.current!.getBoundingClientRect();
    const colW = (rect.width - GAP * (COLS - 1)) / COLS;
    return {
      x: Math.floor((clientX - rect.left) / (colW + GAP)),
      y: Math.floor((clientY - rect.top) / (ROW_H + GAP)),
    };
  };

  const tryUpdate = (id: string, patch: Partial<Room>) => {
    setDraft((rooms) => {
      const cur = rooms.find((r) => r.id === id)!;
      const next = { ...cur, ...patch };
      if (next.x < 0 || next.y < 0 || next.w < 1 || next.h < 1 || next.x + next.w > COLS) return rooms;
      if (rooms.some((r) => r.id !== id && overlaps(r, next))) return rooms;
      return rooms.map((r) => (r.id === id ? next : r));
    });
  };

  const onDown = (e: PointerEvent, room: Room, mode: Drag['mode']) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const c = cellAt(e.clientX, e.clientY);
    drag.current = { id: room.id, mode, dx: c.x - room.x, dy: c.y - room.y, moved: false, startX: e.clientX, startY: e.clientY };
  };

  const onMove = (e: PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    if (!g.moved && Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < 6) return;
    g.moved = true;
    const c = cellAt(e.clientX, e.clientY);
    const room = draft.find((r) => r.id === g.id)!;
    if (g.mode === 'move') tryUpdate(g.id, { x: c.x - g.dx, y: c.y - g.dy });
    else tryUpdate(g.id, { w: c.x - room.x + 1, h: c.y - room.y + 1 });
  };

  const onUp = () => {
    const g = drag.current;
    drag.current = null;
    if (g && !g.moved) setSelected(g.id);
  };

  const add = (kind: Room['kind']) => {
    let spot = { x: 0, y: 0 };
    search: for (let y = 0; ; y++) {
      for (let x = 0; x < COLS; x++) {
        const probe = { x, y, w: 1, h: 1, floor } as Room;
        if (!draft.some((r) => overlaps(r, probe))) {
          spot = { x, y };
          break search;
        }
      }
    }
    const n = draft.filter((r) => r.kind === 'room').length + 1;
    const room: Room = {
      id: newRoomId(),
      property_id: propertyId,
      label: kind === 'room' ? `R${n}` : 'Common',
      kind,
      floor,
      ...spot,
      w: 1,
      h: 1,
      default_rent: kind === 'room' ? 0 : null,
    };
    setDraft((rooms) => [...rooms, room]);
    setSelected(room.id);
  };

  const done = async () => {
    try {
      await saveRooms(d, propertyId, draft);
      navigate(-1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const sel = draft.find((r) => r.id === selected);

  return (
    <div className="flex-1 flex flex-col min-h-dvh">
      <header className="sticky top-0 z-20 min-h-12 bg-light-surface-container-lowest/85 backdrop-blur-md border-b border-light-outline-variant px-page-margin grid grid-cols-3 items-center">
        <button type="button" onClick={() => navigate(-1)} className="justify-self-start font-label text-label-lg text-primary cursor-pointer">
          Cancel
        </button>
        <h1 className="font-title text-title-md text-center">{property?.name ?? 'Edit layout'}</h1>
        <button type="button" onClick={done} className="justify-self-end font-label text-label-lg text-primary cursor-pointer">
          Done
        </button>
      </header>

      <div className="flex-1 flex flex-col gap-gutter-md px-page-margin pt-gutter-md pb-28">
        <div className="flex gap-gutter-sm items-center">
          <Segmented
            className="flex-1"
            options={floors.map((f) => ({ value: String(f), label: floorLabel(f) }))}
            value={String(floor)}
            onChange={(v) => setFloor(Number(v))}
          />
          <button
            type="button"
            aria-label="Add floor"
            onClick={() => {
              const f = Math.max(...floors) + 1;
              setExtraFloors((x) => [...x, f]);
              setFloor(f);
            }}
            className="w-9 h-9 rounded-md bg-light-surface-container-high flex items-center justify-center cursor-pointer"
          >
            <Icon name="add" />
          </button>
        </div>

        <div
          ref={gridRef}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => (drag.current = null)}
          className="relative grid touch-none select-none rounded-lg"
          style={{
            gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
            gridAutoRows: `${ROW_H}px`,
            gridTemplateRows: `repeat(${rows}, ${ROW_H}px)`,
            gap: GAP,
            backgroundImage: 'radial-gradient(circle, var(--color-light-outline) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }}
        >
          {onFloor.map((r) => (
            <div
              key={r.id}
              onPointerDown={(e) => onDown(e, r, 'move')}
              style={{ gridColumn: `${r.x + 1} / span ${r.w}`, gridRow: `${r.y + 1} / span ${r.h}` }}
              className={`relative rounded-md p-gutter-sm flex flex-col justify-between cursor-grab ${
                r.kind === 'common' ? 'border border-dashed border-light-outline bg-light-surface-container-lowest/70' : 'bg-light-surface-container-high'
              } ${selected === r.id ? 'ring-2 ring-primary' : ''}`}
            >
              <span className="font-label text-label-md text-light-on-surface">{r.label}</span>
              {r.kind === 'room' && r.default_rent ? (
                <span className="font-body text-body-sm text-light-on-surface-variant">${r.default_rent}</span>
              ) : null}
              {selected === r.id ? (
                <span
                  onPointerDown={(e) => onDown(e, r, 'resize')}
                  className="absolute -right-1.5 -bottom-1.5 w-4 h-4 rounded-full bg-light-surface-container-lowest border-2 border-primary cursor-nwse-resize"
                />
              ) : null}
            </div>
          ))}
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant text-center">Drag to move · drag the corner to resize · tap to edit</p>
      </div>

      <div className="fixed bottom-0 inset-x-0 max-w-[430px] mx-auto grid grid-cols-2 gap-gutter-sm px-page-margin pt-gutter-sm pb-[max(12px,env(safe-area-inset-bottom))] bg-light-surface/95 backdrop-blur-md border-t border-light-outline-variant">
        <Button variant="secondary" onClick={() => add('room')}>
          <Icon name="add" /> Add room
        </Button>
        <Button variant="secondary" onClick={() => add('common')}>
          <Icon name="add" /> Add common area
        </Button>
      </div>

      <BottomSheet open={Boolean(sel)} onClose={() => setSelected(null)} title={sel?.label} showCloseButton>
        {sel ? (
          <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
            <FieldGroup>
              <Field label="Label">
                <Input value={sel.label} onChange={(e) => tryUpdate(sel.id, { label: e.target.value })} />
              </Field>
              <Field label="Type">
                <Segmented
                  className="w-48"
                  options={[
                    { value: 'room', label: 'Room' },
                    { value: 'common', label: 'Common area' },
                  ]}
                  value={sel.kind}
                  onChange={(v) => tryUpdate(sel.id, { kind: v, default_rent: v === 'room' ? (sel.default_rent ?? 0) : null })}
                />
              </Field>
              {sel.kind === 'room' ? (
                <Field label="Default rent per fortnight">
                  <MoneyInput value={sel.default_rent ?? 0} onChange={(v) => tryUpdate(sel.id, { default_rent: v })} />
                </Field>
              ) : null}
            </FieldGroup>
            <Button
              variant="destructive"
              onClick={() => {
                setDraft((rooms) => rooms.filter((r) => r.id !== sel.id));
                setSelected(null);
              }}
            >
              Delete
            </Button>
          </div>
        ) : null}
      </BottomSheet>

      <BottomSheet open={Boolean(error)} onClose={() => setError(null)} title="Can't save layout" showCloseButton>
        <p className="font-body text-body-md pb-gutter-lg">{error}</p>
      </BottomSheet>
    </div>
  );
}
