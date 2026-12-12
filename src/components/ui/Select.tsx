import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';

export const Select = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export function SelectTrigger({
  className = '',
  children,
  ...props
}: ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger
      className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg bg-slate-950/95 px-3 py-1.5 text-xs text-slate-100 border border-slate-700/80 hover:border-cyan-500/50 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-400 transition cursor-pointer data-[placeholder]:text-slate-400 ${className}`}
      {...props}
    >
      <span className="truncate text-left flex-1">{children}</span>
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="w-3.5 h-3.5 text-cyan-400/80 shrink-0" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({
  className = '',
  children,
  position = 'popper',
  sideOffset = 6,
  ...props
}: ComponentPropsWithoutRef<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position={position}
        sideOffset={sideOffset}
        className={`z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl bg-[#0d1424]/98 text-slate-100 border border-cyan-500/30 shadow-2xl shadow-black/70 backdrop-blur-xl ${className}`}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="flex items-center justify-center py-1 text-slate-400">
          <ChevronUp className="w-3.5 h-3.5" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="p-1.5 space-y-0.5">
          {children}
        </SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex items-center justify-center py-1 text-slate-400">
          <ChevronDown className="w-3.5 h-3.5" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({
  className = '',
  children,
  ...props
}: ComponentPropsWithoutRef<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={`relative flex w-full cursor-pointer select-none items-center rounded-lg py-2 pl-8 pr-3 text-xs text-slate-200 outline-none transition hover:bg-cyan-500/15 focus:bg-cyan-500/20 focus:text-cyan-100 data-[state=checked]:bg-cyan-500/15 data-[state=checked]:text-cyan-200 ${className}`}
      {...props}
    >
      <span className="absolute left-2.5 flex h-3.5 w-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="w-3.5 h-3.5 text-cyan-400" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}
