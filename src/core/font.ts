/**
 * Maps CSS/Penpot font-weight and font-style strings to standard Figma style names.
 */
export function getFigmaFontCandidates(
  rawFamily?: string,
  rawWeight?: string,
  rawStyle?: string
): Array<{ family: string; style: string }> {
  const family = (rawFamily || 'Inter').trim();
  const weight = String(rawWeight || '400').toLowerCase().trim();
  const isItalic = String(rawStyle || '').toLowerCase().includes('italic');

  const candidates: Array<{ family: string; style: string }> = [];

  const add = (f: string, s: string) => {
    if (!candidates.some(c => c.family === f && c.style === s)) {
      candidates.push({ family: f, style: s });
    }
  };

  // 1. Determine primary Figma style based on weight
  let primaryStyle = 'Regular';
  let alternateStyle: string | null = null;

  switch (weight) {
    case '100':
    case 'thin':
      primaryStyle = isItalic ? 'Thin Italic' : 'Thin';
      break;

    case '200':
    case 'extra-light':
    case 'extralight':
      primaryStyle = isItalic ? 'Extra Light Italic' : 'Extra Light';
      alternateStyle = isItalic ? 'ExtraLight Italic' : 'ExtraLight';
      break;

    case '300':
    case 'light':
      primaryStyle = isItalic ? 'Light Italic' : 'Light';
      break;

    case '500':
    case 'medium':
      primaryStyle = isItalic ? 'Medium Italic' : 'Medium';
      break;

    case '600':
    case 'semi-bold':
    case 'semibold':
      primaryStyle = isItalic ? 'Semi Bold Italic' : 'Semi Bold';
      alternateStyle = isItalic ? 'SemiBold Italic' : 'SemiBold';
      break;

    case '700':
    case 'bold':
      primaryStyle = isItalic ? 'Bold Italic' : 'Bold';
      break;

    case '800':
    case 'extra-bold':
    case 'extrabold':
      primaryStyle = isItalic ? 'Extra Bold Italic' : 'Extra Bold';
      alternateStyle = isItalic ? 'ExtraBold Italic' : 'ExtraBold';
      break;

    case '900':
    case 'black':
      primaryStyle = isItalic ? 'Black Italic' : 'Black';
      break;

    case '400':
    case 'normal':
    case 'regular':
    default:
      primaryStyle = isItalic ? 'Italic' : 'Regular';
      break;
  }

  // Candidate 1: Requested family with primary style
  add(family, primaryStyle);

  // Candidate 2: Alternate spelling (e.g. "SemiBold" instead of "Semi Bold")
  if (alternateStyle) {
    add(family, alternateStyle);
  }

  // Candidate 3: Requested family with Regular/Italic
  add(family, isItalic ? 'Italic' : 'Regular');

  // Candidate 4: Inter with matched weight
  add('Inter', primaryStyle);

  // Candidate 5: Inter Regular (guaranteed in Figma)
  add('Inter', 'Regular');

  return candidates;
}
