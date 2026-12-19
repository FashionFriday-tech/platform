import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { type Product } from '@ff/schemas';

import api from '@/lib/api-client';
import { getSecureRandomId, getSecureRandomInt } from '@/lib/security/random';

import { useBrands } from '../../brands/hooks/useBrands';
import { useCategories } from '../../categories/hooks/useCategories';
import { useColors } from '../../colors/hooks/useColors';
import { type CreateColorInput } from '../../colors/types';
import { useQualities } from '../../qualities/hooks/useQualities';
import {
  getCategorySizes,
  isFootwearCategory,
  isWatchCategory,
  sortSizes,
} from '../utils/constants';
import { autoCropImageTo3x4 } from '../utils/imageCrop';

export interface SelectedColor {
  name: string;
  hex: string;
}

export interface UseAddProductFormOptions {
  onToast?: (toast: { message: string; type: 'success' | 'error' | 'warning' }) => void;
}

export function generateModelGroupName(productName: string): string {
  if (!productName?.trim()) {
    return '';
  }

  // 1. Strip everything after common delimiters: " - ", " / ", " (", " | "
  let cleaned = productName.split(/\s*[-–—/|(]\s*/)[0].trim();

  // 2. Common color/variant words at the end
  const colorWords = [
    'black',
    'white',
    'grey',
    'gray',
    'red',
    'blue',
    'green',
    'yellow',
    'orange',
    'purple',
    'pink',
    'brown',
    'beige',
    'cream',
    'navy',
    'olive',
    'tan',
    'maroon',
    'teal',
    'gold',
    'silver',
    'bronze',
    'sand',
    'bone',
    'pine green',
    'venom',
    'light bone',
    'dark mocha',
    'university blue',
    'chicago',
    'bred',
    'panda',
    'zebra',
    'triple black',
    'triple white',
    'volt',
    'cement',
  ];

  const lower = cleaned.toLowerCase();
  for (const cw of colorWords) {
    if (lower.endsWith(` ${cw}`)) {
      cleaned = cleaned.slice(0, -(cw.length + 1)).trim();
      break;
    }
  }

  return cleaned
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function useAddProductForm(initialData?: Product, options?: UseAddProductFormOptions) {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const searchParams = useSearchParams();
  const paramCategoryId = searchParams?.get('categoryId') ?? null;
  const paramCategoryName = searchParams?.get('categoryName') ?? null;
  const paramGender = searchParams?.get('gender') ?? null;

  const { categories: apiCategories } = useCategories();
  const { brands: apiBrands } = useBrands();
  const { colors: apiColors, handleSaveColor: saveColorToApi } = useColors();
  const { qualities: apiQualities } = useQualities();

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    initialData?.categoryId ?? (initialData as any)?.category?.id ?? paramCategoryId,
  );
  const [gender, setGender] = useState<string>(() => {
    if (initialData?.gender === 'MEN') {
      return 'Men';
    }
    if (initialData?.gender === 'WOMEN') {
      return 'Woman';
    }
    if (paramGender === 'Men' || paramGender === 'Women') {
      return paramGender === 'Women' ? 'Woman' : 'Men';
    }
    return 'Unisex';
  });
  const [sizes, setSizes] = useState<string[]>(() =>
    getCategorySizes(
      paramCategoryName ?? (initialData as any)?.category?.name,
      initialData?.gender ?? paramGender ?? 'Unisex',
    ),
  );
  const [category, setCategory] = useState<string>(
    paramCategoryName ?? (initialData as any)?.category?.name ?? '',
  );
  const [quality, setQuality] = useState<string>(() => {
    const initialQuality = initialData?.attributes?.quality;
    if (initialQuality) {
      const qStr = String(initialQuality).toUpperCase();
      if (qStr === 'SEMI_UA' || qStr === 'SEMI-UA') {
        return 'Semi UA';
      }
      if (qStr === 'UA') {
        return 'UA';
      }
      if (qStr === 'STANDARD') {
        return 'Standard';
      }
      if (qStr === '7AA') {
        return '7AA';
      }
      return initialQuality;
    }
    const catName = paramCategoryName ?? (initialData as any)?.category?.name;
    if (isWatchCategory(catName)) {
      return '7AA';
    }
    if (isFootwearCategory(catName)) {
      return 'UA';
    }
    return 'Original';
  });
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  const [modelGroup, setModelGroup] = useState<string>(() => {
    return initialData?.modelGroup ?? (initialData as any)?.modelGroup ?? '';
  });
  const [isModelGroupLocked, setIsModelGroupLocked] = useState<boolean>(() => {
    return Boolean(initialData?.modelGroup || (initialData as any)?.modelGroup);
  });
  const [availableModelGroups, setAvailableModelGroups] = useState<string[]>([]);
  const [modelGroupImages, setModelGroupImages] = useState<Record<string, string>>({});
  const [groupSiblingProducts, setGroupSiblingProducts] = useState<any[]>([]);
  const [isLoadingSiblings, setIsLoadingSiblings] = useState(false);

  const [brandInput, setBrandInput] = useState('');
  const [selectedBrandLogo, setSelectedBrandLogo] = useState<string | null>(null);
  const [isBrandOpen, setIsBrandOpen] = useState(false);

  const [colorInput, setColorInput] = useState('');
  const [selectedColorHex, setSelectedColorHex] = useState<string | null>(null);
  const [selectedColors, setSelectedColors] = useState<SelectedColor[]>([]);
  const [isColorOpen, setIsColorOpen] = useState(false);

  const toggleColor = (color: { name: string; hex: string }) => {
    setSelectedColors((prev) => {
      const exists = prev.some(
        (c) =>
          c.hex.toLowerCase() === color.hex.toLowerCase() ||
          c.name.toLowerCase() === color.name.toLowerCase(),
      );
      if (exists) {
        return prev.filter(
          (c) =>
            c.hex.toLowerCase() !== color.hex.toLowerCase() &&
            c.name.toLowerCase() !== color.name.toLowerCase(),
        );
      }
      return [...prev, { name: color.name.trim(), hex: color.hex.trim().toUpperCase() }];
    });
  };

  const removeColor = (colorNameOrHex: string) => {
    setSelectedColors((prev) =>
      prev.filter(
        (c) =>
          c.hex.toLowerCase() !== colorNameOrHex.toLowerCase() &&
          c.name.toLowerCase() !== colorNameOrHex.toLowerCase(),
      ),
    );
  };

  const [isAddColorModalOpen, setIsAddColorModalOpen] = useState(false);
  const [newColorDefaultName, setNewColorDefaultName] = useState('');
  const [newColorDefaultHex, setNewColorDefaultHex] = useState('#000000');
  const [isSavingNewColor, setIsSavingNewColor] = useState(false);

  const openAddColorModal = (initialQuery?: string) => {
    const q = initialQuery?.trim() || '';
    if (q.startsWith('#')) {
      setNewColorDefaultHex(q.toUpperCase());
      setNewColorDefaultName('');
    } else {
      setNewColorDefaultName(q);
      setNewColorDefaultHex('#000000');
    }
    setIsAddColorModalOpen(true);
    setIsColorOpen(false);
  };

  const closeAddColorModal = () => {
    setIsAddColorModalOpen(false);
    setNewColorDefaultName('');
    setNewColorDefaultHex('#000000');
  };

  const handleCreateAndSelectColor = async (input: CreateColorInput) => {
    setIsSavingNewColor(true);
    try {
      const created = await saveColorToApi(input);
      if (created) {
        toggleColor({ name: created.name, hex: created.hex });
        setColorInput('');
      }
      closeAddColorModal();
    } finally {
      setIsSavingNewColor(false);
    }
  };

  const [videoLink, setVideoLink] = useState('');
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);

  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isQualityOpen, setIsQualityOpen] = useState(false);

  // Form Fields
  const [productName, setProductName] = useState('');
  const [productDesc, setProductDesc] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [ogPrice, setOgPrice] = useState('');
  const [stock, setStock] = useState('');
  const [gettingPrice, setGettingPrice] = useState('');
  const [isCodAvailable, setIsCodAvailable] = useState<boolean>(() =>
    Boolean(initialData?.isCodAvailable ?? (initialData as any)?.isCodAvailable ?? false),
  );

  // Social Proof & Metric Counts (never negative)
  // Randomized on creation: liveWatching (1000 - 10000), liveSold (0 - 100), averageRating defaults to 4.5
  const [liveWatching, setLiveWatching] = useState(() =>
    initialData?.liveMatrix?.liveWatching !== undefined
      ? initialData.liveMatrix.liveWatching.toString()
      : getSecureRandomInt(1000, 10000).toString(),
  );
  const [liveSold, setLiveSold] = useState(() =>
    initialData?.liveMatrix?.liveSold !== undefined
      ? initialData.liveMatrix.liveSold.toString()
      : getSecureRandomInt(0, 100).toString(),
  );
  const [averageRating, setAverageRating] = useState(() =>
    initialData?.rating?.averageRating !== undefined
      ? initialData.rating.averageRating.toString()
      : '4.5',
  );
  const [totalReviews, setTotalReviews] = useState(() =>
    initialData?.rating?.totalReviews !== undefined
      ? initialData.rating.totalReviews.toString()
      : '0',
  );

  // SEO
  const [seoTitle, setSeoTitle] = useState('');
  const [seoSlug, setSeoSlug] = useState('');
  const [seoDesc, setSeoDesc] = useState('');
  const [seoError, setSeoError] = useState('');

  // Media
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<{ id: string; url: string; file?: File; isNew?: boolean }[]>(
    [],
  );
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  const [imagesToDelete, setImagesToDelete] = useState<{ id: string; url: string }[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const categoryRef = useRef<HTMLDivElement>(null);
  const qualityRef = useRef<HTMLDivElement>(null);
  const colorRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);

  // Prepopulate data if editing
  useEffect(() => {
    if (initialData) {
      // Map Gender
      let mappedGender = 'Unisex';
      if (initialData.gender === 'MEN') {
        mappedGender = 'Men';
      }
      if (initialData.gender === 'WOMEN') {
        mappedGender = 'Woman';
      }
      if (initialData.gender === 'UNISEX') {
        mappedGender = 'Unisex';
      }

      // Map Quality
      let mappedUIQuality: string = initialData.attributes?.quality ?? 'Original';
      const qUpper = String(mappedUIQuality).toUpperCase();
      if (qUpper === 'UA') {
        mappedUIQuality = 'UA';
      } else if (qUpper === 'SEMI_UA' || qUpper === 'SEMI-UA') {
        mappedUIQuality = 'Semi UA';
      } else if (qUpper === '7AA') {
        mappedUIQuality = '7AA';
      } else if (qUpper === 'STANDARD') {
        mappedUIQuality = 'Standard';
      }

      // Map Category from apiCategories or attached category object
      const catId = initialData.categoryId || (initialData as any).category?.id;
      let matchedCategoryName = '';
      if (catId) {
        setSelectedCategoryId(catId);
        const foundCategory = apiCategories.find((c) => c.id === catId || c.slug === catId);
        if (foundCategory) {
          matchedCategoryName = foundCategory.name;
        }
      }
      if (!matchedCategoryName && (initialData as any).category?.name) {
        matchedCategoryName = (initialData as any).category.name;
      }
      if (matchedCategoryName) {
        setCategory(matchedCategoryName);
      }

      // Core fields
      setProductName(initialData.name ?? '');
      setModelGroup(initialData.modelGroup ?? (initialData as any).modelGroup ?? '');
      setProductDesc(initialData.description ?? '');
      setQuality(mappedUIQuality);
      setGender(mappedGender);
      setBrandInput(initialData.brand?.[0] ?? '');
      if (initialData.brand?.[0]) {
        setSelectedBrandLogo(initialData.brand[0].charAt(0).toUpperCase());
      }
      setBasePrice(initialData.price?.sellingPrice?.toString() ?? '');
      setOgPrice(initialData.price?.ogPrice?.toString() ?? '');
      setStock(initialData.inventory?.totalStock?.toString() ?? '');
      setGettingPrice(initialData.price?.gettingPrice?.toString() ?? '');
      setIsCodAvailable(
        Boolean(initialData.isCodAvailable ?? (initialData as any)?.isCodAvailable ?? false),
      );

      // Engagement & Live Metrics
      setLiveWatching(
        initialData.liveMatrix?.liveWatching !== undefined
          ? initialData.liveMatrix.liveWatching.toString()
          : (initialData as any).liveWatching !== undefined
            ? (initialData as any).liveWatching.toString()
            : getSecureRandomInt(1000, 10000).toString(),
      );
      setLiveSold(
        initialData.liveMatrix?.liveSold !== undefined
          ? initialData.liveMatrix.liveSold.toString()
          : (initialData as any).liveSold !== undefined
            ? (initialData as any).liveSold.toString()
            : getSecureRandomInt(0, 100).toString(),
      );
      setAverageRating(
        initialData.rating?.averageRating !== undefined
          ? initialData.rating.averageRating.toString()
          : (initialData as any).averageRating !== undefined
            ? (initialData as any).averageRating.toString()
            : '4.5',
      );
      setTotalReviews(
        initialData.rating?.totalReviews !== undefined
          ? initialData.rating.totalReviews.toString()
          : (initialData as any).totalReviews !== undefined
            ? (initialData as any).totalReviews.toString()
            : '0',
      );

      const matchedCategoryObj = apiCategories.find(
        (c) =>
          c.name.toLowerCase() === matchedCategoryName?.toLowerCase() ||
          c.id === (initialData as any)?.categoryId,
      );
      const isWatch = matchedCategoryName?.toLowerCase().includes('watch');
      const rawSizes = initialData.attributes?.sizes;
      const isUnisex = initialData.gender?.toUpperCase() === 'UNISEX';
      let defaultSizes: string[] = [];
      if (isUnisex) {
        const matchingCats = apiCategories.filter(
          (c) =>
            c.name.toLowerCase() === matchedCategoryName?.toLowerCase() ||
            c.slug.toLowerCase() === matchedCategoryName?.toLowerCase() ||
            c.id === (initialData as any)?.categoryId,
        );
        const combined = matchingCats.flatMap((c) =>
          Array.isArray(c.sizes) ? c.sizes.filter(Boolean) : [],
        );
        defaultSizes =
          combined.length > 0
            ? sortSizes(combined)
            : getCategorySizes(matchedCategoryName, 'unisex');
      } else {
        defaultSizes =
          matchedCategoryObj &&
          Array.isArray(matchedCategoryObj.sizes) &&
          matchedCategoryObj.sizes.length > 0
            ? sortSizes(matchedCategoryObj.sizes)
            : getCategorySizes(matchedCategoryName, initialData.gender);
      }

      const initialSizes =
        rawSizes && rawSizes.length > 0
          ? rawSizes.map((s) =>
              isWatch && (s.toUpperCase() === 'ONE SIZE' || s.toUpperCase() === 'OS')
                ? 'Free Size'
                : s,
            )
          : defaultSizes;
      setSizes(initialSizes);

      // Colors — reverse-map from hex or name to array of SelectedColor
      const savedColorsList = initialData.attributes?.colors;
      if (Array.isArray(savedColorsList) && savedColorsList.length > 0) {
        const mappedColors: SelectedColor[] = savedColorsList.map((saved) => {
          const matched = apiColors.find(
            (c) =>
              c.hex.toLowerCase() === saved.toLowerCase() ||
              c.name.toLowerCase() === saved.toLowerCase(),
          );
          return {
            name: matched ? matched.name : saved,
            hex: matched ? matched.hex : saved.startsWith('#') ? saved.toUpperCase() : '#000000',
          };
        });
        setSelectedColors(mappedColors);
        if (mappedColors[0]) {
          setColorInput(mappedColors[0].name);
          setSelectedColorHex(mappedColors[0].hex);
        }
      }

      // Video — convert youtubeId back to a watchable URL
      const savedYoutubeId = (initialData.media as { youtubeId?: string } | undefined)?.youtubeId;
      if (savedYoutubeId) {
        setVideoLink(`https://www.youtube.com/watch?v=${savedYoutubeId}`);
      }

      // Tags / SEO
      setTags(initialData.marketing?.collections ?? []);
      setSeoTitle(initialData.marketing?.seoTitle ?? '');
      setSeoDesc(initialData.marketing?.seoDescription ?? '');
      setSeoSlug(initialData.slug ?? '');

      // Images — load ALL images (mainImage + promoImage + liveImages) into form state
      setImagesToDelete([]);
      const uniquePrefix = getSecureRandomId(6);
      const allImages: { id: string; url: string }[] = [];

      const media = initialData.media as
        | { mainImage?: string; promoImage?: string; liveImages?: string[] }
        | undefined;
      if (media?.mainImage) {
        allImages.push({ id: `init-${uniquePrefix}-main`, url: media.mainImage });
      }
      if (media?.promoImage) {
        allImages.push({
          id: `init-${uniquePrefix}-promo`,
          url: media.promoImage,
        });
      }
      if (initialData.media?.liveImages && initialData.media.liveImages.length > 0) {
        for (const [i, url] of initialData.media.liveImages.entries()) {
          allImages.push({ id: `init-${uniquePrefix}-live-${i}`, url });
        }
      }

      if (allImages.length === 0) {
        if ((initialData as any).imageUrl) {
          allImages.push({ id: `init-${uniquePrefix}-main`, url: (initialData as any).imageUrl });
        }
        if (Array.isArray((initialData as any).images)) {
          for (const [i, url] of ((initialData as any).images as string[]).entries()) {
            if (!allImages.some((img) => img.url === url)) {
              allImages.push({ id: `init-${uniquePrefix}-${i}`, url });
            }
          }
        }
      }

      setImages(allImages.length > 0 ? allImages : []);
    }
  }, [initialData, apiCategories, apiColors]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
        setIsCategoryOpen(false);
      }
      if (qualityRef.current && !qualityRef.current.contains(event.target as Node)) {
        setIsQualityOpen(false);
      }
      if (colorRef.current && !colorRef.current.contains(event.target as Node)) {
        setIsColorOpen(false);
      }
      if (brandRef.current && !brandRef.current.contains(event.target as Node)) {
        setIsBrandOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Sync YouTube Video link dynamically
  useEffect(() => {
    const trimmed = videoLink.trim();
    if (!trimmed) {
      setEmbedUrl(null);
      setVideoId(null);
      return;
    }
    const shortsRegex = /youtube\.com\/shorts\/([a-zA-Z0-9_-]+)/;
    const watchRegex = /youtube\.com\/watch\?v=([a-zA-Z0-9_-]+)/;
    const youtuBeRegex = /youtu\.be\/([a-zA-Z0-9_-]+)/;
    const embedRegex = /youtube\.com\/embed\/([a-zA-Z0-9_-]+)/;

    let id: string | null = null;
    if (shortsRegex.exec(trimmed)) {
      id = shortsRegex.exec(trimmed)![1];
    } else if (watchRegex.exec(trimmed)) {
      id = watchRegex.exec(trimmed)![1];
    } else if (youtuBeRegex.exec(trimmed)) {
      id = youtuBeRegex.exec(trimmed)![1];
    } else if (embedRegex.exec(trimmed)) {
      id = embedRegex.exec(trimmed)![1];
    } else if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      id = trimmed;
    }

    if (id) {
      setVideoId(id);
      setEmbedUrl(
        `https://www.youtube.com/embed/${id}?controls=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&autoplay=1`,
      );
    } else {
      setVideoId(null);
      setEmbedUrl(null);
    }
  }, [videoLink]);

  const handleCategorySelect = (
    idOrCategory: string | { id: string; name: string },
    maybeName?: string,
  ) => {
    let catId = '';
    let catName = '';

    if (typeof idOrCategory === 'object') {
      catId = idOrCategory.id;
      catName = idOrCategory.name;
    } else if (maybeName) {
      catId = idOrCategory;
      catName = maybeName;
    } else {
      const found = apiCategories.find(
        (c) => c.id === idOrCategory || c.name.toLowerCase() === idOrCategory.toLowerCase(),
      );
      if (found) {
        catId = found.id;
        catName = found.name;
      } else {
        catName = idOrCategory;
      }
    }

    if (catId) {
      setSelectedCategoryId(catId);
    }
    setCategory(catName);
    setIsCategoryOpen(false);

    const isUnisex = gender?.trim().toLowerCase() === 'unisex';
    let resolvedSizes: string[] = [];

    if (isUnisex) {
      const matchingCats = apiCategories.filter(
        (c) =>
          c.name.toLowerCase() === catName.toLowerCase() ||
          c.slug.toLowerCase() === catName.toLowerCase() ||
          (catId && c.id === catId),
      );
      const combined = matchingCats.flatMap((c) =>
        Array.isArray(c.sizes) ? c.sizes.filter(Boolean) : [],
      );
      resolvedSizes =
        combined.length > 0 ? sortSizes(combined) : getCategorySizes(catName, 'unisex');
    } else {
      const targetGender =
        gender?.trim().toUpperCase() === 'WOMAN' || gender?.trim().toUpperCase() === 'WOMEN'
          ? 'WOMEN'
          : 'MEN';
      const matchedCategoryObj =
        apiCategories.find(
          (c) =>
            ((catId && c.id === catId) ||
              c.name.toLowerCase() === catName.toLowerCase() ||
              c.slug.toLowerCase() === catName.toLowerCase()) &&
            c.gender?.toUpperCase() === targetGender,
        ) ||
        apiCategories.find(
          (c) =>
            (catId && c.id === catId) ||
            c.name.toLowerCase() === catName.toLowerCase() ||
            c.slug.toLowerCase() === catName.toLowerCase(),
        );

      resolvedSizes =
        matchedCategoryObj &&
        Array.isArray(matchedCategoryObj.sizes) &&
        matchedCategoryObj.sizes.length > 0
          ? sortSizes(matchedCategoryObj.sizes)
          : getCategorySizes(catName, gender);
    }

    setSizes(resolvedSizes);

    const catLower = catName.toLowerCase().trim();
    const isFootwear = isFootwearCategory(catName);
    const isWatch = isWatchCategory(catName);

    const matchingQualities = (apiQualities || [])
      .filter((q) => {
        if (!catName) {
          return true;
        }
        return q.categories.some((c) => {
          const cLower = c.toLowerCase().trim();
          if (cLower === catLower) {
            return true;
          }
          if (isFootwear && (cLower === 'footwear' || cLower === 'sneakers')) {
            return true;
          }
          if (isWatch && (cLower === 'watches' || cLower === 'watch')) {
            return true;
          }
          return false;
        });
      })
      .map((q) => q.name);

    const validQualities =
      matchingQualities.length > 0 ? matchingQualities : (apiQualities || []).map((q) => q.name);

    if (validQualities.length > 0 && !validQualities.includes(quality)) {
      setQuality(validQualities[0]);
    }
    setBrandInput('');
    setSelectedBrandLogo(null);
  };

  const toggleSize = (s: string) => {
    setSizes((prev) => (prev.includes(s) ? prev.filter((sz) => sz !== s) : [...prev, s]));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()]);
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const generateSEO = () => {
    if (!productName.trim() || !productDesc.trim()) {
      setSeoError('Info not available.');
      return;
    }
    setSeoError('');
    const slug = productName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    setSeoSlug(slug);
    setSeoTitle(`Buy ${productName}`);
    setSeoDesc(
      `Shop the latest ${productName}. ${productDesc.substring(0, 50)}... Fast shipping, great deals, and premium materials. Buy now at Fashion Friday.`,
    );

    // Auto-generate tags based on general info
    const newTags = new Set([
      ...tags,
      category.toLowerCase(),
      quality.toLowerCase(),
      'fashion',
      'trendy',
    ]);
    if (selectedColors.length > 0) {
      selectedColors.forEach((sc) => newTags.add(sc.name.toLowerCase().trim()));
    } else if (colorInput.trim()) {
      newTags.add(colorInput.toLowerCase().trim());
    }
    if (brandInput.trim()) {
      newTags.add(brandInput.toLowerCase().trim());
    }
    setTags(Array.from(newTags));
  };

  const [isUploading, setIsUploading] = useState(false);
  const [originalFiles, setOriginalFiles] = useState<Record<string, File>>({});

  const processImageFiles = async (
    files: (File | Blob)[],
    defaultPrefix = 'pasted-image',
  ): Promise<number> => {
    if (!files || files.length === 0) {
      return 0;
    }

    const currentCount = imagesRef.current.length;
    if (currentCount >= 10) {
      optionsRef.current?.onToast?.({
        message: 'Maximum limit of 10 images reached.',
        type: 'warning',
      });
      return 0;
    }

    const availableSlots = 10 - currentCount;
    const filesToProcess = files.slice(0, availableSlots);

    setIsUploading(true);
    try {
      const newImages: { id: string; url: string; file: File; isNew: boolean }[] = [];
      const newOriginalFiles: Record<string, File> = {};

      for (let i = 0; i < filesToProcess.length; i++) {
        const item = filesToProcess[i];
        let file: File;

        if (item instanceof File) {
          file = item;
        } else {
          const ext = item.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
          file = new File([item], `${defaultPrefix}-${Date.now()}-${i + 1}.${ext}`, {
            type: item.type || 'image/png',
          });
        }

        // Automatically crop to 3:4 center
        const croppedBlob = await autoCropImageTo3x4(file);

        // Create a File from the Blob
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        const fileName = `${baseName || defaultPrefix}.webp`;
        const croppedFile = new File([croppedBlob], fileName, { type: 'image/webp' });

        // Generate a local preview URL
        const localUrl = URL.createObjectURL(croppedFile);

        const newId = getSecureRandomId(6);
        newImages.push({ id: newId, url: localUrl, file: croppedFile, isNew: true });

        // Store original file so it can be re-cropped later
        newOriginalFiles[newId] = file;
      }

      setImages((prev) => [...prev, ...newImages].slice(0, 10));
      setOriginalFiles((prev) => ({ ...prev, ...newOriginalFiles }));

      if (files.length > availableSlots) {
        optionsRef.current?.onToast?.({
          message: `Added ${newImages.length} image(s). Maximum limit of 10 images reached.`,
          type: 'warning',
        });
      }

      return newImages.length;
    } catch (error) {
      console.error('Error auto-cropping images:', error);
      optionsRef.current?.onToast?.({
        message: 'Failed to process images. Please try again.',
        type: 'error',
      });
      return 0;
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) {
      return;
    }
    const newFiles = Array.from(e.target.files ?? []);
    await processImageFiles(newFiles, 'upload');
  };

  const handlePasteFromClipboard = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard) {
      optionsRef.current?.onToast?.({
        message: 'Clipboard API is not supported in this browser. Please use Ctrl+V.',
        type: 'warning',
      });
      return;
    }

    if (imagesRef.current.length >= 10) {
      optionsRef.current?.onToast?.({
        message: 'Maximum limit of 10 images reached.',
        type: 'warning',
      });
      return;
    }

    if (navigator.clipboard.read) {
      try {
        const clipboardItems = await navigator.clipboard.read();
        const imageBlobs: Blob[] = [];

        for (const item of clipboardItems) {
          const imageType = item.types.find((type) => type.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            imageBlobs.push(blob);
          } else if (item.types.includes('text/html')) {
            try {
              const htmlBlob = await item.getType('text/html');
              const htmlText = await htmlBlob.text();
              const match = /<img[^>]+src=["']([^"']+)["']/i.exec(htmlText);
              if (match?.[1]) {
                const imgRes = await fetch(match[1]);
                const b = await imgRes.blob();
                if (b.type.startsWith('image/')) {
                  imageBlobs.push(b);
                }
              }
            } catch (htmlErr) {
              console.warn('Could not extract image from clipboard HTML:', htmlErr);
            }
          }
        }

        if (imageBlobs.length > 0) {
          const count = await processImageFiles(imageBlobs, 'clipboard-image');
          if (count > 0) {
            optionsRef.current?.onToast?.({
              message: `${count} image${count > 1 ? 's' : ''} pasted from clipboard!`,
              type: 'success',
            });
          }
          return;
        }
      } catch (err: any) {
        if (err.name === 'NotAllowedError') {
          optionsRef.current?.onToast?.({
            message:
              'Clipboard access was blocked. Please press Ctrl+V directly, or set Clipboard to Allow in your browser site settings.',
            type: 'warning',
          });
          return;
        }
        console.warn('navigator.clipboard.read failed, checking readText fallback:', err);
      }
    }

    // Fallback: Check if clipboard has an image URL
    if (navigator.clipboard.readText) {
      try {
        const text = await navigator.clipboard.readText();
        const trimmed = (text || '').trim();
        if (
          trimmed &&
          (trimmed.startsWith('http://') ||
            trimmed.startsWith('https://') ||
            trimmed.startsWith('data:image/'))
        ) {
          const res = await fetch(trimmed);
          const blob = await res.blob();
          if (blob.type.startsWith('image/')) {
            const count = await processImageFiles([blob], 'clipboard-url-image');
            if (count > 0) {
              optionsRef.current?.onToast?.({
                message: 'Image pasted from copied URL!',
                type: 'success',
              });
              return;
            }
          }
        }
      } catch (e) {
        console.warn('readText fallback failed:', e);
      }
    }

    optionsRef.current?.onToast?.({
      message: 'No image found in clipboard. Copy an image (or press Ctrl+V) and try again.',
      type: 'warning',
    });
  };

  const handleExternalDrop = async (filesOrEvent: FileList | File[] | React.DragEvent) => {
    let fileArray: File[] = [];

    if ('dataTransfer' in filesOrEvent) {
      const e = filesOrEvent;
      e.preventDefault();
      e.stopPropagation();

      // Check files dropped from desktop/file manager
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        fileArray = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
      }

      // Check items
      if (fileArray.length === 0 && e.dataTransfer.items && e.dataTransfer.items.length > 0) {
        for (const item of Array.from(e.dataTransfer.items)) {
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const f = item.getAsFile();
            if (f) {
              fileArray.push(f);
            }
          }
        }
      }

      // Check dragged URL or HTML image
      if (fileArray.length === 0) {
        const uriList = e.dataTransfer.getData('text/uri-list');
        const htmlData = e.dataTransfer.getData('text/html');
        const plainText = e.dataTransfer.getData('text/plain');

        let imageUrl = uriList;
        if (!imageUrl && htmlData) {
          const match = /<img[^>]+src=["']([^"']+)["']/i.exec(htmlData);
          if (match?.[1]) {
            imageUrl = match[1];
          }
        }
        if (!imageUrl && plainText) {
          const trimmed = plainText.trim();
          try {
            const parsed = new URL(trimmed);
            const pathname = parsed.pathname.toLowerCase();
            if (
              (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
              ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].some((ext) =>
                pathname.endsWith(ext),
              )
            ) {
              imageUrl = trimmed;
            }
          } catch {
            // Not a valid URL
          }
        }

        if (imageUrl) {
          try {
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            if (blob.type.startsWith('image/')) {
              const filename = `dropped-${Date.now()}.${blob.type.split('/')[1] || 'webp'}`;
              fileArray.push(new File([blob], filename, { type: blob.type }));
            }
          } catch (err) {
            console.warn('Could not fetch dropped image URL:', err);
          }
        }
      }
    } else {
      fileArray = Array.from(filesOrEvent ?? []).filter((f) => f.type.startsWith('image/'));
    }

    if (fileArray.length === 0) {
      optionsRef.current?.onToast?.({
        message: 'Please drop valid image files (PNG, JPG, WebP, etc.).',
        type: 'warning',
      });
      return;
    }

    const count = await processImageFiles(fileArray, 'dropped-image');
    if (count > 0) {
      optionsRef.current?.onToast?.({
        message: `${count} image${count > 1 ? 's' : ''} added successfully!`,
        type: 'success',
      });
    }
  };

  // Listen to window paste event so users can press Ctrl+V anywhere
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const activeEl = document.activeElement;
      const isInput =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl?.getAttribute('contenteditable') === 'true';

      const hasText = !!e.clipboardData?.getData('text/plain');

      // If user is actively typing in a text field and pasting text, do not intercept
      if (isInput && hasText) {
        return;
      }

      const imageFiles: File[] = [];

      // 1. Check e.clipboardData.files (e.g. copied from file explorer or screenshot)
      if (e.clipboardData?.files && e.clipboardData.files.length > 0) {
        for (const file of Array.from(e.clipboardData.files)) {
          if (file.type.startsWith('image/')) {
            imageFiles.push(file);
          }
        }
      }

      // 2. Check e.clipboardData.items (e.g. copied from WhatsApp, browser, snip tool)
      if (imageFiles.length === 0 && e.clipboardData?.items && e.clipboardData.items.length > 0) {
        for (const item of Array.from(e.clipboardData.items)) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              imageFiles.push(file);
            }
          }
        }
      }

      if (imageFiles.length > 0) {
        e.preventDefault();
        const count = await processImageFiles(imageFiles, 'pasted-image');
        if (count > 0) {
          optionsRef.current?.onToast?.({
            message: `${count} image${count > 1 ? 's' : ''} pasted from clipboard!`,
            type: 'success',
          });
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, []);

  const handleReCrop = (imageId: string, croppedBlob: Blob, originalName: string) => {
    const croppedFile = new File([croppedBlob], originalName, { type: 'image/webp' });
    const localUrl = URL.createObjectURL(croppedFile);

    setImages((prev) => {
      const newImages = [...prev];
      const index = newImages.findIndex((img) => img.id === imageId);
      if (index !== -1) {
        newImages[index] = { id: imageId, url: localUrl, file: croppedFile, isNew: true };
      }
      return newImages;
    });
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    setImages((prev) => {
      const newImages = [...prev];
      const temp = newImages[fromIndex];
      newImages[fromIndex] = newImages[toIndex];
      newImages[toIndex] = temp;
      return newImages;
    });
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    // Use application/x-product-image-index to avoid browser entering plain-text drag/copy mode
    e.dataTransfer.setData('application/x-product-image-index', index.toString());
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, toIndex: number) => {
    e.preventDefault();
    e.stopPropagation();

    const dataIndex = e.dataTransfer.getData('application/x-product-image-index');
    const sourceIndex = dataIndex !== '' ? parseInt(dataIndex, 10) : draggedIndex;

    if (sourceIndex === null || isNaN(sourceIndex) || sourceIndex === toIndex) {
      setDraggedIndex(null);
      return;
    }

    setImages((prev) => {
      const newImages = [...prev];
      const temp = newImages[sourceIndex];
      newImages[sourceIndex] = newImages[toIndex];
      newImages[toIndex] = temp;
      return newImages;
    });
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const removeImage = (idToRemove: string) => {
    const imgToRemove = images.find((img) => img.id === idToRemove);
    if (imgToRemove) {
      setImagesToDelete((delPrev) => {
        if (delPrev.some((img) => img.id === idToRemove)) {
          return delPrev;
        }
        return [...delPrev, imgToRemove];
      });
    }
    setImages((prev) => prev.filter((img) => img.id !== idToRemove));
  };

  const restoreImage = (idToRestore: string) => {
    const imgToRestore = imagesToDelete.find((img) => img.id === idToRestore);
    if (imgToRestore) {
      setImages((imgPrev) => {
        if (imgPrev.some((img) => img.id === idToRestore)) {
          return imgPrev;
        }
        return [...imgPrev, imgToRestore];
      });
    }
    setImagesToDelete((prev) => prev.filter((img) => img.id !== idToRestore));
  };

  const filteredColors = useMemo(() => {
    if (!colorInput.trim()) {
      return apiColors;
    }
    return apiColors.filter(
      (c) =>
        c.name.toLowerCase().includes(colorInput.toLowerCase()) ||
        c.hex.toLowerCase().includes(colorInput.toLowerCase()),
    );
  }, [apiColors, colorInput]);
  const availableSizes = useMemo(() => {
    const targetCat = (category || '').trim().toLowerCase();
    const isUnisex = gender?.trim().toLowerCase() === 'unisex';
    const targetGender =
      gender?.trim().toUpperCase() === 'WOMAN' || gender?.trim().toUpperCase() === 'WOMEN'
        ? 'WOMEN'
        : gender?.trim().toUpperCase() === 'MEN'
          ? 'MEN'
          : 'UNISEX';

    if (isUnisex) {
      // Find all categories matching targetCat regardless of gender (combines MEN and WOMEN categories)
      const matchingCats = apiCategories.filter(
        (c) =>
          c.name.toLowerCase() === targetCat ||
          c.slug.toLowerCase() === targetCat ||
          (selectedCategoryId && c.id === selectedCategoryId),
      );

      const combinedSizes: string[] = [];
      for (const cat of matchingCats) {
        if (Array.isArray(cat.sizes)) {
          for (const s of cat.sizes) {
            if (s?.trim()) {
              combinedSizes.push(s.trim());
            }
          }
        }
      }

      if (matchingCats.length > 0) {
        return combinedSizes.length > 0 ? sortSizes(combinedSizes) : [];
      }
      return getCategorySizes(category, 'unisex');
    }

    // Single gender (Men or Woman)
    const matched =
      apiCategories.find(
        (c) =>
          (c.name.toLowerCase() === targetCat ||
            c.id === selectedCategoryId ||
            c.slug.toLowerCase() === targetCat) &&
          c.gender?.toUpperCase() === targetGender,
      ) ||
      apiCategories.find(
        (c) =>
          c.name.toLowerCase() === targetCat ||
          c.id === selectedCategoryId ||
          c.slug.toLowerCase() === targetCat,
      );

    if (matched) {
      return Array.isArray(matched.sizes) && matched.sizes.length > 0
        ? sortSizes(matched.sizes)
        : [];
    }
    return getCategorySizes(category, gender);
  }, [category, gender, apiCategories, selectedCategoryId]);

  const clearSizes = () => {
    setSizes([]);
  };

  const selectAllSizes = () => {
    setSizes([...availableSizes]);
  };

  const [availableCollections, setAvailableCollections] = useState<string[]>([
    'Summer Drop',
    'Y2K Style',
    'Streetwear Essentials',
    'Luxury Elite',
    'Performance Active',
    'Bags & Utility',
  ]);

  useEffect(() => {
    async function loadCollections() {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3002'}/admin/collections`,
        );
        const data = (await res.json()) as { name: string }[];
        if (Array.isArray(data) && data.length > 0) {
          const names = data.map((c) => c.name);
          setAvailableCollections((prev) => Array.from(new Set([...names, ...prev])));
        }
      } catch (err) {
        console.error('Failed to load collections in add product form', err);
      }
    }
    async function loadModelGroups() {
      try {
        const data = await api.get<any[]>('/admin/products/model-groups');
        if (Array.isArray(data)) {
          const groups: string[] = [];
          const images: Record<string, string> = {};
          for (const item of data) {
            if (typeof item === 'string') {
              groups.push(item);
            } else if (item && typeof item.group === 'string') {
              groups.push(item.group);
              if (item.image) {
                images[item.group.toLowerCase()] = item.image;
              }
            }
          }
          setAvailableModelGroups(groups);
          setModelGroupImages(images);
        }
      } catch (err) {
        console.error('Failed to load model groups in add product form', err);
      }
    }
    void loadCollections();
    void loadModelGroups();
  }, []);

  useEffect(() => {
    let isCancelled = false;
    const clean = modelGroup.trim().toLowerCase();
    if (!clean) {
      setGroupSiblingProducts([]);
      return;
    }

    async function fetchSiblings() {
      setIsLoadingSiblings(true);
      try {
        const siblings = await api.get<any[]>(
          `/admin/products/model-groups/${encodeURIComponent(clean)}/products`,
        );
        if (!isCancelled && Array.isArray(siblings)) {
          const other = initialData?.id
            ? siblings.filter((p) => p.id !== initialData.id)
            : siblings;
          setGroupSiblingProducts(other);
        }
      } catch {
        if (!isCancelled) {
          setGroupSiblingProducts([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingSiblings(false);
        }
      }
    }

    void fetchSiblings();
    return () => {
      isCancelled = true;
    };
  }, [modelGroup, initialData?.id]);

  const handleProductNameChange = (val: string) => {
    setProductName(val);
    if (!isModelGroupLocked && !initialData?.modelGroup) {
      const generated = generateModelGroupName(val);
      setModelGroup(generated);
    }
  };

  const regenerateModelGroup = () => {
    const generated = generateModelGroupName(productName);
    setModelGroup(generated);
    setIsModelGroupLocked(false);
  };

  const toggleCollection = (colName: string) => {
    setTags((prev) =>
      prev.includes(colName) ? prev.filter((t) => t !== colName) : [...prev, colName],
    );
  };

  const filteredBrands = useMemo(() => {
    const seen = new Set<string>();
    return apiBrands.filter((b) => {
      if (!b?.name) {
        return false;
      }
      const lowerName = b.name.toLowerCase();
      if (brandInput && !lowerName.includes(brandInput.toLowerCase())) {
        return false;
      }
      if (seen.has(lowerName)) {
        return false;
      }
      seen.add(lowerName);
      return true;
    });
  }, [apiBrands, brandInput]);

  // Progress tracking
  const getProgress = () => {
    const fields = [
      productName,
      productDesc,
      brandInput,
      selectedColors.length > 0 ? 'filled' : colorInput,
      basePrice,
      stock,
      images.length > 0 ? 'filled' : '',
      tags.length > 0 ? 'filled' : '',
      seoSlug,
      seoTitle,
      seoDesc,
    ];
    const filled = fields.filter((f) =>
      typeof f === 'string' ? f.trim() !== '' : f !== '',
    ).length;
    return { filled, total: fields.length };
  };

  const progress = getProgress();

  return {
    sizes,
    setSizes,
    toggleSize,
    clearSizes,
    selectAllSizes,
    gender,
    setGender,
    category,
    setCategory,
    handleCategorySelect,
    quality,
    setQuality,
    tags,
    setTags,
    tagInput,
    setTagInput,
    handleTagKeyDown,
    removeTag,
    brandInput,
    setBrandInput,
    selectedBrandLogo,
    setSelectedBrandLogo,
    isBrandOpen,
    setIsBrandOpen,
    colorInput,
    setColorInput,
    selectedColorHex,
    setSelectedColorHex,
    selectedColors,
    setSelectedColors,
    toggleColor,
    removeColor,
    isColorOpen,
    setIsColorOpen,
    isAddColorModalOpen,
    newColorDefaultName,
    newColorDefaultHex,
    isSavingNewColor,
    openAddColorModal,
    closeAddColorModal,
    handleCreateAndSelectColor,
    videoLink,
    setVideoLink,
    embedUrl,
    videoId,
    isCategoryOpen,
    setIsCategoryOpen,
    isQualityOpen,
    setIsQualityOpen,
    productName,
    setProductName,
    productDesc,
    setProductDesc,
    basePrice,
    setBasePrice,
    ogPrice,
    setOgPrice,
    stock,
    setStock,
    gettingPrice,
    setGettingPrice,
    isCodAvailable,
    setIsCodAvailable,
    seoTitle,
    setSeoTitle,
    seoSlug,
    setSeoSlug,
    seoDesc,
    setSeoDesc,
    seoError,
    generateSEO,
    fileInputRef,
    images,
    setImages,
    draggedIndex,
    categoryRef,
    qualityRef,
    colorRef,
    brandRef,
    handleImageUpload,
    handlePasteFromClipboard,
    handleExternalDrop,
    processImageFiles,
    handleReorder,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    removeImage,
    filteredColors,
    availableSizes,
    filteredBrands,
    progress,
    isUploading,
    imagesToDelete,
    restoreImage,
    originalFiles,
    handleReCrop,
    apiCategories,
    apiQualities,
    availableCollections,
    toggleCollection,
    selectedCategoryId,
    setSelectedCategoryId,
    liveWatching,
    setLiveWatching,
    liveSold,
    setLiveSold,
    averageRating,
    setAverageRating,
    totalReviews,
    setTotalReviews,
    modelGroup,
    setModelGroup,
    availableModelGroups,
    modelGroupImages,
    handleProductNameChange,
    regenerateModelGroup,
    isModelGroupLocked,
    setIsModelGroupLocked,
    groupSiblingProducts,
    isLoadingSiblings,
  };
}
