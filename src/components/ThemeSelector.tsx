import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme, themes, ThemeId } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

const ThemeSelector = () => {
  const { currentTheme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-9 gap-2">
          <span className="text-sm text-muted-foreground">Temi</span>
          <Palette className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 bg-popover border-border">
        {themes.map((theme) => (
          <DropdownMenuItem
            key={theme.id}
            onClick={() => setTheme(theme.id as ThemeId)}
            className={cn(
              "flex items-center gap-3 cursor-pointer",
              currentTheme === theme.id && "bg-primary/10"
            )}
          >
            <div
              className="h-5 w-5 rounded-full"
              style={{
                background: `linear-gradient(135deg, hsl(${theme.colors.gradientStart}), hsl(${theme.colors.gradientEnd}))`,
              }}
            />
            <span className="flex-1">{theme.name}</span>
            <span>{theme.emoji}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ThemeSelector;
