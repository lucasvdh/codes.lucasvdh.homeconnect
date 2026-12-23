import { FeatureDescriptor } from "./types";

export interface Favorite {
  name?: string;
  /** "Off" | "Program", or a hob/hood shortcut that is not a program. */
  functionality?: string;
}

/** Slot ("001") -> what the user saved there. */
export type Favorites = Record<string, Favorite>;

export type Language = "en" | "nl" | "de";
export type LocalizedText = Record<Language, string>;
export type ProgramUse = "any" | "select" | "start";

export interface ProgramChoice {
  id: string;
  title: LocalizedText;
  category: LocalizedText;
}

const FAVORITE = /^BSH\.Common\.Program\.Favorite\.(\d+)$/;
const FAVORITE_SETTING = /^BSH\.Common\.Setting\.Favorite\.(\d+)\.(Name|Functionality)$/;
// Oven recipes (hundreds of them) and follow-ups of a running program stay out of the picker.
const NOT_IN_PICKER = /\.Program\.(Dish\.(Automatic|Recommendation)|SubsequentMode)\./;

function text(en: string, nl: string, de: string): LocalizedText {
  return { en, nl, de };
}

const FAVORITE_TEXT = text("Favorite", "Favoriet", "Favorit");

const CATEGORY_TEXT: Record<string, LocalizedText> = {
  Automatic: text("Automatic", "Automatisch", "Automatik"),
  Beverage: text("Drink", "Drank", "Getränk"),
  Cleaning: text("Cleaning", "Reiniging", "Reinigung"),
  CleaningModes: text("Cleaning", "Reiniging", "Reinigung"),
  CoffeeWorld: text("Coffee world", "Koffiewereld", "Coffee World"),
  Conv: text("Conventional", "Conventioneel", "Konventionell"),
  CookingSensor: text("Cooking sensor", "Kooksensor", "Kochsensor"),
  Dish: text("Dish", "Gerecht", "Gericht"),
  FryingSensor: text("Frying sensor", "Braadsensor", "Bratsensor"),
  FullSteam: text("Steam", "Stoom", "Dampf"),
  HeatingMode: text("Heating mode", "Verwarmingsstand", "Heizart"),
  MeatProbe: text("Meat probe", "Vleesthermometer", "Bratenthermometer"),
  Microwave: text("Microwave", "Magnetron", "Mikrowelle"),
  MyCoffee: text("My coffee", "Mijn koffie", "Mein Kaffee"),
  Recommendation: text("Recommended", "Aanbevolen", "Empfehlung"),
  Steam: text("Steam", "Stoom", "Dampf"),
  SteamModes: text("Steam", "Stoom", "Dampf"),
  SubsequentMode: text("Follow-up", "Vervolg", "Anschlussfunktion"),
};

export function prettify(segment: string): string {
  return segment
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/(\d)([A-Z][a-z])/g, "$1 $2")
    .trim();
}

// Excludes look-alikes such as BSH.Common.Status.Program.All.Count.Started.
export function isProgram(name: string): boolean {
  return name.includes(".Program.") && !/\.(Status|Setting|Event|Option|Command)\./.test(name);
}

export function programFeatures(
  features: Record<string, FeatureDescriptor>,
): FeatureDescriptor[] {
  return Object.values(features).filter((f) => typeof f.name === "string" && isProgram(f.name));
}

function favoriteSlot(name: string): string | null {
  return FAVORITE.exec(name)?.[1] ?? null;
}

function isSaved(favorite: Favorite | undefined): boolean {
  if (favorite?.functionality != null) return favorite.functionality === "Program";
  return Boolean(favorite?.name?.trim());
}

function executionOf(program: FeatureDescriptor): string {
  return String(program.execution ?? "").toLowerCase();
}

export function offeredPrograms(
  programs: FeatureDescriptor[],
  favorites: Favorites,
  use: ProgramUse,
): string[] {
  // Washers declare every program "none" until they report otherwise, so then it says nothing.
  const noneIsMeaningful = programs.some((p) => executionOf(p) !== "none");
  const impossible = { any: "", select: "startonly", start: "selectonly" }[use];
  return programs
    .filter((program) => {
      const slot = favoriteSlot(program.name);
      if (slot != null && !isSaved(favorites[slot])) return false;
      const execution = executionOf(program);
      if (execution === "none" && noneIsMeaningful) return false;
      return execution === "" || execution !== impossible;
    })
    .map((program) => program.name);
}

export function pickerPrograms(programs: FeatureDescriptor[], favorites: Favorites): string[] {
  return offeredPrograms(programs, favorites, "select").filter((n) => !NOT_IN_PICKER.test(n));
}

// Favorites are left out: an appliance with nothing but empty slots has nothing to pick.
export function hasProgramPicker(features: Record<string, FeatureDescriptor>): boolean {
  const selectable = Object.values(features).some(
    (f) => f.name === "BSH.Common.Root.SelectedProgram",
  );
  return selectable && pickerPrograms(programFeatures(features), {}).length > 0;
}

function categoryOf(name: string): LocalizedText {
  if (favoriteSlot(name) != null) return FAVORITE_TEXT;
  const [, path = ""] = name.split(".Program.");
  const segments = path.split(".");
  const leaf = segments.pop();
  // Washers repeat the name as its own group: "Cotton.Cotton.Cotton".
  const groups = [...new Set(segments)].filter((segment) => segment !== leaf);
  const join = (language: Language): string =>
    groups.map((g) => CATEGORY_TEXT[g]?.[language] ?? prettify(g)).join(" · ");
  return text(join("en"), join("nl"), join("de"));
}

function titleOf(name: string, favorites: Favorites): LocalizedText {
  const slot = favoriteSlot(name);
  if (slot == null) {
    const title = prettify(name.split(".").pop() as string);
    return text(title, title, title);
  }
  const given = favorites[slot]?.name?.trim();
  if (given) return text(given, given, given);
  const number = Number(slot);
  return text(
    `${FAVORITE_TEXT.en} ${number}`,
    `${FAVORITE_TEXT.nl} ${number}`,
    `${FAVORITE_TEXT.de} ${number}`,
  );
}

/** Favorites first in slot order, the rest by name. */
export function programChoices(names: string[], favorites: Favorites): ProgramChoice[] {
  return names
    .map((id) => ({ id, title: titleOf(id, favorites), category: categoryOf(id) }))
    .sort((a, b) => {
      const slotA = favoriteSlot(a.id);
      const slotB = favoriteSlot(b.id);
      if (slotA != null || slotB != null) {
        if (slotA == null) return 1;
        if (slotB == null) return -1;
        return Number(slotA) - Number(slotB);
      }
      return (
        a.title.en.localeCompare(b.title.en, "en", { numeric: true }) ||
        a.category.en.localeCompare(b.category.en, "en")
      );
    });
}

/** Picker entries have no second line, so equal titles carry their category. */
export function pickerValues(choices: ProgramChoice[]): Array<{ id: string; title: LocalizedText }> {
  const count = new Map<string, number>();
  for (const { title } of choices) count.set(title.en, (count.get(title.en) ?? 0) + 1);
  return choices.map(({ id, title, category }) => {
    if ((count.get(title.en) ?? 0) < 2 || !category.en) return { id, title };
    return {
      id,
      title: text(
        `${title.en} (${category.en})`,
        `${title.nl} (${category.nl})`,
        `${title.de} (${category.de})`,
      ),
    };
  });
}

/** Returns the same object when the values say nothing new about the favorites. */
export function updateFavorites(
  favorites: Favorites,
  values: Record<string, unknown>,
): Favorites {
  let updated = favorites;
  for (const [featureName, value] of Object.entries(values)) {
    const match = FAVORITE_SETTING.exec(featureName);
    if (!match || typeof value !== "string") continue;
    const [, slot, setting] = match;
    const key = setting === "Name" ? "name" : "functionality";
    if (updated[slot]?.[key] === value) continue;
    updated = { ...updated, [slot]: { ...updated[slot], [key]: value } };
  }
  return updated;
}

/** A favorite that isn't offered is shown as the program behind it (BaseProgram). */
export function programToShow(
  selected: string | null,
  base: string | null,
  offered: string[],
): string | null {
  if (selected == null) return null;
  if (favoriteSlot(selected) != null && !offered.includes(selected) && base) return base;
  return selected;
}
