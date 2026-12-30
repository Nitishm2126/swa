import { STARTER_MATERIALS } from '../constants';
import type { MaterialCatalogItem } from '../database.types';
import { getDb } from './d1';

/**
 * Loads published, non-archived study materials from Cloudflare D1.
 * Falls back cleanly to STARTER_MATERIALS only when the catalog is empty or DB unavailable.
 */
export async function getPublicMaterials(): Promise<{
  items: MaterialCatalogItem[];
  isLiveCatalog: boolean;
}> {
  const db = getDb();
  if (!db) {
    return { items: STARTER_MATERIALS, isLiveCatalog: false };
  }

  try {
    const { results } = await db
      .prepare(
        `SELECT m.id, m.slug, m.title, m.description, m.grade, m.is_free, m.price_paise,
                m.default_access_days, m.page_count,
                b.code AS board_code, s.name AS subject_name, c.name AS category_name
         FROM materials m
         LEFT JOIN boards b ON b.id = m.board_id
         LEFT JOIN subjects s ON s.id = m.subject_id
         LEFT JOIN material_categories c ON c.id = m.category_id
         WHERE m.is_published = 1 AND m.is_archived = 0
         ORDER BY m.created_at DESC
         LIMIT 50`,
      )
      .all<{
        id: string;
        slug: string;
        title: string;
        description: string | null;
        grade: number | null;
        is_free: number;
        price_paise: number;
        default_access_days: number;
        page_count: number | null;
        board_code: string | null;
        subject_name: string | null;
        category_name: string | null;
      }>();

    if (!results || results.length === 0) {
      return { items: STARTER_MATERIALS, isLiveCatalog: false };
    }

    const items: MaterialCatalogItem[] = results.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      description: r.description,
      grade: r.grade,
      board: r.board_code === 'MATRIC' ? 'MATRIC' : r.board_code === 'CBSE' ? 'CBSE' : 'ALL',
      subject: r.subject_name ?? 'General',
      category: r.category_name ?? 'Study Notes',
      isFree: Boolean(r.is_free),
      pricePaise: r.price_paise,
      defaultAccessDays: r.default_access_days,
      pageCount: r.page_count,
    }));

    return { items, isLiveCatalog: true };
  } catch {
    return { items: STARTER_MATERIALS, isLiveCatalog: false };
  }
}
