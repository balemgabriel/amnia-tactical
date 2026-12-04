import fs from 'node:fs';
import path from 'node:path';
import { loadItemsCatalogFromCsvText, type ItemCatalog } from './ItemCatalogLoader';

export function loadItemsCatalogFromFile(filePath = path.join(process.cwd(), 'data', 'items.csv')): ItemCatalog {
  const csv = fs.readFileSync(filePath, 'utf8');
  return loadItemsCatalogFromCsvText(csv);
}

export function readItemsCsvFile(filePath = path.join(process.cwd(), 'data', 'items.csv')): string {
  return fs.readFileSync(filePath, 'utf8');
}
