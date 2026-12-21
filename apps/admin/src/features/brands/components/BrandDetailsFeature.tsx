'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { type Brand } from '@ff/schemas';
import { ArrowLeftIcon, EditIcon, PlusIcon, SearchIcon, TrashIcon } from '@ff/ui';
import { motion } from 'motion/react';

import { api } from '../../../lib/api-client';
import { fetchProductsPaginated } from '../../products/services/api';
import { type Product } from '../../products/types';
import { AddBrandModal } from './AddBrandModal';

function isBlackColor(color?: string): boolean {
  if (!color) {
    return true;
  }
  const c = color.trim().toLowerCase();
  return c === '#000000' || c === '#000' || c === 'black';
}

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const STATUS_BADGE_MAP: Record<string, string> = {
  PUBLISHED: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
  DRAFT: 'bg-zinc-500/10 text-zinc-600 dark:bg-zinc-500/15 dark:text-zinc-400',
  PENDING: 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  REJECTED: 'bg-red-500/10 text-red-600 dark:bg-red-500/15 dark:text-red-400',
  ARCHIVED: 'bg-zinc-500/10 text-zinc-500 dark:bg-zinc-500/15 dark:text-zinc-400',
};

interface BrandDetailsFeatureProps {
  slug: string;
}

export default function BrandDetailsFeature({ slug }: BrandDetailsFeatureProps) {
  const router = useRouter();
  const decodedSlug = useMemo(() => {
    try {
      return decodeURIComponent(slug);
    } catch {
      return slug;
    }
  }, [slug]);

  const [brand, setBrand] = useState<Brand | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingBrand, setIsLoadingBrand] = useState(true);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [hasLogoError, setHasLogoError] = useState(false);
  const [hasBgError, setHasBgError] = useState(false);

  const loadBrandAndProducts = useCallback(async () => {
    try {
      setIsLoadingBrand(true);
      const allBrands = await api.get<Brand[]>('/admin/brands');
      const targetKey = normalizeKey(decodedSlug);
      const matched = Array.isArray(allBrands)
        ? allBrands.find(
            (b) =>
              b.slug.toLowerCase() === decodedSlug.toLowerCase() ||
              normalizeKey(b.slug) === targetKey ||
              normalizeKey(b.name) === targetKey,
          )
        : undefined;

      if (!matched) {
        setBrand(null);
        setProducts([]);
        return;
      }

      setBrand(matched);
      setHasLogoError(false);
      setHasBgError(false);

      setIsLoadingProducts(true);
      const { data } = await fetchProductsPaginated({
        brands: [matched.name],
        limit: 200,
      });

      let brandProducts = data;
      // Fallback in case backend brand filter didn't match spacing/casing differences
      if (brandProducts.length === 0 && (matched.productCount ?? 0) > 0) {
        const allRes = await fetchProductsPaginated({ limit: 500 });
        const nameKey = normalizeKey(matched.name);
        const slugKey = normalizeKey(matched.slug);
        brandProducts = allRes.data.filter((p) => {
          const rawBrands = Array.isArray(p.brand) ? p.brand : p.brand ? [p.brand] : [];
          return rawBrands.some((b) => {
            const key = normalizeKey(String(b));
            return key === nameKey || key === slugKey;
          });
        });
      }

      setProducts(brandProducts);
    } catch (err) {
      console.error('Failed to load brand details:', err);
      setBrand(null);
      setProducts([]);
    } finally {
      setIsLoadingBrand(false);
      setIsLoadingProducts(false);
    }
  }, [decodedSlug]);

  useEffect(() => {
    void loadBrandAndProducts();
  }, [loadBrandAndProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return products;
    }
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.seoSlug && p.seoSlug.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)),
    );
  }, [products, searchQuery]);

  const handleSaveBrand = async (savedBrand: Brand) => {
    if (!brand?.id) {
      return;
    }
    try {
      const updated = await api.patch<Brand>(`/admin/brands/${brand.id}`, savedBrand);
      setBrand((prev) => (prev ? { ...prev, ...updated } : updated));
      setIsEditModalOpen(false);
      if (updated.slug && updated.slug !== brand.slug) {
        router.replace(`/brands/${encodeURIComponent(updated.slug)}`);
      }
    } catch (err) {
      console.error('Failed to update brand:', err);
    }
  };

  const handleToggleStatus = async () => {
    if (!brand?.id) {
      return;
    }
    const prevActive = brand.isActive !== false;
    setBrand({ ...brand, isActive: !prevActive });
    try {
      const updated = await api.patch<Brand>(`/admin/brands/${brand.id}/toggle`);
      setBrand((prev) => (prev ? { ...prev, ...updated } : updated));
    } catch (err) {
      console.error('Failed to toggle brand status:', err);
      setBrand({ ...brand, isActive: prevActive });
    }
  };

  const handleDeleteBrand = async () => {
    if (!brand?.id) {
      return;
    }
    if (!window.confirm(`Are you sure you want to delete ${brand.name}?`)) {
      return;
    }
    try {
      await api.delete(`/admin/brands/${brand.id}`);
      router.push('/brands');
    } catch (err) {
      console.error('Failed to delete brand:', err);
    }
  };

  if (isLoadingBrand) {
    return (
      <div className="flex flex-1 flex-col gap-6">
        <div className="h-10 w-40 animate-pulse rounded-xl bg-black/5 dark:bg-white/5" />
        <div className="h-44 w-full animate-pulse rounded-2xl bg-black/5 dark:bg-white/5" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] animate-pulse rounded-2xl bg-black/5 dark:bg-white/5"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!brand) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
        <p className="text-lg font-bold text-black dark:text-white">Brand not found</p>
        <p className="text-sm text-black/50 dark:text-white/50">
          This brand may have been deleted or its slug has changed.
        </p>
        <Link
          href="/brands"
          className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Brands
        </Link>
      </div>
    );
  }

  const isActive = brand.isActive !== false;
  const isBlack = isBlackColor(brand.color);
  const hasBgImage = Boolean(brand.bgImage && !hasBgError);
  const itemCount = brand.productCount ?? products.length;

  return (
    <div className="scrollbar-hide flex h-full flex-col gap-6 overflow-auto pb-8">
      {/* Top Navigation & Brand Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/brands"
          className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:bg-black/5 dark:border-white/10 dark:bg-[#111111] dark:text-white dark:hover:bg-white/5"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Brands
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleStatus}
            className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
              isActive
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400'
            }`}
          >
            {isActive ? 'Set Inactive' : 'Set Active'}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsEditModalOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-black/90 active:scale-95 dark:bg-white dark:text-black dark:hover:bg-white/90"
          >
            <EditIcon className="h-3.5 w-3.5" />
            Edit Brand
          </button>

          <button
            type="button"
            onClick={handleDeleteBrand}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Brand Summary Hero Card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-5 rounded-2xl border border-black/5 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6 dark:border-white/5 dark:bg-[#111111]"
      >
        <div
          className={`relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl p-4 sm:h-32 sm:w-32 ${
            isBlack ? 'bg-black dark:bg-white' : ''
          }`}
          style={isBlack ? undefined : { backgroundColor: brand.color }}
        >
          {hasBgImage && brand.bgImage && (
            <>
              <Image
                src={brand.bgImage}
                alt={`${brand.name} background`}
                fill
                sizes="128px"
                onError={() => {
                  setHasBgError(true);
                }}
                className="object-cover"
              />
              <div className="absolute inset-0 bg-black/35" />
            </>
          )}
          {brand.logo && !hasLogoError ? (
            <div className="relative z-10 h-full w-full">
              <Image
                src={brand.logo}
                alt={brand.name}
                fill
                sizes="128px"
                onError={() => {
                  setHasLogoError(true);
                }}
                className={`object-contain drop-shadow-sm ${
                  hasBgImage
                    ? 'brightness-0 invert'
                    : isBlack
                      ? 'brightness-0 invert dark:invert-0'
                      : 'brightness-0 invert'
                }`}
              />
            </div>
          ) : (
            <span
              className={`relative z-10 text-center text-sm font-black tracking-wider uppercase ${
                hasBgImage ? 'text-white' : isBlack ? 'text-white dark:text-black' : 'text-white'
              }`}
            >
              {brand.name}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="truncate text-2xl font-black tracking-tight text-black sm:text-3xl dark:text-white">
              {brand.name}
            </h1>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'bg-zinc-500/10 text-zinc-500 dark:bg-zinc-500/15 dark:text-zinc-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isActive ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-500'
                }`}
              />
              {isActive ? 'Active' : 'Inactive'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-black/60 dark:text-white/60">
            <span className="font-semibold">
              <strong className="text-black dark:text-white">{products.length || itemCount}</strong>{' '}
              {(products.length || itemCount) === 1 ? 'Product' : 'Products'}
            </span>
            <span className="font-mono">/{brand.slug}</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/15"
                style={{ backgroundColor: brand.color }}
              />
              <span className="uppercase">{brand.color}</span>
            </span>
          </div>

          {brand.categories?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {brand.categories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex rounded-lg bg-black/5 px-2.5 py-1 text-[11px] font-semibold text-black/70 capitalize dark:bg-white/5 dark:text-white/70"
                >
                  {cat}
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Products Section */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-black dark:text-white">
              Products under {brand.name} ({filteredProducts.length})
            </h2>
            <p className="text-xs text-black/50 dark:text-white/50">
              Click a product to view details or use Edit to update it.
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <SearchIcon className="h-4 w-4 text-black/30 dark:text-white/30" />
              </div>
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                }}
                className="block w-full rounded-xl border border-black/5 bg-white py-2 pr-3 pl-9 text-xs text-black placeholder-black/30 transition-all outline-none focus:border-black/20 focus:ring-4 focus:ring-black/5 dark:border-white/5 dark:bg-[#111111] dark:text-white dark:placeholder-white/30 dark:focus:border-white/20 dark:focus:ring-white/5"
              />
            </div>

            <Link
              href="/products/add"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-black px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-black/90 active:scale-95 dark:bg-white dark:text-black dark:hover:bg-white/90"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              Add Product
            </Link>
          </div>
        </div>

        {isLoadingProducts ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] animate-pulse rounded-2xl border border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 bg-white/50 px-6 py-16 text-center dark:border-white/10 dark:bg-[#111111]/50">
            <p className="text-sm font-semibold text-black dark:text-white">
              {searchQuery
                ? 'No products match your search.'
                : `No products found under ${brand.name}.`}
            </p>
            <p className="mt-1 text-xs text-black/50 dark:text-white/50">
              {searchQuery
                ? 'Try a different keyword or clear the search.'
                : 'Add a product and assign this brand to see it here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredProducts.map((product) => {
              const status = String(product.status || 'DRAFT').toUpperCase();
              const badgeClass =
                STATUS_BADGE_MAP[status] ??
                (status === 'ACTIVE' ? STATUS_BADGE_MAP.PUBLISHED : STATUS_BADGE_MAP.DRAFT);
              const sellingPrice = product.sellingPrice ?? 0;
              const ogPrice = product.originalPrice ?? 0;
              const stock = product.stock ?? 0;
              const productRouteKey = encodeURIComponent(product.seoSlug || product.id);
              const imageSrc = product.imageUrl || product.images?.[0] || '/images/placeholder.png';

              return (
                <div
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition-all hover:shadow-md dark:border-white/5 dark:bg-[#111111]"
                >
                  <Link
                    href={`/products/${productRouteKey}`}
                    className="relative aspect-square w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900"
                  >
                    <Image
                      src={imageSrc}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span
                      className={`absolute top-2.5 left-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase backdrop-blur-sm ${badgeClass}`}
                    >
                      {status}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                    <div>
                      <Link href={`/products/${productRouteKey}`}>
                        <h3 className="line-clamp-1 text-xs font-bold text-black transition-colors hover:underline sm:text-sm dark:text-white">
                          {product.name}
                        </h3>
                      </Link>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-xs font-black text-black sm:text-sm dark:text-white">
                          ₹{sellingPrice.toLocaleString('en-IN')}
                        </span>
                        {ogPrice > sellingPrice && (
                          <span className="text-[10px] text-black/40 line-through dark:text-white/40">
                            ₹{ogPrice.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-black/50 dark:text-white/50">
                        Stock:{' '}
                        <span
                          className={
                            stock > 0
                              ? 'font-bold text-emerald-600 dark:text-emerald-400'
                              : 'font-bold text-red-500'
                          }
                        >
                          {stock}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/products/${productRouteKey}`}
                        className="flex-1 rounded-xl border border-black/10 px-2.5 py-1.5 text-center text-[11px] font-semibold text-black transition-colors hover:bg-black/5 dark:border-white/10 dark:text-white dark:hover:bg-white/5"
                      >
                        View
                      </Link>
                      <Link
                        href={`/products/${productRouteKey}/edit`}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-black px-2.5 py-1.5 text-[11px] font-semibold text-white transition-all hover:bg-black/90 active:scale-95 dark:bg-white dark:text-black dark:hover:bg-white/90"
                      >
                        <EditIcon className="h-3 w-3" />
                        Edit
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AddBrandModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
        }}
        onSave={handleSaveBrand}
        initialData={brand}
      />
    </div>
  );
}
