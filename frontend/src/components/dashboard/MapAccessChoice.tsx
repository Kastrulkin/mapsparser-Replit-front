export type AccessChoice = 'arrange' | 'ready' | 'self';

const options: { value: AccessChoice; ru: string; en: string }[] = [
  { value: 'arrange', ru: 'Согласуем время', en: 'Arrange a time' },
  { value: 'ready', ru: 'Могу подтвердить сейчас', en: 'Ready now' },
  { value: 'self', ru: 'Добавлю представителя сам', en: 'Grant access myself' },
];

export function MapAccessChoice({ value, onChange, ru }: {
  value: AccessChoice; onChange: (choice: AccessChoice) => void; ru: boolean;
}) {
  return <fieldset className="min-w-0 space-y-2 text-sm font-normal">
    <legend>{ru ? 'Как удобнее подтвердить доступ?' : 'How would you like to grant access?'}</legend>
    <div className="flex flex-wrap gap-x-4">
      {options.map(option => <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-2">
        <input type="radio" name="map-access-choice" className="size-4 accent-foreground"
          checked={value === option.value} onChange={() => onChange(option.value)} />
        {ru ? option.ru : option.en}
      </label>)}
    </div>
    <AccessNext choice={value} ru={ru} />
  </fieldset>;
}

export function AccessNext({ choice, ru }: { choice?: AccessChoice; ru: boolean }) {
  if (!choice) return null;
  return <p className="text-sm leading-6 text-muted-foreground">{choice === 'self'
    ? <>{ru ? 'Согласуем с вами аккаунт представителя. ' : 'We’ll confirm which account to add. '}
      <a className="underline underline-offset-4" target="_blank" rel="noreferrer"
        href="https://yandex.ru/support/business-priority/ru/manage/accesses">
        {ru ? 'Как выдать права в Яндекс Бизнесе' : 'How to grant access in Yandex Business'}</a></>
    : choice === 'ready'
      ? (ru ? 'Сообщим команде, что вы готовы. Дождитесь связи с нами. Подтвердите запрос в Яндексе, когда он придёт.' : 'We’ll let the team know you’re ready. Wait for us to contact you, then confirm in Yandex.')
      : (ru ? 'Свяжемся с вами перед запросом доступа. Пока ничего делать не нужно.' : 'We’ll contact you before requesting access. No action needed yet.')}</p>;
}
