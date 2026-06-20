import { format } from 'date-fns';
import { enIN, hi, mr, ta, te } from 'date-fns/locale';
import i18n from '../i18n';

const locales = {
  en: enIN,
  hi,
  mr,
  ta,
  te
};

export const formatDate = (date, formatStr = 'dd MMM yyyy') => {
  if (!date) return '';
  const locale = locales[i18n.language] || enIN;
  try {
    return format(new Date(date), formatStr, { locale });
  } catch (e) {
    return String(date);
  }
};
