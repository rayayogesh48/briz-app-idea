import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider, lightTheme } from '..';
import { LocationProvider } from '../location/LocationProvider';
import { HomeScreen } from '../screens/HomeScreen';
import { OnboardingFlow, type OnboardingStep } from '../screens/onboarding/OnboardingFlow';
import { SellerAccountProvider } from '../screens/onboarding/SellerAccountStore';

const initialMetrics = {
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
  frame: { x: 0, y: 0, width: 390, height: 844 },
};

async function renderFlow(initialStep?: OnboardingStep) {
  const onExit = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <ThemeProvider theme={lightTheme}>
        <SellerAccountProvider>
          <OnboardingFlow onExit={onExit} initialStep={initialStep} />
        </SellerAccountProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return onExit;
}

describe('Seller onboarding flow', () => {
  it('opens from the Prototypes card on the home page', async () => {
    const onOpenOnboarding = jest.fn();
    await render(
      <SafeAreaProvider initialMetrics={initialMetrics}>
        <ThemeProvider theme={lightTheme}>
          <LocationProvider>
            <HomeScreen onOpenChatModule={jest.fn()} onOpenOnboarding={onOpenOnboarding} />
          </LocationProvider>
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    await fireEvent.press(screen.getByTestId('exploration-onboarding'));
    expect(onOpenOnboarding).toHaveBeenCalledWith('flow');
  });

  it('walks from login to the review screen and back home', async () => {
    const onExit = await renderFlow();

    expect(screen.getByText("Let's Get Started")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('login-phone'), '98-1111 2222');
    await fireEvent.press(screen.getByTestId('login-continue'));

    expect(screen.getByText('OTP Verification')).toBeTruthy();
    expect(screen.getByText(/\+977 9811112222/)).toBeTruthy();
    expect(screen.getByText('Resend Code in 30s')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('otp-input'), '123456');
    await fireEvent.press(screen.getByTestId('otp-verify'));

    expect(screen.getByText('Welcome to Briz')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('welcome-category'));
    await fireEvent.press(screen.getByText('Electronics'));
    expect(screen.getByLabelText('Store Category: Electronics')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('welcome-next'));

    expect(screen.getByText('What items do you sell?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('chip-Laptops'));
    expect(screen.getByTestId('chip-Laptops').props.accessibilityState).toEqual({ selected: true });
    await fireEvent.press(screen.getByTestId('items-next'));

    expect(screen.getByText('Add Your Store Details')).toBeTruthy();
    expect(screen.getByTestId('delivery-online').props.accessibilityState).toEqual({ selected: true });
    await fireEvent.press(screen.getByTestId('delivery-both'));
    expect(screen.getByTestId('delivery-both').props.accessibilityState).toEqual({ selected: true });
    await fireEvent.press(screen.getByTestId('details-next'));

    expect(screen.getByText('Verify your Business')).toBeTruthy();
    expect(screen.getByTestId('verify-continue').props.accessibilityState).toEqual({ disabled: true });
    await fireEvent.press(screen.getByTestId('upload-registration'));
    await fireEvent.press(screen.getByTestId('upload-panVat'));
    expect(screen.getByTestId('verify-continue').props.accessibilityState).toEqual({ disabled: false });
    await fireEvent.press(screen.getByTestId('verify-continue'));

    expect(screen.getByText('Review Terms of Use & Privacy Policy')).toBeTruthy();
    expect(screen.getByTestId('terms-submit').props.accessibilityState).toEqual({ disabled: true });
    await fireEvent.press(screen.getByTestId('terms-agree'));
    await fireEvent.press(screen.getByTestId('terms-submit'));

    expect(screen.getByText('Your store is under review')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('review-dashboard'));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('goes back a step, and leaves from the first screen', async () => {
    const onExit = await renderFlow('otp');
    await fireEvent.press(screen.getByTestId('onboarding-back'));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('skips the code with social sign-in, and previews the terms from the login links', async () => {
    await renderFlow();
    await fireEvent.press(screen.getByText('Terms of Use'));
    expect(screen.getByText('Review Terms of Use & Privacy Policy')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('terms-tab-privacy'));
    expect(screen.getByText('2. HOW WE USE IT')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('onboarding-back'));

    await fireEvent.press(screen.getByTestId('login-google'));
    expect(screen.getByText('Welcome to Briz')).toBeTruthy();
  });

  it('adds an item that is not in the suggestions', async () => {
    await renderFlow('items');
    await fireEvent.changeText(screen.getByTestId('items-search'), 'Drones');
    await fireEvent.press(screen.getByText('+ Add “Drones”'));
    expect(screen.getByTestId('chip-Drones').props.accessibilityState).toEqual({ selected: true });
  });
});
