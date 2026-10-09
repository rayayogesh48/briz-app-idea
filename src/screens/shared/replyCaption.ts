import type { ReplyCaptionFormatter } from '../..';
import { ME } from '../../mocks/fixtures';

/** Demo wording: the signed-in user is the seller, so quotes of their messages read "replied to you". */
export const demoReplyCaption: ReplyCaptionFormatter = ({ direction, replierName, originalSenderName }) => {
  const quotedSelf = originalSenderName === ME.name;
  if (direction === 'outgoing') return quotedSelf ? 'You replied to yourself' : `You replied to ${originalSenderName}`;
  const replier = replierName ?? 'Someone';
  return quotedSelf ? `${replier} replied to you` : `${replier} replied to ${originalSenderName}`;
};
