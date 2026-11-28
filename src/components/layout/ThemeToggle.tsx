"use client";

import { useRef, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { animateThemeChange } from "@/lib/themeTransition";

const noSubscription = () => () => {};

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // False on the server and during hydration, true after: the theme is only known client-side.
  const mounted = useSyncExternalStore(noSubscription, () => true, () => false);
  const btnRef = useRef<HTMLButtonElement>(null);

  const isDark = resolvedTheme === "dark";
  const next = isDark ? "light" : "dark";

  const onToggle = () => {
    const rect = btnRef.current?.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : undefined;
    animateThemeChange(next, setTheme, origin);
  };

  return (
    <button
      ref={btnRef}
      onClick={onToggle}
      aria-label={mounted ? `Switch to ${next} theme` : "Switch theme"}
      className="flex size-9 items-center justify-center rounded-full border border-border text-fg transition-colors hover:border-fg"
    >
      {mounted ? (
        isDark ? (
          <Sun size={15} strokeWidth={1.5} />
        ) : (
          <Moon size={15} strokeWidth={1.5} />
        )
      ) : (
        <span className="size-[15px] rounded-full border border-current opacity-40" />
      )}
    </button>
  );
}
