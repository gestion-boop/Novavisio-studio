/**
 * Équilibrage du nom du projet dans la barre du haut de l'éditeur
 * (demande de Sylvain, 2026-12-14 au soir, capture du projet « Inaya.b »).
 *
 * Avant : la pilule du nom avait une largeur flexible fixe (flex 1 1 380 px,
 * jusqu'à 560 px) quelle que soit la longueur du nom — grand champ presque
 * vide pour un nom court, et risque de nom tronqué pour un nom long.
 *
 * Désormais la largeur du champ suit la longueur du nom, et si le nom
 * dépasse la largeur maximale disponible, la taille du texte se réduit
 * juste ce qu'il faut pour que le nom s'affiche toujours en entier
 * (jamais tronqué, jamais d'ellipse en lecture).
 */

/** Taille de lecture du nom (px) quand il tient en entier. */
export const PROJECT_NAME_FONT_MAX = 16;
/** Plancher de lisibilité : en dessous, on ne réduit plus le texte. */
export const PROJECT_NAME_FONT_MIN = 8;
/** Largeur minimale du champ : un nom très court garde un champ stable. */
export const PROJECT_NAME_FIELD_MIN = 180;
/** Largeur maximale du champ (celle déjà en place dans la barre). */
export const PROJECT_NAME_FIELD_MAX = 560;
/**
 * Place prise dans la pilule en plus du texte : padding 12 px × 2,
 * pictogramme crayon 14 px, écart 8 px, plus une petite marge de
 * respiration pour que le texte ne colle jamais au bord droit.
 */
export const PROJECT_NAME_FIELD_CHROME = 58;
/** Largeur minimale confortable du champ pendant la saisie. */
export const PROJECT_NAME_FIELD_EDIT_MIN = 340;

export type ProjectNameFit = {fieldWidth: number; fontSize: number};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Calcule la largeur du champ et la taille du texte pour un nom donné.
 *
 * @param textWidthAtMax largeur du texte mesurée à la taille maximale (16 px)
 * @param availableWidth place réellement disponible pour le champ dans la barre
 * @param editing vrai pendant la saisie : le champ s'élargit pour rester
 *   confortable à modifier, sans jamais dépasser la place disponible
 */
export function fitProjectName(textWidthAtMax: number, availableWidth: number, editing = false): ProjectNameFit {
  const saneAvailable = Number.isFinite(availableWidth) && availableWidth > 0 ? availableWidth : PROJECT_NAME_FIELD_MAX;
  const maxField = Math.min(PROJECT_NAME_FIELD_MAX, saneAvailable);
  const textWidth = Math.max(0, textWidthAtMax);
  const contentMax = Math.max(0, maxField - PROJECT_NAME_FIELD_CHROME);

  // Le nom tient en entier à 16 px dans la largeur maximale : le champ
  // épouse le texte (borné par le minimum et le maximum en place).
  if (textWidth <= contentMax) {
    let fieldWidth = clamp(textWidth + PROJECT_NAME_FIELD_CHROME, PROJECT_NAME_FIELD_MIN, maxField);
    if (editing) fieldWidth = Math.min(maxField, Math.max(fieldWidth, PROJECT_NAME_FIELD_EDIT_MIN));
    return {fieldWidth, fontSize: PROJECT_NAME_FONT_MAX};
  }

  // Le nom dépasse : le champ prend toute la place disponible et la
  // taille du texte se réduit juste assez pour afficher le nom entier.
  const fontSize = Math.max(
    PROJECT_NAME_FONT_MIN,
    Math.floor(PROJECT_NAME_FONT_MAX * (contentMax / textWidth) * 100) / 100,
  );
  return {fieldWidth: maxField, fontSize};
}

let measureContext: CanvasRenderingContext2D | null = null;

/**
 * Mesure la largeur d'un nom dans la police du champ (700, system-ui,
 * letter-spacing .01em) à la taille demandée. Repli par estimation si
 * aucun canvas n'est disponible (tests, rendu hors navigateur).
 */
export function measureProjectNameWidth(text: string, fontSize: number = PROJECT_NAME_FONT_MAX): number {
  if (typeof document === 'undefined') return text.length * fontSize * 0.58;
  if (!measureContext) {
    const canvas = document.createElement('canvas');
    measureContext = canvas.getContext('2d');
  }
  if (!measureContext) return text.length * fontSize * 0.58;
  measureContext.font = `700 ${fontSize}px system-ui, sans-serif`;
  // letter-spacing de .01em dans le CSS : ~0,01 × taille par caractère.
  return measureContext.measureText(text).width + text.length * fontSize * 0.01;
}
