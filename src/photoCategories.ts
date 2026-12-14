import {uid,type MediaLinkItem,type PhotoCategory,type StudioProject} from './storage';

/**
 * Catégories de la galerie photos d'une visite (fonctionnalité validée par Sylvain le 2026-12-14).
 * Les catégories vivent sur le projet (`photoCategories`, propres à chaque visite) et chaque média
 * de la bibliothèque — ainsi que ses copies dans le bouton Photos — porte l'identifiant de sa
 * catégorie (`MediaLinkItem.categoryId`). Aucune catégorie = comportement historique inchangé :
 * la galerie publiée n'affiche aucun onglet.
 */
export const MAX_PHOTO_CATEGORIES = 50;
export const PHOTO_CATEGORY_NAME_MAX = 60;

/** Nom nettoyé d'une catégorie : espaces réduits, longueur bornée. Vide = nom refusé. */
export const cleanPhotoCategoryName = (name: string): string =>
  name.replace(/\s+/g, ' ').trim().slice(0, PHOTO_CATEGORY_NAME_MAX);

const sameName = (a: string, b: string) =>
  a.toLocaleLowerCase('fr') === b.toLocaleLowerCase('fr');

/** Crée une catégorie. Retourne null si le nom est vide, déjà pris (insensible à la casse) ou si la limite est atteinte. */
export function addPhotoCategory(categories: PhotoCategory[], name: string): { categories: PhotoCategory[]; category: PhotoCategory } | null {
  const clean = cleanPhotoCategoryName(name);
  if (!clean || categories.length >= MAX_PHOTO_CATEGORIES) return null;
  if (categories.some(c => sameName(c.name, clean))) return null;
  const category: PhotoCategory = { id: uid(), name: clean };
  return { categories: [...categories, category], category };
}

/** Renomme une catégorie. Retourne la liste inchangée si le nom est vide ou déjà pris par une autre catégorie. */
export function renamePhotoCategory(categories: PhotoCategory[], id: string, name: string): PhotoCategory[] {
  const clean = cleanPhotoCategoryName(name);
  if (!clean) return categories;
  if (categories.some(c => c.id !== id && sameName(c.name, clean))) return categories;
  return categories.map(c => (c.id === id ? { ...c, name: clean } : c));
}

/** Supprime une catégorie de la liste (les médias concernés sont détachés par `detachPhotoCategory`). */
export const removePhotoCategory = (categories: PhotoCategory[], id: string): PhotoCategory[] =>
  categories.filter(c => c.id !== id);

/** Détache une catégorie des médias qui la portent (suppression de catégorie : les photos restent, sans catégorie). */
export function detachPhotoCategory<T extends MediaLinkItem>(items: T[], categoryId: string): T[] {
  return items.map(item => {
    if (item.categoryId !== categoryId) return item;
    const copy = { ...item };
    delete copy.categoryId;
    return copy;
  });
}

/** Affecte une catégorie (ou « sans catégorie » si categoryId est vide) aux médias désignés. */
export function assignPhotoCategory<T extends MediaLinkItem>(items: T[], itemIds: ReadonlySet<string> | readonly string[], categoryId: string | undefined): T[] {
  const ids = itemIds instanceof Set ? itemIds : new Set(itemIds);
  if (!ids.size) return items;
  return items.map(item => {
    if (!ids.has(item.id)) return item;
    if (!categoryId) {
      if (item.categoryId === undefined) return item;
      const copy = { ...item };
      delete copy.categoryId;
      return copy;
    }
    return item.categoryId === categoryId ? item : { ...item, categoryId };
  });
}

/** Catégories réellement utilisées par une liste de médias, dans l'ordre de la liste des catégories. Les identifiants inconnus sont ignorés. */
export function usedPhotoCategories(categories: PhotoCategory[] | undefined, items: readonly MediaLinkItem[]): PhotoCategory[] {
  if (!categories?.length) return [];
  const used = new Set(items.map(i => i.categoryId).filter((id): id is string => !!id));
  return categories.filter(c => used.has(c.id));
}

/**
 * Onglets de la galerie visiteur : tableau vide tant qu'aucun média n'a de catégorie connue
 * (la galerie garde alors exactement son apparence actuelle), sinon « Toutes » + une entrée
 * par catégorie utilisée.
 */
export function photoGalleryTabs(categories: PhotoCategory[] | undefined, items: readonly MediaLinkItem[]): { id: string | null; name: string }[] {
  const used = usedPhotoCategories(categories, items);
  if (!used.length) return [];
  return [{ id: null, name: 'Toutes' }, ...used.map(c => ({ id: c.id as string | null, name: c.name }))];
}

/** Médias visibles pour un onglet : tous si categoryId est null, sinon seulement ceux de la catégorie. */
export function filterPhotoGalleryItems<T extends MediaLinkItem>(items: readonly T[], categoryId: string | null): T[] {
  if (!categoryId) return [...items];
  return items.filter(i => i.categoryId === categoryId);
}

/**
 * Reporte la catégorie de chaque média de la bibliothèque sur ses copies déjà placées dans les
 * boutons Photos de la barre : la galerie publiée suit ainsi les affectations faites dans la
 * bibliothèque, sans avoir à resélectionner les photos. Les copies absentes de la bibliothèque
 * gardent leur catégorie.
 */
export function syncBarPhotoCategories<P extends Pick<StudioProject, 'bottomBar' | 'mediaLibrary'>>(project: P): P {
  const library = project.mediaLibrary ?? [];
  if (!library.length || !project.bottomBar?.some(item => item.photos?.length)) return project;
  const byId = new Map(library.map(m => [m.id, m.categoryId]));
  let changed = false;
  const bottomBar = project.bottomBar.map(item => {
    if (!item.photos?.length) return item;
    let itemChanged = false;
    const photos = item.photos.map(photo => {
      if (!byId.has(photo.id)) return photo;
      const categoryId = byId.get(photo.id);
      if (photo.categoryId === categoryId) return photo;
      itemChanged = true;
      if (!categoryId) {
        const copy = { ...photo };
        delete copy.categoryId;
        return copy;
      }
      return { ...photo, categoryId };
    });
    if (!itemChanged) return item;
    changed = true;
    return { ...item, photos };
  });
  return changed ? { ...project, bottomBar } : project;
}
