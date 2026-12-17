
export const providerName = (value: string) => value.includes('2gis') || value.includes('two') || value.includes('2_gis') ? '2ГИС' : value.includes('yandex') ? 'Яндекс' : value;

export const dateLabel = (value?: string) => {
  if (!value) return 'дата неизвестна';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'дата неизвестна'
    : date.toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export const isPreview = () => ['localhost', '127.0.0.1'].includes(window.location.hostname) && new URLSearchParams(window.location.search).get('preview') === '1';

export const locationCountLabel = (count: number) => {
  const remainder100 = count % 100;
  const remainder10 = count % 10;
  if (remainder100 >= 11 && remainder100 <= 14) return `${count} точек`;
  if (remainder10 === 1) return `${count} точка`;
  if (remainder10 >= 2 && remainder10 <= 4) return `${count} точки`;
  return `${count} точек`;
};
