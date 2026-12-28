import { paths } from '@/shared/routing/paths';
import { BookOpen, ChartColumn, House, Library } from 'lucide-react';

// The one list of sections, used by the router and by the navigation.
export const sections = [
  { path: paths.today, label: 'Сьогодні', icon: House },
  { path: paths.topics, label: 'Теми', icon: BookOpen },
  { path: paths.library, label: 'Бібліотека', icon: Library },
  { path: paths.progress, label: 'Прогрес', icon: ChartColumn },
] as const;

export type SectionPath = (typeof sections)[number]['path'];
