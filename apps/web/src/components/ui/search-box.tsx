'use client';

import React, { useEffect, useState } from 'react';

import { CloseIcon, SearchIcon } from '@ff/ui';

import { cn } from '@/lib/utils';

export const DEFAULT_SEARCH_PLACEHOLDERS = [
  'SEARCH NIKE SNEAKERS',
  'SEARCH AIR FORCE 1 & PEGASUS',
  'SEARCH ROLEX WATCHES',
  'SEARCH CROCS CLOGS',
  'SEARCH STREETWEAR & FOOTWEAR',
  'SEARCH BY BRANDS',
];

export interface SearchBoxProps {
  interactive?: boolean;
  value?: string;
  defaultValue?: string;
  onChange?: (val: string) => void;
  onSubmit?: (val: string) => void;
  onClick?: () => void;
  placeholders?: string[];
  className?: string;
  autoFocus?: boolean;
}

export function SearchBox({
  interactive = false,
  value,
  defaultValue = '',
  onChange,
  onSubmit,
  onClick,
  placeholders = DEFAULT_SEARCH_PLACEHOLDERS,
  className,
  autoFocus = false,
}: SearchBoxProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);

  const query = value !== undefined ? value : internalValue;

  useEffect(() => {
    if (defaultValue !== undefined) {
      setInternalValue(defaultValue);
    }
  }, [defaultValue]);

  // Rotate animated placeholders every 2.5s when input is empty
  useEffect(() => {
    if (query && isFocused) {
      return;
    }
    const timer = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % placeholders.length);
    }, 2500);
    return () => {
      clearInterval(timer);
    };
  }, [placeholders.length, query, isFocused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (value === undefined) {
      setInternalValue(val);
    }
    onChange?.(val);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSubmit?.(query.trim());
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (value === undefined) {
      setInternalValue('');
    }
    onChange?.('');
  };

  const inputRef = React.useRef<HTMLInputElement>(null);

  // 1. Non-interactive Trigger Mode (Used in Hero mobile search bar to trigger modal)
  if (!interactive) {
    return (
      <div
        onClick={onClick}
        className={cn(
          'border-border/40 bg-background hover:border-border/70 rounded-border relative flex w-full -skew-x-[12deg] cursor-pointer items-center overflow-hidden border px-3 py-2.5 transition-all duration-200 active:scale-98 sm:-skew-x-[14deg]',
          className,
        )}
      >
        <div className="flex w-full skew-x-[12deg] items-center gap-3 sm:skew-x-[14deg]">
          <SearchIcon className="h-4.5 w-4.5 shrink-0 text-zinc-500 dark:text-zinc-400" />
          <div className="relative flex h-6 w-full items-center overflow-hidden">
            <span
              key={placeholderIndex}
              aria-hidden="true"
              className="animate-ff-placeholder main-font text-foreground-muted absolute inset-x-0 truncate text-xs leading-6 font-normal uppercase select-none sm:text-sm"
            >
              {placeholders[placeholderIndex]}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Interactive Input Mode (Used in Search Page & Search Controls)
  return (
    <div
      onClick={() => {
        inputRef.current?.focus();
      }}
      className={cn(
        'bg-background rounded-border relative flex w-full -skew-x-[12deg] cursor-text items-center overflow-hidden border border-black/40 px-3 py-2.5 transition-all duration-200 focus-within:border-black focus-within:ring-1 focus-within:ring-black/30 sm:-skew-x-[14deg] dark:border-white/40 dark:focus-within:border-white dark:focus-within:ring-white/30',
        className,
      )}
    >
      <div className="flex w-full skew-x-[12deg] items-center gap-3 sm:skew-x-[14deg]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSubmit?.(query.trim());
          }}
          className="shrink-0 text-zinc-500 transition-colors hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100"
          aria-label="Submit search"
        >
          <SearchIcon className="h-4.5 w-4.5" />
        </button>

        <div className="relative flex h-6 w-full items-center overflow-hidden">
          {/* Animated rotating placeholder when input is empty and unfocused */}
          {!query && !isFocused && (
            <div className="pointer-events-none absolute inset-0 flex items-center">
              <span
                key={placeholderIndex}
                aria-hidden="true"
                className="animate-ff-placeholder main-font text-foreground-muted absolute inset-x-0 truncate text-xs leading-6 font-normal uppercase select-none sm:text-sm"
              >
                {placeholders[placeholderIndex]}
              </span>
            </div>
          )}

          <input
            ref={inputRef}
            id="ff-search-input"
            name="search"
            type="text"
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              setIsFocused(true);
            }}
            onBlur={() => {
              setIsFocused(false);
            }}
            autoFocus={autoFocus}
            aria-label="Search products"
            placeholder={isFocused && !query ? placeholders[placeholderIndex] : ''}
            className="main-font w-full bg-transparent text-xs font-normal text-zinc-800 outline-none placeholder:text-zinc-400 placeholder:uppercase sm:text-sm dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>

        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="shrink-0 text-zinc-400 transition-colors hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200"
            aria-label="Clear search input"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
