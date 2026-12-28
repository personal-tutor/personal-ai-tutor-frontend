import { BookOpen, ChartColumn, House, Library } from 'lucide-react';

// The one list of sections, used by the router and by the navigation.
export const sections = [
  { path: '/', label: 'Сьогодні', icon: House },
  { path: '/topics', label: 'Теми', icon: BookOpen },
  { path: '/library', label: 'Бібліотека', icon: Library },
  { path: '/progress', label: 'Прогрес', icon: ChartColumn },
] as const;

export type SectionPath = (typeof sections)[number]['path'];
