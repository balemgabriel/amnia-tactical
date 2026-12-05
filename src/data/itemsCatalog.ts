import catalogJson from './items.catalog.json';
import type { CatalogItem } from '@/systems/items/ItemCatalogLoader';

export const ITEMS_CATALOG: CatalogItem[] = (catalogJson as { items: CatalogItem[] }).items;

