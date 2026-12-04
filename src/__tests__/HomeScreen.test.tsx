import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider, lightTheme } from '..';
import { LocationProvider } from '../location/LocationProvider';
import { searchLocations } from '../mocks/locations';
import { HomeScreen } from '../screens/HomeScreen';

const initialMetrics = {
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
  frame: { x: 0, y: 0, width: 390, height: 844 },
};

async function renderHome(onOpenChatModule = jest.fn()) {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <ThemeProvider theme={lightTheme}>
        <LocationProvider>
          <HomeScreen onOpenChatModule={onOpenChatModule} />
        </LocationProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return onOpenChatModule;
}

describe('HomeScreen', () => {
  it('shows the home sections from the design', async () => {
    await renderHome();
    expect(screen.getByText('Hi, Ram 👋')).toBeTruthy();
    expect(screen.getByText('Popular Categories')).toBeTruthy();
    expect(screen.getByText('Recently Viewed')).toBeTruthy();
    expect(screen.getByText('Help the App Grow')).toBeTruthy();
  });

  it('leads to the chat module from the Chats tab, the prototype card and its shortcuts', async () => {
    const onOpenChatModule = await renderHome();

    await fireEvent.press(screen.getByTestId('home-tab-chats'));
    await fireEvent.press(screen.getByTestId('exploration-chat'));
    await fireEvent.press(screen.getByTestId('chat-shortcut-playground'));

    expect(onOpenChatModule.mock.calls.map(([entry]) => entry)).toEqual(['chats', 'states', 'playground']);
  });

});

describe('location switch', () => {
  it('shows “Shopping from” and the selected place in the app bar', async () => {
    await renderHome();
    expect(screen.getByText('Shopping from')).toBeTruthy();
    expect(screen.getByTestId('location-selector-address')).toHaveTextContent('Patan, Lalitpur');
    expect(screen.getByText('Nearby in Lalitpur')).toBeTruthy();
    expect(screen.getByText('Patan Electronics')).toBeTruthy();
  });

  it('opens the picker and updates the app bar and nearby content on selection', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-selector'));
    expect(screen.getByText('Choose your location')).toBeTruthy();
    expect(screen.getByText('Saved addresses')).toBeTruthy();
    expect(screen.getByText('Nearby locations')).toBeTruthy();
    expect(screen.getByText('Recent locations')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('location-saved-work'));

    // The title is fixed; only the place underneath changes.
    expect(screen.getByText('Shopping from')).toBeTruthy();
    expect(screen.getByTestId('location-selector-address')).toHaveTextContent('New Baneshwor, Kathmandu');
    expect(screen.getByText('Nearby in Kathmandu')).toBeTruthy();
    expect(screen.getByText('Downtown Electronics Store')).toBeTruthy();
    expect(screen.queryByText('Patan Electronics')).toBeNull();
  });

  it('filters mock locations, shows locality and city for the choice, and handles no results', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-selector'));

    await fireEvent.changeText(screen.getByTestId('location-search'), 'Biratnagar');
    expect(screen.getByTestId('location-searching')).toBeTruthy();
    expect(await screen.findByTestId('location-no-results')).toBeTruthy();
    expect(screen.getByTestId('location-search')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('location-search'), 'thamel');
    await fireEvent.press(await screen.findByTestId('location-result-thamel'));
    expect(screen.getByTestId('location-selector-address')).toHaveTextContent('Thamel, Kathmandu');
  });

  it('previews the denied and unavailable states without blocking manual choice', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-preview-open'));
    await fireEvent.press(screen.getByTestId('location-preview-permission-denied'));
    expect(screen.getByText('Location access is off')).toBeTruthy();

    await fireEvent.press(screen.getByText('Choose location'));
    expect(screen.getByTestId('location-use-current')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('location-picker-close'));
    await fireEvent.press(screen.getByTestId('location-preview-open'));
    await fireEvent.press(screen.getByTestId('location-preview-location-unavailable'));
    expect(screen.getByText('Try again')).toBeTruthy();
    expect(screen.getByText('Search location')).toBeTruthy();
  });

  it('keeps a long address on one line in the app bar', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-preview-open'));
    await fireEvent.press(screen.getByTestId('location-preview-long-address'));
    expect(screen.getByTestId('location-selector-address').props.numberOfLines).toBe(1);
  });

  it('keeps the picker open and explains when a place is outside the service area', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-selector'));
    await fireEvent.changeText(screen.getByTestId('location-search'), 'Pokhara');
    await fireEvent.press(await screen.findByTestId('location-result-pokhara-lakeside'));

    expect(screen.getByTestId('location-notice')).toBeTruthy();
    expect(screen.getByTestId('location-picker')).toBeTruthy();
    expect(screen.getByTestId('location-selector-address')).toHaveTextContent('Patan, Lalitpur');
  });

  it('sets a place on the map and uses it once without saving', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-selector'));
    await fireEvent.press(screen.getByTestId('location-set-on-map'));
    expect(screen.getByText('Help us find you easily')).toBeTruthy();
    expect(screen.getByTestId('location-map-address')).toHaveTextContent('Euro School, Bagdol, Lalitpur');

    // Moving the pin lands on the next spot.
    await fireEvent.press(screen.getByTestId('location-map'));
    expect(screen.getByTestId('location-map-address')).toHaveTextContent(
      'Sundhara Saathi Sewa Office, Bagdol Road, Bagdol, Lalitpur',
    );

    await fireEvent.press(screen.getByTestId('location-map-use-once'));
    expect(screen.getByTestId('location-selector-address')).toHaveTextContent('Bagdol, Lalitpur');

    await fireEvent.press(screen.getByTestId('location-selector'));
    expect(screen.queryByText('Sundhara Saathi Sewa Office, Bagdol Road, Bagdol, Lalitpur')).toBeTruthy();
    expect(screen.queryByTestId('address-save')).toBeNull();
  });

  it('adds a new address through the map and details steps, then lists it as saved', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-selector'));
    await fireEvent.press(screen.getByTestId('location-add-address'));
    await fireEvent.press(screen.getByTestId('location-map-save'));

    expect(screen.getByText('Address details')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('address-kind-other'));
    // "Other" needs a name before it can be saved.
    expect(screen.getByTestId('address-save')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('address-name'), 'Gym');
    await fireEvent.changeText(screen.getByTestId('address-unit'), '2nd floor');
    await fireEvent.press(screen.getByTestId('address-save'));

    expect(screen.getByTestId('location-selector-address')).toHaveTextContent('Bagdol, Lalitpur');
    await fireEvent.press(screen.getByTestId('location-selector'));
    expect(screen.getByText('Gym')).toBeTruthy();
    expect(screen.getByText('2nd floor')).toBeTruthy();
  });

  it('warns when the pin is far from the current location', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-preview-open'));
    await fireEvent.press(screen.getByTestId('location-preview-map-far-away'));
    expect(screen.getByTestId('location-map-far')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('location-map-recenter'));
    expect(screen.queryByTestId('location-map-far')).toBeNull();
  });

  it('deletes a saved address from its menu', async () => {
    await renderHome();
    await fireEvent.press(screen.getByTestId('location-selector'));
    await fireEvent.press(screen.getByTestId('location-saved-work-menu'));
    await fireEvent.press(screen.getByText('Delete address'));
    expect(screen.queryByTestId('location-saved-work')).toBeNull();
    expect(screen.getByTestId('location-saved-home')).toBeTruthy();
  });

  it('switches the app bar style from the preview control', async () => {
    await renderHome();
    const background = () => StyleSheet.flatten(screen.getByTestId('home-app-bar').props.style).backgroundColor;
    expect(background()).toBe(lightTheme.colors.surface);

    for (const [style, expected] of [
      ['filled', lightTheme.colors.accentPrimary],
      ['tinted', lightTheme.colors.accentPrimaryContainer],
      ['transparent', lightTheme.colors.surfaceDim],
      ['blended', lightTheme.colors.accentPrimary],
      ['contained', lightTheme.colors.surface],
    ] as const) {
      await fireEvent.press(screen.getByTestId('location-preview-open'));
      await fireEvent.press(screen.getByTestId(`app-bar-style-${style}`));
      expect(background()).toBe(expected);
      // The switch keeps working in every style.
      expect(screen.getByText('Shopping from')).toBeTruthy();
    }
  });

  it('previews each headline alternative on the blended header', async () => {
    await renderHome();
    for (const [id, text] of [
      ['looking-for', 'Hi Ram, what are you looking for?'],
      ['find-it-near', 'Find it near you, Ram'],
      ['need-today', 'What do you need today?'],
      ['need-today-name', 'What do you need today, Ram?'],
    ] as const) {
      await fireEvent.press(screen.getByTestId('location-preview-open'));
      await fireEvent.press(screen.getByTestId(`headline-${id}`));
      expect(screen.getByTestId('home-headline')).toHaveTextContent(text);
    }
  });

  it('searches label, locality and address', () => {
    expect(searchLocations('patan').map((location) => location.id)).toEqual(
      expect.arrayContaining(['home', 'patan-dhoka', 'home-long']),
    );
    expect(searchLocations('  ')).toEqual([]);
  });
});
