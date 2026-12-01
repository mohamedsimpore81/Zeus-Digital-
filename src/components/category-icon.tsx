import { AppWindow, BookOpen, GraduationCap, LayoutTemplate, Package, Palette, Shapes, Sparkles, WandSparkles, type LucideIcon } from "lucide-react";
const icons: Record<string, LucideIcon> = { AppWindow, BookOpen, GraduationCap, LayoutTemplate, Package, Palette, Shapes, Sparkles, WandSparkles };
export function CategoryIcon({ name, size = 22, className = "" }: { name: string; size?: number; className?: string }) { const Icon = icons[name] || Sparkles; return <Icon size={size} strokeWidth={1.7} className={className}/>; }
