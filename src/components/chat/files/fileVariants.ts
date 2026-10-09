import { File, FileSpreadsheet, FileText, FileType, type LucideIcon } from 'lucide-react-native';

import type { Tone } from '../../../theme/theme';
import type { FileKind } from '../../../types/messages';

export interface FileVariant {
  icon: LucideIcon;
  tone: Tone;
  /** Human name of the file type, for screen readers. */
  typeLabel: string;
}

/** Per-kind visuals. The layout itself lives once in `FileMessage`. */
export const FILE_VARIANTS: Record<FileKind, FileVariant> = {
  pdf: { icon: FileType, tone: 'danger', typeLabel: 'PDF document' },
  document: { icon: FileText, tone: 'primary', typeLabel: 'Document' },
  spreadsheet: { icon: FileSpreadsheet, tone: 'success', typeLabel: 'Spreadsheet' },
  generic: { icon: File, tone: 'neutral', typeLabel: 'File' },
};
