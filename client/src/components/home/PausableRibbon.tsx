"use client";

import { useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Review ribbon with a pause control. Hover and keyboard focus already pause
 * the rows, but touch has neither, and moving content needs a way to stop it.
 */
export function PausableRibbon({ children }: { readonly children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const Icon = paused ? Play : Pause;
  return (
    <div data-ribbon-paused={paused || undefined}>
      <div className="space-y-4">{children}</div>
      <div className="mt-4 flex justify-center motion-reduce:hidden print:hidden">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setPaused((value) => !value)}
          className="min-h-11 gap-2 rounded-full px-4 text-sm font-semibold text-ink-soft"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {paused ? "Play reviews" : "Pause reviews"}
        </Button>
      </div>
    </div>
  );
}
