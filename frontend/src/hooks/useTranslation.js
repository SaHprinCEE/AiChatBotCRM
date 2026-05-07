import { useSelector } from 'react-redux';
import { translations } from '../utils/translations';

export default function useTranslation() {
  const language = useSelector((state) => state.user.preferences?.language) || 'English';
  
  const t = (key) => {
    return translations[language]?.[key] || translations['English'][key] || key;
  };

  return { t, language };
}
