import React from 'react';
import { Text, TouchableOpacity, TouchableOpacityProps } from 'react-native';

interface ButtonProps extends Omit<TouchableOpacityProps, 'onPress'> {
  title: string;
  onPress: () => void;
  color?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark';
  variant?: 'solid' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  textClassName?: string;
  className?: string;
}

const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  color = 'primary',
  variant = 'solid',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  textClassName = '', className ='',
  ...rest
}) => {
  // Base button styles
  const baseStyles = 'rounded-lg items-center justify-center active:scale-95';
  
  // Size styles
  const sizeStyles = {
    sm: 'px-3 py-2',
    md: 'px-4 py-3',
    lg: 'px-6 py-4',
  };
  
  // Color styles for different variants
  const colorStyles = {
    solid: {
      primary: 'bg-[#00B0FF] active:bg-[#0088CC]',
      secondary: 'bg-gray-500 active:bg-gray-600',
      success: 'bg-green-500 active:bg-green-600',
      danger: 'bg-red-500 active:bg-red-600',
      warning: 'bg-yellow-500 active:bg-yellow-600',
      info: 'bg-cyan-500 active:bg-cyan-600',
      light: 'bg-gray-100 active:bg-gray-200',
      dark: 'bg-gray-800 active:bg-gray-900',
    },
    outline: {
      primary: 'border-2 border-[#00B0FF] bg-transparent active:bg-[#00B0FF]/10',
      secondary: 'border-2 border-gray-500 bg-transparent active:bg-gray-50',
      success: 'border-2 border-green-500 bg-transparent active:bg-green-50',
      danger: 'border-2 border-red-500 bg-transparent active:bg-red-50',
      warning: 'border-2 border-yellow-500 bg-transparent active:bg-yellow-50',
      info: 'border-2 border-cyan-500 bg-transparent active:bg-cyan-50',
      light: 'border-2 border-gray-300 bg-transparent active:bg-gray-50',
      dark: 'border-2 border-gray-800 bg-transparent active:bg-gray-100',
    },
    ghost: {
      primary: 'bg-transparent active:bg-[#00B0FF]/10',
      secondary: 'bg-transparent active:bg-gray-50',
      success: 'bg-transparent active:bg-green-50',
      danger: 'bg-transparent active:bg-red-50',
      warning: 'bg-transparent active:bg-yellow-50',
      info: 'bg-transparent active:bg-cyan-50',
      light: 'bg-transparent active:bg-gray-50',
      dark: 'bg-transparent active:bg-gray-100',
    },
  };
  
  // Text color styles for different variants
  const textColorStyles = {
    solid: {
      primary: 'text-white',
      secondary: 'text-white',
      success: 'text-white',
      danger: 'text-white',
      warning: 'text-white',
      info: 'text-white',
      light: 'text-gray-800',
      dark: 'text-white',
    },
    outline: {
      primary: 'text-[#00B0FF]',
      secondary: 'text-gray-500',
      success: 'text-green-500',
      danger: 'text-red-500',
      warning: 'text-yellow-600',
      info: 'text-cyan-500',
      light: 'text-gray-600',
      dark: 'text-gray-800',
    },
    ghost: {
      primary: 'text-[#00B0FF]',
      secondary: 'text-gray-500',
      success: 'text-green-500',
      danger: 'text-red-500',
      warning: 'text-yellow-600',
      info: 'text-cyan-500',
      light: 'text-gray-600',
      dark: 'text-gray-800',
    },
  };
  
  // Text size styles
  const textSizeStyles = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  };
  
  // Disabled styles
  const disabledStyles = disabled || loading ? 'opacity-50' : '';
  
  // Full width styles
  const widthStyles = fullWidth ? 'w-full' : '';
  
  // Combine all styles
  const buttonStyles = [
    baseStyles,
    sizeStyles[size],
    colorStyles[variant][color],
    disabledStyles,
    widthStyles,
    className,
  ].join(' ');
  
  const textStyles = [
    'font-semibold',
    textColorStyles[variant][color],
    textSizeStyles[size],
    textClassName,
  ].join(' ');
  
  const handlePress = () => {
    if (!disabled && !loading) {
      onPress();
    }
  };
  
  return (
    <TouchableOpacity
      className={buttonStyles}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      {...rest}
    >
      <Text className={textStyles}>
        {loading ? 'Loading...' : title}
      </Text>
    </TouchableOpacity>
  );
};

export default Button;