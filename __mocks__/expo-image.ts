import React from 'react';
import { View } from 'react-native';

export const Image = ({ testID, ...props }: { testID?: string; [key: string]: unknown }) =>
  React.createElement(View, { testID, ...props });

export default Image;
