export class CreateBrandDto {
  name = '';
  slug = '';
  logo?: string;
  bgImage?: string | null;
  color = '';
  categories: string[] = [];
  isActive?: boolean = true;
}
