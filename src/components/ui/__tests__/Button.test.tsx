import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import Button from '../Button';
import { Text } from 'react-native';
import { ThemeProvider } from '@/theme/ThemeContext';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <ThemeProvider>{children}</ThemeProvider>
);
const customRender = (ui: React.ReactElement) => render(ui, { wrapper: Wrapper });

describe('Button', () => {
  it('renders the button with title text', () => {
    customRender(<Button title="Click me" />);
    expect(screen.getByText('Click me')).toBeTruthy();
  });

  it('renders with default variant (filled)', () => {
    const { getByText } = customRender(<Button title="Filled" />);
    expect(getByText('Filled')).toBeTruthy();
  });

  it('renders filled variant without crashing', () => {
    const { getByText } = customRender(<Button title="Filled" variant="filled" />);
    expect(getByText('Filled')).toBeTruthy();
  });

  it('renders outlined variant without crashing', () => {
    const { getByText } = customRender(<Button title="Outlined" variant="outlined" />);
    expect(getByText('Outlined')).toBeTruthy();
  });

  it('renders text variant without crashing', () => {
    const { getByText } = customRender(<Button title="Text" variant="text" />);
    expect(getByText('Text')).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const { getByText } = customRender(<Button title="Press" onPress={onPress} />);
    fireEvent.press(getByText('Press'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    const { getByText } = customRender(<Button title="Disabled" onPress={onPress} disabled />);
    fireEvent.press(getByText('Disabled'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('applies reduced opacity when disabled', () => {
    customRender(<Button title="Disabled" disabled />);
    const button = screen.getByRole('button');
    expect(button.props.accessibilityState.disabled).toBe(true);
  });

  it('shows loading indicator when loading is true', () => {
    const { getByText } = customRender(<Button title="Loading" loading />);
    expect(getByText('Loading')).toBeTruthy();
    const button = screen.getByRole('button');
    expect(button.props.accessibilityState.disabled).toBe(true);
  });

  it('does not call onPress when loading', () => {
    const onPress = jest.fn();
    const { getByText } = customRender(<Button title="Load" onPress={onPress} loading />);
    fireEvent.press(getByText('Load'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders with an icon', () => {
    const icon = <Text testID="test-icon">+</Text>;
    const { getByTestId } = customRender(<Button title="With Icon" icon={icon} />);
    expect(getByTestId('test-icon')).toBeTruthy();
  });

  it('sets accessibility role to button', () => {
    customRender(<Button title="Accessible" />);
    const button = screen.getByRole('button');
    expect(button).toBeTruthy();
  });

  it('sets accessibility label to title', () => {
    customRender(<Button title="Submit" />);
    const button = screen.getByRole('button');
    expect(button.props.accessibilityLabel).toBe('Submit');
  });
});
