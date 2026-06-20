import { useTranslation } from 'react-i18next';

export const useLanguageFont = () => {
  const { i18n } = useTranslation();
  
  switch (i18n.language) {
    case 'ta':
      return 'NotoSansTamil';
    case 'te':
      return 'NotoSansTelugu';
    default:
      // en, hi, mr use Poppins
      return 'Poppins';
  }
};
