import React from 'react';
import AppSnackbar from '../components/ui/AppSnackbar';

export const toastConfig = {
  success: ({ text1, text2, props }) => (
    <AppSnackbar
      type="success"
      text1={text1}
      text2={text2}
      actionText={props?.actionText}
      onAction={props?.onAction}
    />
  ),
  error: ({ text1, text2, props }) => (
    <AppSnackbar
      type="error"
      text1={text1}
      text2={text2}
      actionText={props?.actionText}
      onAction={props?.onAction}
    />
  ),
  warning: ({ text1, text2, props }) => (
    <AppSnackbar
      type="warning"
      text1={text1}
      text2={text2}
      actionText={props?.actionText}
      onAction={props?.onAction}
    />
  ),
  info: ({ text1, text2, props }) => (
    <AppSnackbar
      type="info"
      text1={text1}
      text2={text2}
      actionText={props?.actionText}
      onAction={props?.onAction}
    />
  ),
};
