import { FeatureDescriptor } from "./types";
import {
  Favorites,
  LocalizedText,
  pickerPrograms,
  pickerValues,
  programChoices,
  programToShow,
} from "./program-list";

// The appliance can still report the old selection for a moment after accepting a new one.
export const PICK_SETTLE_MS = 15_000;

export interface PickerView {
  values: Array<{ id: string; title: LocalizedText }>;
  /** undefined: keep what the picker shows. */
  value: string | null | undefined;
}

export class ProgramPicker {
  private selected: string | null | undefined;
  private base: string | null = null;
  private picked: { id: string; atMs: number } | null = null;

  favorites: Favorites = {};

  /** null: nothing is selected, or the appliance reports a program it never described. */
  reportSelected(name: string | null): void {
    this.selected = name;
  }

  reportBase(name: string | null): void {
    this.base = name;
  }

  pick(id: string, nowMs: number): void {
    this.picked = { id, atMs: nowMs };
  }

  forgetPick(): void {
    this.picked = null;
  }

  view(programs: FeatureDescriptor[], shown: string | null, nowMs: number): PickerView {
    const offered = pickerPrograms(programs, this.favorites);
    const current =
      this.selected === undefined ? shown : programToShow(this.selected, this.base, offered);
    let value = this.selected === undefined ? undefined : current;
    if (this.picked) {
      const settled = current === this.picked.id || nowMs - this.picked.atMs >= PICK_SETTLE_MS;
      if (settled) this.picked = null;
      else value = undefined;
    }

    // Whatever is selected or just picked is listed, also when the picker would not offer it.
    const known = new Set(programs.map((p) => p.name));
    const names = new Set(offered);
    for (const name of [current, this.picked?.id]) {
      if (name && known.has(name)) names.add(name);
    }
    if (value && !names.has(value)) value = null;
    return { values: pickerValues(programChoices([...names], this.favorites)), value };
  }
}
