import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider, lightTheme } from '..';
import { OnboardingFlow, type OnboardingStep } from '../screens/onboarding/OnboardingFlow';
import { SellerAccountProvider } from '../screens/onboarding/SellerAccountStore';
import { SellerManagementScreen, StoreSettingsScreen } from '../screens/onboarding/StoreSettings';
import {
  MAX_OTP_ATTEMPTS,
  OTP_EXPIRY_SECONDS,
  PROTOTYPE_WRONG_CODE,
  checkOtp,
  isValidMobile,
  issueOtp,
} from '../utils/phoneVerification';

const initialMetrics = {
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
  frame: { x: 0, y: 0, width: 390, height: 844 },
};

function Providers({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <ThemeProvider theme={lightTheme}>
        <SellerAccountProvider>{children}</SellerAccountProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

async function signInAndReachDetails(phone = '9811112222') {
  await render(
    <Providers>
      <OnboardingFlow onExit={jest.fn()} />
    </Providers>,
  );
  await fireEvent.changeText(screen.getByTestId('login-phone'), phone);
  await fireEvent.press(screen.getByTestId('login-continue'));
  await fireEvent.changeText(screen.getByTestId('otp-input'), '123456');
  await fireEvent.press(screen.getByTestId('otp-verify'));
  await fireEvent.press(screen.getByTestId('welcome-next'));
  await fireEvent.press(screen.getByTestId('items-next'));
}

/** Opens "Change number" for the primary number and accepts the confirmation. */
async function openChange() {
  await fireEvent.press(screen.getAllByTestId(/^contact-actions-/)[0]!);
  await fireEvent.press(screen.getByTestId('contact-action-change'));
  await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
}

async function addContact(number: string, code = '135790') {
  await fireEvent.press(screen.getByTestId('contact-add'));
  await fireEvent.changeText(screen.getByTestId('contact-new-number'), number);
  await fireEvent.press(screen.getByTestId('contact-send-code'));
  await fireEvent.changeText(screen.getByTestId('otp-input'), code);
  await fireEvent.press(screen.getByTestId('otp-verify'));
}

async function changeContact(number: string, code: string) {
  await openChange();
  await fireEvent.changeText(screen.getByTestId('contact-new-number'), number);
  await fireEvent.press(screen.getByTestId('contact-send-code'));
  await fireEvent.changeText(screen.getByTestId('otp-input'), code);
  await fireEvent.press(screen.getByTestId('otp-verify'));
}

describe('OTP rules', () => {
  const now = Date.UTC(2026, 11, 1);

  it('accepts a complete code and returns the verified number', () => {
    const result = checkOtp(issueOtp('9811112222', now), '123456', now + 1000);
    expect(result.ok && result.verified.number).toBe('9811112222');
  });

  it('rejects incomplete, incorrect and expired codes', () => {
    const challenge = issueOtp('9811112222', now);
    expect(checkOtp(challenge, '123', now)).toMatchObject({ ok: false, reason: 'incomplete' });
    expect(checkOtp(challenge, PROTOTYPE_WRONG_CODE, now)).toMatchObject({ ok: false, reason: 'incorrect' });
    expect(checkOtp(challenge, '123456', now + OTP_EXPIRY_SECONDS * 1000 + 1)).toMatchObject({ ok: false, reason: 'expired' });
  });

  it('locks a code after too many wrong attempts', () => {
    let challenge = issueOtp('9811112222', now);
    for (let i = 0; i < MAX_OTP_ATTEMPTS; i += 1) {
      const result = checkOtp(challenge, PROTOTYPE_WRONG_CODE, now);
      if (!result.ok) challenge = result.challenge;
    }
    expect(checkOtp(challenge, '123456', now)).toMatchObject({ ok: false, reason: 'tooManyAttempts' });
  });

  it('only accepts Nepali mobile numbers', () => {
    expect(isValidMobile('9811112222')).toBe(true);
    expect(isValidMobile('1234567890')).toBe(false);
    expect(isValidMobile('98111')).toBe(false);
  });
});

describe('Store contact number in onboarding', () => {
  it('defaults to the verified login number', async () => {
    await signInAndReachDetails();
    expect(screen.getByLabelText('Contact number +977 9811112222, verified')).toBeTruthy();
    expect(screen.getByText('Verified')).toBeTruthy();
  });

  it('keeps the previous number when the seller cancels or enters a wrong code', async () => {
    await signInAndReachDetails();
    await changeContact('9800000001', PROTOTYPE_WRONG_CODE);
    expect(screen.getByTestId('otp-error')).toHaveTextContent('Incorrect code. Please try again.');

    // Back out of the code, then out of the number entry.
    await fireEvent.press(screen.getByTestId('onboarding-back'));
    await fireEvent.press(screen.getByTestId('onboarding-back'));
    expect(screen.getByLabelText('Contact number +977 9811112222, verified')).toBeTruthy();
  });

  it('switches to a new number only after its OTP is verified', async () => {
    await signInAndReachDetails();
    await changeContact('9800000001', '654321');
    expect(screen.getByLabelText('Contact number +977 9800000001, verified')).toBeTruthy();
  });

  it('asks for confirmation before changing a verified number', async () => {
    await signInAndReachDetails();
    await fireEvent.press(screen.getByTestId('contact-actions-9811112222'));
    await fireEvent.press(screen.getByTestId('contact-action-change'));
    expect(screen.getByText('Change contact number?')).toBeTruthy();
    expect(screen.getByText(/customers keep seeing \+977 9811112222/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('confirm-dialog-cancel'));
    expect(screen.queryByTestId('contact-change-screen')).toBeNull();
    expect(screen.getByLabelText('Contact number +977 9811112222, verified')).toBeTruthy();

    await openChange();
    expect(screen.getByTestId('contact-change-screen')).toBeTruthy();
  });

  it('validates the new number before sending a code', async () => {
    await signInAndReachDetails();
    await openChange();
    await fireEvent.changeText(screen.getByTestId('contact-new-number'), '1234567890');
    await fireEvent.press(screen.getByTestId('contact-send-code'));
    expect(screen.getByTestId('contact-error')).toHaveTextContent('Enter a valid 10-digit mobile number.');
    await fireEvent.changeText(screen.getByTestId('contact-new-number'), '9811112222');
    await fireEvent.press(screen.getByTestId('contact-send-code'));
    expect(screen.getByTestId('contact-error')).toHaveTextContent('This is already your store contact number.');
  });

  it('requires a verified number after Google sign-in before continuing', async () => {
    await render(
      <Providers>
        <OnboardingFlow onExit={jest.fn()} />
      </Providers>,
    );
    await fireEvent.press(screen.getByTestId('login-google'));
    await fireEvent.press(screen.getByTestId('welcome-next'));
    await fireEvent.press(screen.getByTestId('items-next'));
    expect(screen.getByTestId('details-next').props.accessibilityState).toEqual({ disabled: true });

    await fireEvent.press(screen.getByTestId('contact-number-add'));
    expect(screen.getByText('Add Contact Number')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('contact-new-number'), '9800000001');
    await fireEvent.press(screen.getByTestId('contact-send-code'));
    await fireEvent.changeText(screen.getByTestId('otp-input'), '111111');
    await fireEvent.press(screen.getByTestId('otp-verify'));
    expect(screen.getByTestId('details-next').props.accessibilityState).toEqual({ disabled: false });
  });
});

describe('Store contact number in Store Settings', () => {
  it('changes the store contact through OTP without touching the login number', async () => {
    await render(
      <Providers>
        <StoreSettingsScreen onBack={jest.fn()} />
        <SellerManagementScreen onBack={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByLabelText('Contact number +977 9812345678, verified')).toBeTruthy();
    await changeContact('9700000002', '222222');
    expect(screen.getByLabelText('Contact number +977 9700000002, verified')).toBeTruthy();
    expect(screen.getByTestId('admin-store-contact')).toHaveTextContent(/\+977 9700000002/);
    expect(screen.getByTestId('admin-account-phone')).toHaveTextContent(/\+977 9812345678/);
  });

  it('keeps the verified number when the change is cancelled', async () => {
    await render(
      <Providers>
        <StoreSettingsScreen onBack={jest.fn()} />
      </Providers>,
    );
    await openChange();
    await fireEvent.changeText(screen.getByTestId('contact-new-number'), '9700000002');
    await fireEvent.press(screen.getByTestId('onboarding-back'));
    expect(screen.getByLabelText('Contact number +977 9812345678, verified')).toBeTruthy();
  });

  it('saves profile edits with Continue, which stays disabled until something changes', async () => {
    await render(
      <Providers>
        <StoreSettingsScreen onBack={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByText('Mobile, Computers, +23 others')).toBeTruthy();
    expect(screen.getByTestId('settings-save').props.accessibilityState).toEqual({ disabled: true });
    await fireEvent.changeText(screen.getByTestId('settings-store-name'), 'Hamro Pasal Plus');
    expect(screen.getByText('@hamropasalplus')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('settings-save'));
    expect(screen.getByTestId('settings-save').props.accessibilityState).toEqual({ disabled: true });
  });

  it('shows resend after the countdown and clears the error on resend', async () => {
    jest.useFakeTimers();
    try {
      await render(
        <Providers>
          <StoreSettingsScreen onBack={jest.fn()} />
        </Providers>,
      );
      await changeContact('9700000002', PROTOTYPE_WRONG_CODE);
      expect(screen.getByTestId('otp-error')).toBeTruthy();
      for (let i = 0; i < 31; i += 1) {
        await act(async () => {
          jest.advanceTimersByTime(1000);
        });
      }
      await fireEvent.press(screen.getByTestId('otp-resend'));
      expect(screen.queryByTestId('otp-error')).toBeNull();
      expect(screen.getByText('Resend Code in 30s')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('Multiple store contact numbers', () => {
  async function renderSettings() {
    await render(
      <Providers>
        <StoreSettingsScreen onBack={jest.fn()} />
        <SellerManagementScreen onBack={jest.fn()} />
      </Providers>,
    );
  }

  it('adds a second verified number and lists both, primary first', async () => {
    await renderSettings();
    await addContact('9801112222');
    expect(screen.getByLabelText('Contact number +977 9812345678, verified, primary')).toBeTruthy();
    expect(screen.getByLabelText('Contact number +977 9801112222, verified')).toBeTruthy();
    expect(screen.getByText('All numbers are shown to customers. The primary number is listed first.')).toBeTruthy();
    expect(screen.getByTestId('admin-store-contact-2')).toHaveTextContent(/\+977 9801112222.*Verified/);
    expect(screen.getByTestId('admin-account-phone')).toHaveTextContent(/\+977 9812345678/);
  });

  it('does not add a number until its code is verified', async () => {
    await render(
      <Providers>
        <StoreSettingsScreen onBack={jest.fn()} />
      </Providers>,
    );
    await fireEvent.press(screen.getByTestId('contact-add'));
    expect(screen.getByText('Add Contact Number')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('contact-new-number'), '9801112222');
    await fireEvent.press(screen.getByTestId('contact-send-code'));
    await fireEvent.changeText(screen.getByTestId('otp-input'), PROTOTYPE_WRONG_CODE);
    await fireEvent.press(screen.getByTestId('otp-verify'));
    await fireEvent.press(screen.getByTestId('onboarding-back'));
    await fireEvent.press(screen.getByTestId('onboarding-back'));
    expect(screen.queryByLabelText(/9801112222/)).toBeNull();
  });

  it('rejects a number that is already on the store', async () => {
    await renderSettings();
    await addContact('9801112222');
    await fireEvent.press(screen.getByTestId('contact-add'));
    await fireEvent.changeText(screen.getByTestId('contact-new-number'), '9801112222');
    await fireEvent.press(screen.getByTestId('contact-send-code'));
    expect(screen.getByTestId('contact-error')).toHaveTextContent('This number is already on your store.');
  });

  it('makes another number primary, and removes a secondary number after confirming', async () => {
    await renderSettings();
    await addContact('9801112222');
    await fireEvent.press(screen.getByTestId('contact-actions-9801112222'));
    await fireEvent.press(screen.getByTestId('contact-action-primary'));
    expect(screen.getByLabelText('Contact number +977 9801112222, verified, primary')).toBeTruthy();

    // The primary number has no Remove option.
    await fireEvent.press(screen.getByTestId('contact-actions-9801112222'));
    expect(screen.queryByTestId('contact-action-remove')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Close'));

    await fireEvent.press(screen.getByTestId('contact-actions-9812345678'));
    await fireEvent.press(screen.getByTestId('contact-action-remove'));
    expect(screen.getByText('Remove this number?')).toBeTruthy();
    await fireEvent.press(screen.getAllByTestId('confirm-dialog-confirm').find((n) => n.props.accessibilityLabel === 'Remove')!);
    expect(screen.queryByLabelText(/Contact number \+977 9812345678/)).toBeNull();
    expect(screen.getByLabelText('Contact number +977 9801112222, verified')).toBeTruthy();
    // Removing a store number never touches the login number.
    expect(screen.getByTestId('admin-account-phone')).toHaveTextContent(/\+977 9812345678/);
  });

  it('allows up to three numbers', async () => {
    await renderSettings();
    await addContact('9801112222');
    await addContact('9801113333');
    expect(screen.queryByTestId('contact-add')).toBeNull();
    expect(screen.getByText('You can show up to 3 numbers.')).toBeTruthy();
  });
});

describe('Seller management', () => {
  it('labels the account phone and the store contact separately', async () => {
    await render(
      <Providers>
        <SellerManagementScreen onBack={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByTestId('admin-account-phone')).toHaveTextContent(/Account Phone Number.*\+977 9812345678.*Verified/);
    expect(screen.getByTestId('admin-store-contact')).toHaveTextContent(/Store Contact Number.*\+977 9812345678.*Verified/);
  });
});
