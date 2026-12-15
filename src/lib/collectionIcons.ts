import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Briefcase,
  Code2,
  Coffee,
  Dumbbell,
  Film,
  Flame,
  Folder,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Lightbulb,
  Music,
  PaintBucket,
  Palette,
  Plane,
  Rocket,
  ShoppingCart,
  Star,
  Target,
  User,
  Utensils,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { CollectionIcon } from '../types/todo';

export const COLLECTION_ICONS: Record<CollectionIcon, LucideIcon> = {
  folder: Folder,
  briefcase: Briefcase,
  user: User,
  palette: Palette,
  flame: Flame,
  code: Code2,
  book: BookOpen,
  star: Star,
  bucket: PaintBucket,
  lightbulb: Lightbulb,
  cart: ShoppingCart,
  heart: Heart,
  dumbbell: Dumbbell,
  plane: Plane,
  wallet: Wallet,
  home: Home,
  utensils: Utensils,
  music: Music,
  film: Film,
  gamepad: Gamepad2,
  graduation: GraduationCap,
  rocket: Rocket,
  target: Target,
  gift: Gift,
  wrench: Wrench,
  coffee: Coffee,
};

export const COLLECTION_ICON_ORDER = Object.keys(COLLECTION_ICONS) as CollectionIcon[];

const ICON_RULES: readonly [RegExp, CollectionIcon][] = [
  [/\b(bucket(\s+list)?|pail)\b/, 'bucket'],
  [/\b(ideas?|brainstorm(ing)?|thoughts?|concepts?|inspirations?)\b/, 'lightbulb'],
  [/\b(homeworks?|assignments?|exams?|tests?|study(ing)?|school|college|university|class(es)?|courses?|degrees?)\b/, 'graduation'],
  [/\b(side\s+projects?|launch(es)?|startups?|sprints?|rockets?|ships?)\b/, 'rocket'],
  [/\b(watch\s*list|movies?|films?|cinema|tv|shows?|series|videos?)\b/, 'film'],
  [/\b(wish\s*list|gifts?|presents?|birthdays?|part(y|ies))\b/, 'gift'],
  [/\b(grocer(y|ies)|shop(ping)?|buy|stores?|markets?|errands?)\b/, 'cart'],
  [/\b(goals?|targets?|habits?|okrs?|resolutions?|milestones?)\b/, 'target'],
  [/\b(travel(ing|ling)?|trips?|vacations?|holidays?|flights?|airports?|tours?)\b/, 'plane'],
  [/\b(gym|workouts?|fitness|exercises?|sports?|runs?|running|training|cardio)\b/, 'dumbbell'],
  [/\b(health|wellness|self-?care|love|dating|wedding|care|medical|doctor)\b/, 'heart'],
  [/\b(finances?|money|budgets?|bills?|banks?|tax(es)?|expenses?|invest(ing|ments?)?|savings?)\b/, 'wallet'],
  [/\b(homes?|house|chores?|cleaning|apartments?|rooms?|garden(ing)?)\b/, 'home'],
  [/\b(food|cook(ing)?|recipes?|meals?|dinners?|lunch(es)?|breakfasts?|restaurants?|kitchen)\b/, 'utensils'],
  [/\b(music|songs?|playlists?|audio|bands?|guitars?|pianos?|concerts?)\b/, 'music'],
  [/\b(games?|gaming|play(ing)?|esports?)\b/, 'gamepad'],
  [/\b(fix(es|ing)?|repairs?|maintenance|tools?|diy|builds?|hardware)\b/, 'wrench'],
  [/\b(coffee|cafes?|tea|chill|relax|mornings?|breaks?)\b/, 'coffee'],
  [/\b(cod(e|ing)|dev(elopment)?|programm(ing|er)|tech|software|bugs?|apps?|web|apis?|engineering)\b/, 'code'],
  [/\b(design|art|ui|ux|creative|draw(ing)?|sketch(es|ing)?|styles?|figma)\b/, 'palette'],
  [/\b(books?|read(ing)?|novels?|articles?|journals?|notes?|learn(ing)?)\b/, 'book'],
  [/\b(work|jobs?|careers?|office|clients?|business|meetings?|projects?)\b/, 'briefcase'],
  [/\b(personal|family|friends?|life|me|self)\b/, 'user'],
  [/\b(urgent|asap|hot|critical|priorit(y|ies)|emergenc(y|ies))\b/, 'flame'],
  [/\b(stars?|favou?rites?|highlights?|roadmap|important)\b/, 'star'],
];

/** Suggests a matching collection icon from the collection name, defaulting to `folder`. */
export function suggestCollectionIcon(name: string): CollectionIcon {
  const normalized = name.toLowerCase().trim();
  if (!normalized) return 'folder';
  for (const [pattern, icon] of ICON_RULES) {
    if (pattern.test(normalized)) return icon;
  }
  return 'folder';
}
