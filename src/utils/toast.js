import Toast from 'react-native-toast-message';

export const showSuccess = (text1, text2, options = {}) => {
  Toast.show({
    type: 'success',
    text1,
    text2,
    position: 'top',
    visibilityTime: options.visibilityTime || 2500, // ~2.5 seconds
    props: {
      actionText: options.actionText,
      onAction: options.onAction,
    },
  });
};

export const showError = (text1, text2, options = {}) => {
  Toast.show({
    type: 'error',
    text1,
    text2,
    position: 'top',
    visibilityTime: options.visibilityTime || 4500, // Slightly longer for errors
    props: {
      actionText: options.actionText,
      onAction: options.onAction,
    },
  });
};

export const showWarning = (text1, text2, options = {}) => {
  Toast.show({
    type: 'warning',
    text1,
    text2,
    position: 'top',
    visibilityTime: options.visibilityTime || 4000, // ~4 seconds
    props: {
      actionText: options.actionText,
      onAction: options.onAction,
    },
  });
};

export const showInfo = (text1, text2, options = {}) => {
  Toast.show({
    type: 'info',
    text1,
    text2,
    position: 'top',
    visibilityTime: options.visibilityTime || 3000, // ~3 seconds
    props: {
      actionText: options.actionText,
      onAction: options.onAction,
    },
  });
};

export const showSnackbar = ({ type = 'info', text1, text2, actionText, onAction, visibilityTime }) => {
  const durationMap = {
    success: 2500,
    info: 3000,
    warning: 4000,
    error: 4500,
  };
  Toast.show({
    type,
    text1,
    text2,
    position: 'top',
    visibilityTime: visibilityTime || durationMap[type] || 3000,
    props: {
      actionText,
      onAction,
    },
  });
};

export const hideSnackbar = () => {
  Toast.hide();
};
