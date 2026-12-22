/**
 * A JSON-stat 2.0 dataset parser.
 *
 * Values are stored in one flat array (or a sparse object keyed by flat index)
 * in row-major order over the dimensions listed in `id`, with sizes in `size`:
 * the last dimension varies fastest. A flat index is decomposed into one
 * position per dimension using strides, and each position is mapped back to
 * its category code through the dimension's `category.index`. Nothing assumes
 * that a flat index corresponds to a month.
 */

export interface JsonStatCategory {
  index?: Record<string, number> | string[];
  label?: Record<string, string>;
}

export interface JsonStatDimension {
  label?: string;
  category: JsonStatCategory;
}

export interface JsonStatDataset {
  version?: string;
  class?: string;
  label?: string;
  updated?: string;
  id: string[];
  size: number[];
  dimension: Record<string, JsonStatDimension>;
  value: (number | null)[] | Record<string, number | null>;
  status?: (string | null)[] | Record<string, string | null> | string;
  error?: unknown;
}

export interface JsonStatCell {
  /** Category code for every dimension, keyed by dimension id. */
  coordinates: Record<string, string>;
  value: number | null;
  status: string | null;
}

/** Category codes of a dimension, ordered by position. */
export function categoryCodes(dimension: JsonStatDimension): string[] {
  const { index, label } = dimension.category;
  if (Array.isArray(index)) {
    return [...index];
  }
  if (index) {
    const codes: string[] = [];
    for (const [code, position] of Object.entries(index)) {
      codes[position] = code;
    }
    return codes;
  }
  // A single-category dimension may omit the index and only carry a label.
  return label ? Object.keys(label) : [];
}

export function assertJsonStat(input: unknown): asserts input is JsonStatDataset {
  if (typeof input !== 'object' || input === null) {
    throw new Error('JSON-stat: response is not an object');
  }
  const data = input as Partial<JsonStatDataset>;
  if (data.error) {
    throw new Error('JSON-stat: provider returned an error object');
  }
  if (!Array.isArray(data.id) || !Array.isArray(data.size)) {
    throw new Error('JSON-stat: missing id or size');
  }
  if (data.id.length !== data.size.length) {
    throw new Error('JSON-stat: id and size lengths differ');
  }
  if (typeof data.dimension !== 'object' || data.dimension === null) {
    throw new Error('JSON-stat: missing dimension');
  }
  for (const [position, dimensionId] of data.id.entries()) {
    const dimension = data.dimension[dimensionId];
    if (!dimension?.category) {
      throw new Error(`JSON-stat: dimension ${dimensionId} is missing`);
    }
    if (categoryCodes(dimension).length !== data.size[position]) {
      throw new Error(`JSON-stat: dimension ${dimensionId} size mismatch`);
    }
  }
  if (typeof data.value !== 'object' || data.value === null) {
    throw new Error('JSON-stat: missing value');
  }
}

function lookup<T>(
  source: (T | null)[] | Record<string, T | null> | undefined,
  index: number,
): T | null {
  if (!source) return null;
  const value = Array.isArray(source) ? source[index] : source[String(index)];
  return value ?? null;
}

/**
 * Every cell that has a value or a status. Empty cells of sparse datasets are
 * skipped; a cell with a status but no value is kept with `value: null`.
 */
export function parseJsonStat(input: unknown): JsonStatCell[] {
  assertJsonStat(input);
  const { id, size, dimension } = input;
  const codes = id.map((dimensionId) => categoryCodes(dimension[dimensionId]));

  const strides: number[] = Array.from({ length: size.length }, () => 0);
  let stride = 1;
  for (let position = size.length - 1; position >= 0; position -= 1) {
    strides[position] = stride;
    stride *= size[position];
  }
  const total = stride;

  const indices = new Set<number>();
  const collect = (source: unknown) => {
    if (Array.isArray(source)) {
      source.forEach((value, index) => {
        if (value !== null && value !== undefined) indices.add(index);
      });
    } else if (typeof source === 'object' && source !== null) {
      for (const key of Object.keys(source)) indices.add(Number(key));
    }
  };
  collect(input.value);
  if (typeof input.status !== 'string') collect(input.status);

  const cells: JsonStatCell[] = [];
  for (const flat of [...indices].sort((a, b) => a - b)) {
    if (!Number.isInteger(flat) || flat < 0 || flat >= total) {
      throw new Error(`JSON-stat: value index ${flat} is out of range`);
    }
    const coordinates: Record<string, string> = {};
    let rest = flat;
    for (const [position, dimensionId] of id.entries()) {
      const categoryPosition = Math.floor(rest / strides[position]);
      rest -= categoryPosition * strides[position];
      coordinates[dimensionId] = codes[position][categoryPosition];
    }
    const raw = lookup(input.value, flat);
    cells.push({
      coordinates,
      value: typeof raw === 'number' && Number.isFinite(raw) ? raw : null,
      status:
        typeof input.status === 'string'
          ? input.status
          : lookup(input.status, flat),
    });
  }
  return cells;
}
