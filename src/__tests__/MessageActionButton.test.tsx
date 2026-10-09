import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { MessageActionButton } from '../components/chat/primitives/MessageActionButton';

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('MessageActionButton', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('ignores repeat presses while an async action is pending', async () => {
    const pending = deferred();
    const onPress = jest.fn(() => pending.promise);
    await render(<MessageActionButton label="Accept" onPress={onPress} testID="button" />);

    await fireEvent.press(screen.getByTestId('button'));
    await fireEvent.press(screen.getByTestId('button'));
    await fireEvent.press(screen.getByTestId('button'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('button')).toBeBusy();

    await act(async () => pending.resolve());
    expect(screen.getByTestId('button')).not.toBeBusy();
  });

  it('accepts a new press once the previous action has settled', async () => {
    const first = deferred();
    const onPress = jest.fn(() => first.promise);
    await render(<MessageActionButton label="Accept" onPress={onPress} testID="button" />);

    await fireEvent.press(screen.getByTestId('button'));
    await act(async () => first.resolve());
    await act(async () => jest.runOnlyPendingTimers());
    await fireEvent.press(screen.getByTestId('button'));

    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('shows a retry label when the action rejects', async () => {
    const failing = deferred();
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(<MessageActionButton label="Pay now" onPress={() => failing.promise} testID="button" />);

    await fireEvent.press(screen.getByTestId('button'));
    await act(async () => failing.reject(new Error('declined')));

    expect(screen.getByText('Try again')).toBeTruthy();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('does not call the handler when disabled', async () => {
    const onPress = jest.fn();
    await render(<MessageActionButton label="Accept" onPress={onPress} disabled testID="button" />);

    await fireEvent.press(screen.getByTestId('button'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('treats synchronous handlers as instant, with no loading state', async () => {
    const onPress = jest.fn();
    await render(<MessageActionButton label="Open" onPress={onPress} testID="button" />);

    await fireEvent.press(screen.getByTestId('button'));
    await fireEvent.press(screen.getByTestId('button'));

    expect(onPress).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('button')).not.toBeBusy();
  });
});
