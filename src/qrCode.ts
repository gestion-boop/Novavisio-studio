/**
 * Générateur de QR code minimal et autonome (aucune dépendance) :
 * mode octets (UTF-8), niveau de correction M, version automatique 1 à 40,
 * choix du masque par évaluation des pénalités — l'algorithme de référence
 * de Nayuki (qrcodegen), réécrit ici en TypeScript.
 *
 * Sert à afficher le QR code du lien permanent d'une visite (écran Partage) :
 * génération 100 % locale, aucun appel réseau, aucune librairie externe.
 * Vérifié par tests (tests/qrCode.test.ts) contre des matrices de référence.
 */

/* ---------- Tables (niveau de correction M) ---------- */

// Codewords de correction par bloc, versions 1..40 (index 0 inutilisé).
const ECC_CODEWORDS_PER_BLOCK_M: readonly number[] = [
  -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26,
  26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
];
// Nombre de blocs de correction, versions 1..40 (index 0 inutilisé).
const NUM_ERROR_CORRECTION_BLOCKS_M: readonly number[] = [
  -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14,
  16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
];

const PENALTY_N1 = 3;
const PENALTY_N2 = 3;
const PENALTY_N3 = 40;
const PENALTY_N4 = 10;

/* ---------- Arithmétique Reed-Solomon (GF(256), polynôme 0x11D) ---------- */

function reedSolomonMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    if (((y >>> i) & 1) !== 0) z ^= x;
  }
  return z;
}

function reedSolomonComputeDivisor(degree: number): number[] {
  const result = new Array<number>(degree - 1).fill(0);
  result.push(1);
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = reedSolomonMultiply(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = reedSolomonMultiply(root, 0x02);
  }
  return result;
}

function reedSolomonComputeRemainder(data: readonly number[], divisor: readonly number[]): number[] {
  const result = new Array<number>(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ (result.shift() as number);
    result.push(0);
    for (let i = 0; i < divisor.length; i++) result[i] ^= reedSolomonMultiply(divisor[i], factor);
  }
  return result;
}

/* ---------- Capacités ---------- */

/** Nombre total de modules de données brutes (avant retrait de la correction). */
function getNumRawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

function getNumDataCodewords(version: number): number {
  return Math.floor(getNumRawDataModules(version) / 8)
    - ECC_CODEWORDS_PER_BLOCK_M[version] * NUM_ERROR_CORRECTION_BLOCKS_M[version];
}

/** Longueur du compteur de caractères (mode octets) selon la version. */
function numCharCountBits(version: number): number {
  return version <= 9 ? 8 : 16;
}

/* ---------- Assemblage des codewords ---------- */

function getCodewords(dataBytes: readonly number[]): { version: number; codewords: number[] } {
  // Plus petite version qui contient les données.
  let version = 1;
  for (; version <= 40; version++) {
    const capacityBits = getNumDataCodewords(version) * 8;
    const usedBits = 4 + numCharCountBits(version) + dataBytes.length * 8;
    if (usedBits <= capacityBits) break;
  }
  if (version > 40) throw new Error('Texte trop long pour un QR code.');

  // Tampon de bits : mode, compteur, données, terminaison, bourrage.
  const bits: number[] = [];
  const appendBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  appendBits(0x4, 4); // mode octets
  appendBits(dataBytes.length, numCharCountBits(version));
  for (const b of dataBytes) appendBits(b, 8);
  const capacityBits = getNumDataCodewords(version) * 8;
  appendBits(0, Math.min(4, capacityBits - bits.length)); // terminaison
  appendBits(0, (8 - (bits.length % 8)) % 8); // alignement sur l'octet
  for (let pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) appendBits(pad, 8);

  const dataCodewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataCodewords.push(byte);
  }

  // Blocs + correction + entrelacement.
  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS_M[version];
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK_M[version];
  const rawCodewords = Math.floor(getNumRawDataModules(version) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);
  const divisor = reedSolomonComputeDivisor(blockEccLen);
  const blocks: { data: number[]; ecc: number[] }[] = [];
  let k = 0;
  for (let i = 0; i < numBlocks; i++) {
    const datLen = shortBlockLen - blockEccLen + (i >= numShortBlocks ? 1 : 0);
    const block = dataCodewords.slice(k, k + datLen);
    k += datLen;
    blocks.push({ data: block, ecc: reedSolomonComputeRemainder(block, divisor) });
  }
  const codewords: number[] = [];
  const maxDataLen = Math.max(...blocks.map(b => b.data.length));
  for (let i = 0; i < maxDataLen; i++)
    for (const block of blocks) if (i < block.data.length) codewords.push(block.data[i]);
  for (let i = 0; i < blockEccLen; i++)
    for (const block of blocks) codewords.push(block.ecc[i]);
  return { version, codewords };
}

/* ---------- Dessin de la matrice ---------- */

function getAlignmentPatternPositions(version: number): number[] {
  if (version === 1) return [];
  const num = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26
    : Math.floor((version * 4 + num * 2 + 1) / (num * 2 - 2)) * 2;
  const result = new Array<number>(num);
  result[0] = 6;
  let pos = version * 4 + 10;
  for (let i = num - 1; i >= 1; i--, pos -= step) result[i] = pos;
  return result;
}

function getFormatBits(mask: number): number {
  // Niveau M : bits de niveau = 00. BCH(15,5) + masque 0x5412 (formule de référence).
  const data = mask; // (0 << 3) | mask
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

function getVersionBits(version: number): number {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (version << 12) | rem;
}

const getBit = (value: number, index: number) => ((value >>> index) & 1) !== 0;

class QrMatrix {
  readonly size: number;
  private modules: boolean[][];
  private isFunction: boolean[][];

  constructor(readonly version: number) {
    this.size = version * 4 + 17;
    this.modules = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false));
    this.isFunction = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false));
    this.drawFunctionPatterns();
  }

  get(x: number, y: number): boolean { return this.modules[y][x]; }
  private setFunction(x: number, y: number, value: boolean) {
    if (0 <= x && x < this.size && 0 <= y && y < this.size) {
      this.modules[y][x] = value;
      this.isFunction[y][x] = true;
    }
  }

  private drawFunctionPatterns() {
    const size = this.size;
    // Horloge (timing).
    for (let i = 0; i < size; i++) {
      this.setFunction(6, i, i % 2 === 0);
      this.setFunction(i, 6, i % 2 === 0);
    }
    // Motifs de repérage (trois coins).
    this.drawFinderPattern(3, 3);
    this.drawFinderPattern(size - 4, 3);
    this.drawFinderPattern(3, size - 4);
    // Motifs d'alignement.
    const align = getAlignmentPatternPositions(this.version);
    const max = align.length - 1;
    for (let i = 0; i < align.length; i++)
      for (let j = 0; j < align.length; j++) {
        if (!((i === 0 && j === 0) || (i === 0 && j === max) || (i === max && j === 0)))
          this.drawAlignmentPattern(align[j], align[i]);
      }
    // Réserve les cellules des informations de format (valeurs factices pour
    // l'instant, redessinées avec le vrai masque dans applyMask) : sans cette
    // réservation, les données envahiraient ces cellules et tout serait décalé.
    this.drawFormatBits(0);
    // Informations de version (versions ≥ 7).
    if (this.version >= 7) {
      const bits = getVersionBits(this.version);
      for (let i = 0; i < 18; i++) {
        const bit = getBit(bits, i);
        this.setFunction(size - 11 + (i % 3), Math.floor(i / 3), bit);
        this.setFunction(Math.floor(i / 3), size - 11 + (i % 3), bit);
      }
    }
  }

  private drawFinderPattern(x: number, y: number) {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        this.setFunction(x + dx, y + dy, dist !== 2 && dist !== 4);
      }
  }

  private drawAlignmentPattern(x: number, y: number) {
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++)
        this.setFunction(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }

  private drawFormatBits(mask: number) {
    const size = this.size;
    const bits = getFormatBits(mask);
    for (let i = 0; i <= 5; i++) this.setFunction(8, i, getBit(bits, i));
    this.setFunction(8, 7, getBit(bits, 6));
    this.setFunction(8, 8, getBit(bits, 7));
    this.setFunction(7, 8, getBit(bits, 8));
    for (let i = 9; i < 15; i++) this.setFunction(14 - i, 8, getBit(bits, i));
    for (let i = 0; i < 8; i++) this.setFunction(size - 1 - i, 8, getBit(bits, i));
    for (let i = 8; i < 15; i++) this.setFunction(8, size - 15 + i, getBit(bits, i));
    this.setFunction(8, size - 8, true); // module sombre
  }

  drawCodewords(codewords: readonly number[]) {
    let i = 0; // index de bit
    const size = this.size;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!this.isFunction[y][x]) {
            let bit = false;
            if (i < codewords.length * 8) bit = getBit(codewords[i >>> 3], 7 - (i & 7));
            this.modules[y][x] = bit;
            i++;
          }
        }
      }
    }
  }

  applyMask(mask: number) {
    const size = this.size;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (this.isFunction[y][x]) continue;
        let invert: boolean;
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break;
          case 1: invert = y % 2 === 0; break;
          case 2: invert = x % 3 === 0; break;
          case 3: invert = (x + y) % 3 === 0; break;
          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: invert = (x * y) % 2 + (x * y) % 3 === 0; break;
          case 6: invert = ((x * y) % 2 + (x * y) % 3) % 2 === 0; break;
          case 7: invert = ((x + y) % 2 + (x * y) % 3) % 2 === 0; break;
          default: throw new Error('Masque inconnu');
        }
        if (invert) this.modules[y][x] = !this.modules[y][x];
      }
    }
    this.drawFormatBits(mask);
  }

  /* ----- Pénalités (choix du masque) ----- */

  private finderPenaltyAddHistory(currentRunLength: number, history: number[]) {
    if (history[0] === 0) currentRunLength += this.size; // bordure blanche initiale
    history.pop();
    history.unshift(currentRunLength);
  }

  private finderPenaltyCountPatterns(history: readonly number[]): number {
    const n = history[1];
    const core = n > 0 && history[2] === n && history[3] === n * 3 && history[4] === n && history[5] === n;
    return (core && history[0] >= n * 4 && history[6] >= n ? 1 : 0)
      + (core && history[6] >= n * 4 && history[0] >= n ? 1 : 0);
  }

  private finderPenaltyTerminateAndCount(currentRunColor: boolean, currentRunLength: number, history: number[]): number {
    if (currentRunColor) {
      this.finderPenaltyAddHistory(currentRunLength, history);
      currentRunLength = 0;
    }
    currentRunLength += this.size; // bordure blanche finale
    this.finderPenaltyAddHistory(currentRunLength, history);
    return this.finderPenaltyCountPatterns(history);
  }

  evaluatePenalty(): number {
    let result = 0;
    const size = this.size;
    // Règle 1 + règle 3 (lignes puis colonnes). Structure reprise telle quelle
    // de l'algorithme de référence : chaque ligne démarre sur une série claire
    // fictive de longueur 0 — c'est elle qui reçoit la bordure virtuelle dans
    // l'historique, et non la première série réelle.
    for (let y = 0; y < size; y++) {
      let runColor = false;
      let runX = 0;
      const history = [0, 0, 0, 0, 0, 0, 0];
      for (let x = 0; x < size; x++) {
        if (this.modules[y][x] === runColor) {
          runX++;
          if (runX === 5) result += PENALTY_N1;
          else if (runX > 5) result += 1;
        } else {
          this.finderPenaltyAddHistory(runX, history);
          if (!runColor) result += this.finderPenaltyCountPatterns(history) * PENALTY_N3;
          runColor = this.modules[y][x];
          runX = 1;
        }
      }
      result += this.finderPenaltyTerminateAndCount(runColor, runX, history) * PENALTY_N3;
    }
    for (let x = 0; x < size; x++) {
      let runColor = false;
      let runY = 0;
      const history = [0, 0, 0, 0, 0, 0, 0];
      for (let y = 0; y < size; y++) {
        if (this.modules[y][x] === runColor) {
          runY++;
          if (runY === 5) result += PENALTY_N1;
          else if (runY > 5) result += 1;
        } else {
          this.finderPenaltyAddHistory(runY, history);
          if (!runColor) result += this.finderPenaltyCountPatterns(history) * PENALTY_N3;
          runColor = this.modules[y][x];
          runY = 1;
        }
      }
      result += this.finderPenaltyTerminateAndCount(runColor, runY, history) * PENALTY_N3;
    }
    // Règle 2 : blocs 2×2 d'une même couleur.
    for (let y = 0; y < size - 1; y++)
      for (let x = 0; x < size - 1; x++) {
        const color = this.modules[y][x];
        if (color === this.modules[y][x + 1] && color === this.modules[y + 1][x] && color === this.modules[y + 1][x + 1])
          result += PENALTY_N2;
      }
    // Règle 4 : équilibre sombre / clair.
    let dark = 0;
    for (const row of this.modules) for (const cell of row) if (cell) dark++;
    const total = size * size;
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    result += Math.max(0, k) * PENALTY_N4;
    return result;
  }

  toGrid(): boolean[][] {
    return this.modules.map(row => [...row]);
  }
}

/**
 * Matrice du QR code (true = module sombre), sans zone de silence.
 * Le texte est encodé en UTF-8, mode octets, correction niveau M.
 */
export function qrCodeMatrix(text: string): boolean[][] {
  const dataBytes = Array.from(new TextEncoder().encode(text));
  const { version, codewords } = getCodewords(dataBytes);
  let best: QrMatrix | null = null;
  let bestPenalty = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = new QrMatrix(version);
    candidate.drawCodewords(codewords);
    candidate.applyMask(mask);
    const penalty = candidate.evaluatePenalty();
    if (penalty < bestPenalty) { bestPenalty = penalty; best = candidate; }
  }
  return (best as QrMatrix).toGrid();
}

/** SVG autonome du QR code (fond blanc, modules bleu nuit), pour affichage ou téléchargement. */
export function qrCodeSvg(text: string, moduleSize = 8, quietZone = 4): string {
  const grid = qrCodeMatrix(text);
  const size = grid.length;
  const total = (size + quietZone * 2) * moduleSize;
  let rects = '';
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (grid[y][x]) rects += `<rect x="${(x + quietZone) * moduleSize}" y="${(y + quietZone) * moduleSize}" width="${moduleSize}" height="${moduleSize}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}" viewBox="0 0 ${total} ${total}"><rect width="${total}" height="${total}" fill="#ffffff"/><g fill="#16324a">${rects}</g></svg>`;
}

