import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import TextInput from '../TextInput';
import { ThemeProvider } from '@/theme/ThemeContext';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <ThemeProvider>{children}</ThemeProvider>
);
const customRender = (ui: React.ReactElement) => render(ui, { wrapper: Wrapper });

describe('TextInput', () => {
  it('renders with placeholder text', () => {
    const { getByPlaceholderText } = customRender(
      <TextInput value="" onChangeText={jest.fn()} placeholder="Enter name" />
    );
    expect(getByPlaceholderText('Enter name')).toBeTruthy();
  });

  it('renders with a label', () => {
    const { getByText } = customRender(
      <TextInput value="" onChangeText={jest.fn()} label="Task Name" />
    );
    expect(getByText('Task Name')).toBeTruthy();
  });

  it('renders the current value', () => {
    const { getByDisplayValue } = customRender(
      <TextInput value="Hello" onChangeText={jest.fn()} />
    );
    expect(getByDisplayValue('Hello')).toBeTruthy();
  });

  it('calls onChangeText when text changes', () => {
    const onChangeText = jest.fn();
    const { getByPlaceholderText } = customRender(
      <TextInput value="" onChangeText={onChangeText} placeholder="Type here" />
    );
    fireEvent.changeText(getByPlaceholderText('Type here'), 'New text');
    expect(onChangeText).toHaveBeenCalledWith('New text');
  });

  it('calls onChangeText for each keystroke', () => {
    const onChangeText = jest.fn();
    const { getByDisplayValue } = customRender(
      <TextInput value="Hi" onChangeText={onChangeText} />
    );
    fireEvent.changeText(getByDisplayValue('Hi'), 'Hi!');
    expect(onChangeText).toHaveBeenCalledWith('Hi!');
  });

  it('displays error message when error prop is set', () => {
    const { getByText } = customRender(
      <TextInput value="" onChangeText={jest.fn()} error="This field is required" />
    );
    expect(getByText('This field is required')).toBeTruthy();
  });

  it('does not show error when error prop is not set', () => {
    const { queryByText } = customRender(
      <TextInput value="" onChangeText={jest.fn()} />
    );
    expect(queryByText('This field is required')).toBeNull();
  });

  it('renders disabled state without crashing', () => {
    const { getByPlaceholderText } = customRender(
      <TextInput value="" onChangeText={jest.fn()} disabled placeholder="Can't edit" />
    );
    const input = getByPlaceholderText("Can't edit");
    expect(input.props.editable).toBe(false);
  });

  it('sets accessibility label from label prop', () => {
    const { getByLabelText } = customRender(
      <TextInput value="" onChangeText={jest.fn()} label="Email" />
    );
    expect(getByLabelText('Email')).toBeTruthy();
  });

  it('sets accessibility state when disabled', () => {
    customRender(<TextInput value="" onChangeText={jest.fn()} disabled />);
    const input = screen.getByLabelText('Text input');
    expect(input.props.accessibilityState.disabled).toBe(true);
  });
});
