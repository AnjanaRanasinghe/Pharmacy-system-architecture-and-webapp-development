"use client";

import { useRef } from "react";

type Focusable = { focus: () => void } | null;

interface ChainOptions {
  // Date inputs use ↑/↓ natively to step the focused day/month/year segment —
  // set this to false there so only Enter advances the chain.
  allowArrows?: boolean;
}

// A row-major map of the dialog's visual layout: one entry per row, left to
// right, matching the field index each row's inputs were registered with.
// `null` marks a cell with no real field (e.g. a read-only display box).
// Rows may differ in width (a full-width field sits alone above a 2- or
// 3-column row) — a column past a shorter row's last cell clamps to that
// row's last cell rather than requiring every row to be padded to a common
// width.
export type FieldGrid = (number | null)[][];

function findPosition(grid: FieldGrid, index: number): [number, number] | null {
  for (let r = 0; r < grid.length; r++) {
    const c = grid[r].indexOf(index);
    if (c !== -1) return [r, c];
  }
  return null;
}

function clampCol(row: (number | null)[], col: number) {
  return Math.min(col, row.length - 1);
}

// Shared "Enter/↓ moves to the next field, ↑ moves back" chain for dialog forms,
// terminating on the submit button. A combobox field joins the chain through its
// own `onChainKeyDown`-style prop rather than `handleKeyDown` directly, since it
// still needs ↑/↓/Enter for its own open listbox — see e.g. CategoryCombobox.
// A Textarea joins via `handleTextareaKeyDown` below instead of `handleKeyDown`,
// since ↑/↓ there should only leave the field once the caret's already at the
// first/last character — otherwise they're moving the caret between lines, same
// as any other textarea.
//
// Pass `grid` for a dialog whose fields sit in a multi-column layout: without it,
// ↑/↓ just walk the flat Enter-chain, which is wrong the moment two fields share
// a row (↓ would land on the field beside you, not below it). With a grid, ↑/↓
// move to the same column in the row above/below and ←/→ move along the row;
// fields the grid doesn't cover (or no grid at all) fall back to the flat chain
// for ↑/↓, and leave ←/→ alone (their native meaning — moving a text caret).
export function useFieldChainNav(length: number, grid?: FieldGrid) {
  const refs = useRef<Focusable[]>([]);

  function registerRef(index: number) {
    return (el: Focusable) => { refs.current[index] = el; };
  }

  function focusField(index: number) {
    refs.current[index]?.focus();
  }

  function handleKeyDown(index: number, options?: ChainOptions) {
    const allowArrows = options?.allowArrows ?? true;
    return (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        if (index < length - 1) { e.preventDefault(); focusField(index + 1); }
        return;
      }
      if (!allowArrows) return;

      const pos = grid ? findPosition(grid, index) : null;

      if (e.key === "ArrowDown") {
        if (pos) {
          const [r, c] = pos;
          for (let nr = r + 1; nr < grid!.length; nr++) {
            const next = grid![nr][clampCol(grid![nr], c)];
            if (next !== null && next !== undefined && next !== index) { e.preventDefault(); focusField(next); return; }
          }
          if (index !== length - 1) { e.preventDefault(); focusField(length - 1); }
          return;
        }
        if (index < length - 1) { e.preventDefault(); focusField(index + 1); }
        return;
      }

      if (e.key === "ArrowUp") {
        if (pos) {
          const [r, c] = pos;
          for (let nr = r - 1; nr >= 0; nr--) {
            const prev = grid![nr][clampCol(grid![nr], c)];
            if (prev !== null && prev !== undefined && prev !== index) { e.preventDefault(); focusField(prev); return; }
          }
          return;
        }
        if (index > 0) { e.preventDefault(); focusField(index - 1); }
        return;
      }

      if (!grid || !pos) return;
      const [r, c] = pos;
      const row = grid[r];

      if (e.key === "ArrowRight") {
        for (let nc = c + 1; nc < row.length; nc++) {
          const next = row[nc];
          if (next !== null && next !== undefined) { e.preventDefault(); focusField(next); return; }
        }
        return;
      }
      if (e.key === "ArrowLeft") {
        for (let nc = c - 1; nc >= 0; nc--) {
          const prev = row[nc];
          if (prev !== null && prev !== undefined) { e.preventDefault(); focusField(prev); return; }
        }
      }
    };
  }

  function handleTextareaKeyDown(index: number) {
    return (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        if (index < length - 1) { e.preventDefault(); focusField(index + 1); }
        return;
      }
      const el = e.currentTarget;
      const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
      const atEnd = el.selectionStart === el.value.length && el.selectionEnd === el.value.length;
      if (e.key === "ArrowDown" && atEnd) {
        if (index < length - 1) { e.preventDefault(); focusField(index + 1); }
        return;
      }
      if (e.key === "ArrowUp" && atStart) {
        if (index > 0) { e.preventDefault(); focusField(index - 1); }
      }
    };
  }

  return { registerRef, handleKeyDown, handleTextareaKeyDown, focusField };
}
