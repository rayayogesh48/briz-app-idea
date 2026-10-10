import {
  OfferReviewMessage,
  OrderConfirmationMessage,
  OrderRequestMessage,
  OrderStatusMessage,
  PickupInformationMessage,
} from '../components/chat/commerce/messages';
import { OrderReceiptMessage } from '../components/chat/commerce/OrderReceiptMessage';
import { OrderTimelineMessage } from '../components/chat/commerce/OrderTimelineMessage';
import { ProductMessage } from '../components/chat/commerce/ProductMessage';
import { RatingPromptMessage } from '../components/chat/commerce/RatingPromptMessage';
import { FileMessage } from '../components/chat/files/FileMessage';
import { ActionCardMessage } from '../components/chat/interactive/ActionCardMessage';
import { ContactMessage } from '../components/chat/interactive/ContactMessage';
import { EventMessage } from '../components/chat/interactive/EventMessage';
import { LocationMessage } from '../components/chat/interactive/LocationMessage';
import { PaymentMessage } from '../components/chat/interactive/PaymentMessage';
import { PollMessage } from '../components/chat/interactive/PollMessage';
import { AudioFileMessage } from '../components/chat/media/AudioFileMessage';
import { GIFMessage } from '../components/chat/media/GIFMessage';
import { ImageGalleryMessage } from '../components/chat/media/ImageGalleryMessage';
import { ImageMessage } from '../components/chat/media/ImageMessage';
import { StickerMessage } from '../components/chat/media/StickerMessage';
import { VideoMessage } from '../components/chat/media/VideoMessage';
import { VideoNoteMessage } from '../components/chat/media/VideoNoteMessage';
import { VoiceMessage } from '../components/chat/media/VoiceMessage';
import { CallEventMessage } from '../components/chat/system/CallEventMessage';
import { SystemNotice } from '../components/chat/system/SystemNotice';
import { DeletedMessage } from '../components/chat/text/DeletedMessage';
import { ForwardedMessage } from '../components/chat/text/ForwardedMessage';
import { LinkPreviewMessage } from '../components/chat/text/LinkPreviewMessage';
import { RichTextMessage } from '../components/chat/text/RichTextMessage';
import { TextBubble } from '../components/chat/text/TextBubble';
import type { MessageAction, MessageActionHandler } from '../types/actions';
import type { ChatMessage, CommerceActionId } from '../types/messages';
import { assertNever } from '../utils/assertNever';
import type { MoneyFormatter } from '../utils/format';

export interface MessageContentProps {
  message: ChatMessage;
  onAction?: MessageActionHandler;
  formatMoney?: MoneyFormatter;
}

/**
 * Maps a message to its content component and translates component callbacks
 * into typed `MessageAction`s. The `switch` is exhaustive: an unhandled message
 * type fails type-checking, and unknown runtime data throws instead of
 * rendering the wrong bubble.
 */
export function MessageContent({ message, onAction, formatMoney }: MessageContentProps) {
  const messageId = message.id;
  const emit = (action: MessageAction) => onAction?.(action);
  /** Undefined when nobody is listening, so components can disable their controls. */
  const when = <T,>(handler: T): T | undefined => (onAction ? handler : undefined);

  const openLink = when((url: string) => void emit({ type: 'open-link', messageId, url }));
  const openMedia = (index: number) => when(() => void emit({ type: 'open-media', messageId, index }));
  const commerce = (orderId: string) =>
    when((actionId: CommerceActionId) => emit({ type: 'commerce-action', messageId, orderId, actionId }));

  switch (message.type) {
    case 'text':
      return <TextBubble text={message.payload.text} onLinkPress={openLink} />;
    case 'reply':
      // The quoted message is drawn above the bubble by the shell, from `replyTo`.
      return <TextBubble text={message.payload.text} onLinkPress={openLink} emojiOnly={false} />;
    case 'deleted':
      return <DeletedMessage />;
    case 'forwarded':
      return (
        <ForwardedMessage forwardedFrom={message.forwardedFrom} text={message.payload.text} onLinkPress={openLink} />
      );
    case 'link-preview':
      return <LinkPreviewMessage preview={message.payload} onOpenLink={openLink} />;
    case 'rich-text':
      return (
        <RichTextMessage
          segments={message.payload.segments}
          onLinkPress={openLink}
          onMentionPress={when((userId: string) => void emit({ type: 'press-mention', messageId, userId }))}
          onHashtagPress={when((tag: string) => void emit({ type: 'press-hashtag', messageId, tag }))}
        />
      );
    case 'image':
      return <ImageMessage image={message.payload.image} caption={message.payload.caption} onPress={openMedia(0)} />;
    case 'gallery':
      return (
        <ImageGalleryMessage
          images={message.payload.images}
          caption={message.payload.caption}
          onImagePress={when((index: number) => void emit({ type: 'open-media', messageId, index }))}
        />
      );
    case 'video':
      return (
        <VideoMessage
          thumbnail={message.payload.thumbnail}
          durationSeconds={message.payload.durationSeconds}
          caption={message.payload.caption}
          onPress={openMedia(0)}
        />
      );
    case 'video-note':
      return (
        <VideoNoteMessage
          thumbnailUri={message.payload.thumbnailUri}
          durationSeconds={message.payload.durationSeconds}
        />
      );
    case 'voice':
      return <VoiceMessage durationSeconds={message.payload.durationSeconds} waveform={message.payload.waveform} />;
    case 'audio':
      return (
        <AudioFileMessage
          title={message.payload.title}
          artist={message.payload.artist}
          durationSeconds={message.payload.durationSeconds}
        />
      );
    case 'gif':
      return <GIFMessage image={message.payload.image} onPress={openMedia(0)} />;
    case 'sticker':
      return <StickerMessage uri={message.payload.uri} size={message.payload.size} alt={message.payload.alt} />;
    case 'file':
      return <FileMessage file={message.payload} onPress={when(() => void emit({ type: 'open-file', messageId }))} />;
    case 'poll':
      return (
        <PollMessage
          poll={message.payload}
          onVote={when((optionId: string) => void emit({ type: 'poll-vote', messageId, optionId }))}
        />
      );
    case 'location': {
      const { latitude, longitude } = message.payload;
      return (
        <LocationMessage
          location={message.payload}
          onOpenMaps={when(() => emit({ type: 'open-location', messageId, latitude, longitude }))}
        />
      );
    }
    case 'contact':
      return (
        <ContactMessage
          contact={message.payload}
          onAction={when((actionId) => emit({ type: 'contact-action', messageId, actionId }))}
        />
      );
    case 'event':
      return (
        <EventMessage
          event={message.payload}
          onRsvp={when((response) => void emit({ type: 'event-rsvp', messageId, response }))}
        />
      );
    case 'payment':
      return (
        <PaymentMessage
          payment={message.payload}
          formatMoney={formatMoney}
          onAction={when((actionId) => emit({ type: 'payment-action', messageId, actionId }))}
        />
      );
    case 'action-card':
      return (
        <ActionCardMessage
          card={message.payload}
          onAction={when((actionId: string) => emit({ type: 'card-action', messageId, actionId }))}
        />
      );
    case 'order-request':
      return (
        <OrderRequestMessage
          order={message.payload}
          formatMoney={formatMoney}
          onAction={commerce(message.payload.orderId)}
        />
      );
    case 'order-confirmation':
      return (
        <OrderConfirmationMessage
          order={message.payload}
          formatMoney={formatMoney}
          onAction={commerce(message.payload.orderId)}
        />
      );
    case 'offer-review':
      return (
        <OfferReviewMessage
          offer={message.payload}
          formatMoney={formatMoney}
          onAction={commerce(message.payload.orderId)}
        />
      );
    case 'pickup-information':
      return (
        <PickupInformationMessage
          pickup={message.payload}
          formatMoney={formatMoney}
          onAction={commerce(message.payload.orderId)}
        />
      );
    case 'order-status':
      return (
        <OrderStatusMessage
          status={message.payload}
          formatMoney={formatMoney}
          onAction={commerce(message.payload.orderId)}
        />
      );
    case 'order-timeline':
      return <OrderTimelineMessage timeline={message.payload} onAction={commerce(message.payload.orderId)} />;
    case 'product':
      return (
        <ProductMessage
          product={message.payload}
          formatMoney={formatMoney}
          onAction={when((actionId: string) => emit({ type: 'card-action', messageId, actionId }))}
        />
      );
    case 'order-receipt':
      return (
        <OrderReceiptMessage
          receipt={message.payload}
          formatMoney={formatMoney}
          onAction={when((actionId: string) => emit({ type: 'card-action', messageId, actionId }))}
        />
      );
    case 'rating-prompt':
      return (
        <RatingPromptMessage
          prompt={message.payload}
          onSubmit={when((rating: number, tags: string[], feedback?: string) =>
            void emit({ type: 'rating-submit', messageId, orderId: message.payload.orderId, rating, tags, feedback }),
          )}
        />
      );
    case 'call-event':
      return (
        <CallEventMessage
          call={message.payload}
          direction={message.direction}
          createdAt={message.createdAt}
          onCallBack={
            message.payload.outcome === 'completed'
              ? undefined
              : when(() => void emit({ type: 'call-back', messageId }))
          }
        />
      );
    case 'system-notice':
      return <SystemNotice text={message.payload.text} tone={message.payload.tone} icon={message.payload.icon} />;
    default:
      return assertNever(message, 'message type');
  }
}
