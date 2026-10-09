import { fireEvent, render, screen } from '@testing-library/react-native';

import { DeleteMessageDialog } from '../components/chat/shared/DeleteMessageDialog';

describe('DeleteMessageDialog', () => {
  it('offers both scopes for a message the user may delete for everyone', async () => {
    const onConfirm = jest.fn();
    await render(<DeleteMessageDialog visible canDeleteForEveryone onConfirm={onConfirm} onCancel={jest.fn()} />);

    await fireEvent.press(screen.getByTestId('delete-for-everyone'));
    await fireEvent.press(screen.getByTestId('delete-for-you'));

    expect(onConfirm.mock.calls).toEqual([['for-everyone'], ['for-you']]);
  });

  it('only offers "Delete for you" otherwise', async () => {
    await render(<DeleteMessageDialog visible onConfirm={jest.fn()} onCancel={jest.fn()} />);

    expect(screen.queryByTestId('delete-for-everyone')).toBeNull();
    expect(screen.getByTestId('delete-for-you')).toBeTruthy();
  });

  it('cancels without confirming', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(<DeleteMessageDialog visible canDeleteForEveryone onConfirm={onConfirm} onCancel={onCancel} />);

    await fireEvent.press(screen.getByTestId('delete-cancel'));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
