import type { FilePayload } from '../../../types/messages';
import { FileMessage, type FileMessageProps } from './FileMessage';

/** Props for a kind-specific file component: `FilePayload` without `kind`. */
export interface FileVariantProps extends Omit<FileMessageProps, 'file'> {
  file: Omit<FilePayload, 'kind'>;
}

export function PDFMessage({ file, ...rest }: FileVariantProps) {
  return <FileMessage {...rest} file={{ ...file, kind: 'pdf' }} />;
}

export function DocumentMessage({ file, ...rest }: FileVariantProps) {
  return <FileMessage {...rest} file={{ ...file, kind: 'document' }} />;
}

export function SpreadsheetMessage({ file, ...rest }: FileVariantProps) {
  return <FileMessage {...rest} file={{ ...file, kind: 'spreadsheet' }} />;
}

export function GenericFileMessage({ file, ...rest }: FileVariantProps) {
  return <FileMessage {...rest} file={{ ...file, kind: 'generic' }} />;
}
