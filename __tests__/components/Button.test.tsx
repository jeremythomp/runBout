import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import Button from '@/components/Button';

describe('Button', () => {
  it('renders the title text', () => {
    render(<Button title="Join Event" onPress={() => {}} />);
    expect(screen.getByText('Join Event')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    render(<Button title="Tap Me" onPress={onPress} />);
    fireEvent.press(screen.getByText('Tap Me'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    render(<Button title="Disabled" onPress={onPress} disabled />);
    fireEvent.press(screen.getByText('Disabled'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows "Loading..." text when loading is true', () => {
    render(<Button title="Submit" onPress={() => {}} loading />);
    expect(screen.getByText('Loading...')).toBeTruthy();
    expect(screen.queryByText('Submit')).toBeNull();
  });

  it('does not call onPress when loading is true', () => {
    const onPress = jest.fn();
    render(<Button title="Submit" onPress={onPress} loading />);
    fireEvent.press(screen.getByText('Loading...'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders without crashing for all color variants', () => {
    const colors = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'] as const;
    colors.forEach((color) => {
      const { unmount } = render(<Button title={color} onPress={() => {}} color={color} />);
      expect(screen.getByText(color)).toBeTruthy();
      unmount();
    });
  });

  it('renders without crashing for all variant types', () => {
    const variants = ['solid', 'outline', 'ghost'] as const;
    variants.forEach((variant) => {
      const { unmount } = render(<Button title={variant} onPress={() => {}} variant={variant} />);
      expect(screen.getByText(variant)).toBeTruthy();
      unmount();
    });
  });

  it('renders without crashing for all size options', () => {
    const sizes = ['sm', 'md', 'lg'] as const;
    sizes.forEach((size) => {
      const { unmount } = render(<Button title={size} onPress={() => {}} size={size} />);
      expect(screen.getByText(size)).toBeTruthy();
      unmount();
    });
  });

  it('matches snapshot', () => {
    const tree = render(<Button title="Snapshot Test" onPress={() => {}} />).toJSON();
    expect(tree).toMatchSnapshot();
  });
});
