/**
 * Generates a voucher/document number with optional FY and shortcode prefixes.
 *
 * Examples:
 *   - Neither:          INV-0001
 *   - FY only:          25-26/INV-0001
 *   - Shortcode only:   HQ/INV-0001
 *   - Both:             25-26/HQ/INV-0001
 */
export function generateDocNumber(
  basePrefix: string,
  count: number,
  options: {
    fyBasedSeries?: boolean;
    shortcodeBasedSeries?: boolean;
    seriesShortcode?: string | null;
    financialYearStart?: number;
    padLength?: number;
  } = {}
): string {
  const { fyBasedSeries, shortcodeBasedSeries, seriesShortcode, financialYearStart = 4, padLength = 4 } = options;
  const parts: string[] = [];

  if (fyBasedSeries) {
    const now = new Date();
    const fyStartMonth = financialYearStart - 1; // 0-indexed (April = 3)
    const startYear = now.getMonth() >= fyStartMonth ? now.getFullYear() : now.getFullYear() - 1;
    parts.push(`${String(startYear).slice(2)}-${String(startYear + 1).slice(2)}`);
  }

  if (shortcodeBasedSeries && seriesShortcode) {
    parts.push(seriesShortcode);
  }

  parts.push(`${basePrefix}${String(count + 1).padStart(padLength, '0')}`);

  return parts.join('/');
}
