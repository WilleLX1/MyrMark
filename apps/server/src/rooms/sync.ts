import type { MapSchema, Schema } from "@colyseus/schema";

/**
 * Synkar en Colyseus MapSchema mot en lista av DTO:er (id-baserat).
 * Lägger till nya, uppdaterar befintliga och tar bort försvunna poster.
 */
export function syncMap<TSchema extends Schema, TDto extends { id: string }>(
  map: MapSchema<TSchema>,
  items: TDto[],
  create: (item: TDto) => TSchema,
  update?: (schema: TSchema, item: TDto) => void,
): void {
  const ids = new Set(items.map((i) => i.id));
  for (const key of Array.from(map.keys())) {
    if (!ids.has(key)) map.delete(key);
  }
  for (const item of items) {
    const existing = map.get(item.id);
    if (existing) {
      update?.(existing, item);
    } else {
      map.set(item.id, create(item));
    }
  }
}
