import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { MessageComposer } from '../components/chat/composer/MessageComposer';

const noop = () => undefined;

describe('MessageComposer', () => {
  it('shows the microphone while empty and send once there is text', async () => {
    const view = await render(<MessageComposer value="" onChangeText={noop} onSubmit={noop} onSendVoice={noop} />);
    expect(screen.getByTestId('composer-mic')).toBeTruthy();
    expect(screen.queryByTestId('composer-send')).toBeNull();

    await view.rerender(<MessageComposer value="Hello" onChangeText={noop} onSubmit={noop} onSendVoice={noop} />);
    expect(screen.getByTestId('composer-send')).toBeTruthy();
    expect(screen.queryByTestId('composer-mic')).toBeNull();
  });

  it('falls back to a disabled send button when voice is not supported', async () => {
    await render(<MessageComposer value="  " onChangeText={noop} onSubmit={noop} />);
    expect(screen.getByTestId('composer-send')).toBeDisabled();
    expect(screen.queryByTestId('composer-attach')).toBeNull();
  });

  it('reports the chosen attachment option', async () => {
    const onAttach = jest.fn();
    await render(<MessageComposer value="" onChangeText={noop} onSubmit={noop} onAttach={onAttach} />);

    await fireEvent.press(screen.getByTestId('composer-attach'));
    await fireEvent.press(screen.getByTestId('attachment-option-location'));

    expect(onAttach).toHaveBeenCalledWith('location');
  });

  it('only lists the requested attachment options', async () => {
    await render(
      <MessageComposer
        value=""
        onChangeText={noop}
        onSubmit={noop}
        onAttach={noop}
        attachmentOptions={['photos', 'document']}
      />,
    );
    await fireEvent.press(screen.getByTestId('composer-attach'));

    expect(screen.getByTestId('attachment-option-photos')).toBeTruthy();
    expect(screen.queryByTestId('attachment-option-poll')).toBeNull();
  });

  it('hides attach and voice while editing', async () => {
    await render(
      <MessageComposer value="" onChangeText={noop} onSubmit={noop} onAttach={noop} onSendVoice={noop} isEditing />,
    );
    expect(screen.queryByTestId('composer-attach')).toBeNull();
    expect(screen.queryByTestId('composer-mic')).toBeNull();
    expect(screen.getByLabelText('Save changes')).toBeTruthy();
  });

  describe('voice recording', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('sends the elapsed duration', async () => {
      const onSendVoice = jest.fn();
      await render(<MessageComposer value="" onChangeText={noop} onSubmit={noop} onSendVoice={onSendVoice} />);

      await fireEvent.press(screen.getByTestId('composer-mic'));
      await act(async () => jest.advanceTimersByTime(4000));
      await fireEvent.press(screen.getByTestId('composer-voice-send'));

      expect(onSendVoice).toHaveBeenCalledWith({ durationSeconds: 4 });
      expect(screen.getByTestId('composer-mic')).toBeTruthy();
    });

    it('discards a cancelled recording', async () => {
      const onSendVoice = jest.fn();
      await render(<MessageComposer value="" onChangeText={noop} onSubmit={noop} onSendVoice={onSendVoice} />);

      await fireEvent.press(screen.getByTestId('composer-mic'));
      await fireEvent.press(screen.getByTestId('composer-voice-cancel'));

      expect(onSendVoice).not.toHaveBeenCalled();
      expect(screen.getByTestId('composer-mic')).toBeTruthy();
    });
  });
});
