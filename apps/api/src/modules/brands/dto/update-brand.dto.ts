export class UpdateBrandDto {
  name?: string;
  slug?: string;
  logo?: string;
  bgImage?: string | null;
  color?: string;
  categories?: string[];
  isActive?: boolean;
}
