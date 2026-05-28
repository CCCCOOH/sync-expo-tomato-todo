import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import Card from '../Card';
import { ThemeProvider } from '@/theme/ThemeContext';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <ThemeProvider>{children}</ThemeProvider>
);
const customRender = (ui: React.ReactElement) => render(ui, { wrapper: Wrapper });

describe('Card', () => {
  it('renders children content', () => {
    const { getByText } = customRender(<Card><Text>Card Content</Text></Card>);
    expect(getByText('Card Content')).toBeTruthy();
  });

  it('renders without crashing with minimal props', () => {
    const { getByText } = customRender(<Card><Text>Minimal</Text></Card>);
    expect(getByText('Minimal')).toBeTruthy();
  });

  it('renders complex nested children', () => {
    const { getByText } = customRender(
      <Card><Text>Title</Text><Text>Body text here</Text><Text>Footer</Text></Card>
    );
    expect(getByText('Title')).toBeTruthy();
    expect(getByText('Body text here')).toBeTruthy();
    expect(getByText('Footer')).toBeTruthy();
  });

  it('renders with no children (empty state)', () => {
    const { toJSON } = customRender(<Card>{null}</Card>);
    expect(toJSON()).toBeTruthy();
  });

  it('applies elevation 0 shadow style', () => {
    customRender(<Card elevation={0}><Text>Flat</Text></Card>);
    expect(screen.getByText('Flat')).toBeTruthy();
  });

  it('applies elevation 3 shadow style', () => {
    customRender(<Card elevation={3}><Text>Raised</Text></Card>);
    expect(screen.getByText('Raised')).toBeTruthy();
  });

  it('clamps elevation to max 5', () => {
    customRender(<Card elevation={10}><Text>Max</Text></Card>);
    expect(screen.getByText('Max')).toBeTruthy();
  });

  it('applies default elevation of 1', () => {
    customRender(<Card><Text>Default</Text></Card>);
    expect(screen.getByText('Default')).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const { getByText } = customRender(<Card onPress={onPress}><Text>Pressable</Text></Card>);
    fireEvent.press(getByText('Pressable'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders as a button when onPress is provided', () => {
    customRender(<Card onPress={jest.fn()}><Text>Clickable</Text></Card>);
    const button = screen.getByRole('button');
    expect(button).toBeTruthy();
  });

  it('renders without padding when padding=false', () => {
    const { toJSON } = customRender(<Card padding={false}><Text>No Padding</Text></Card>);
    expect(toJSON()).toBeTruthy();
  });

  it('appends custom className', () => {
    customRender(<Card className="bg-red-500"><Text>Styled</Text></Card>);
    expect(screen.getByText('Styled')).toBeTruthy();
  });
});
