# Ход внедрения — 10.12.2026

O0: база текущего production сохранена отдельно (4b64defd9, 1c742c1bd, 932c3963c). Адресный release manifest; массовый sync запрещён.
O1/O2: добавлены Gmail readonly OAuth, неизменные label/thread/message IDs, scoped routing, конфликты, возобновляемый импорт, watch веток, freshness guard. Включение только через явный запуск конкретного кабинета после preview.
O3/O4: общий компонент диалогов встроен в клиентские «Ответы», карточки и собственный реестр LocalOS. Очередь: время/готовность/пауза, полные счётчики, пагинация.
O5: существующие подборки/qualified guards сохранены; отчёт строк в operator jobs, повтор и восстановление, без пересоздания успешных строк.
O6: локально 23 Python/PostgreSQL, 16 Vitest, 6 Playwright desktop/360px прошли. Build/integrity/navigation gate прошли. Полный typecheck имеет 8 прежних ошибок вне изменённых компонентов; новых ошибок нет. Старый расширенный backend-набор воспроизводит устаревшие SQL/source expectations и на чистой копии live.
Production: backup завершён, миграция и адресная выкладка выполнены; ready=200, closed API=401. OAuth и Gmail acceptance ещё не выполнены; импорт МЮЗ не заявлен. Отправки для теста не выполняются.

Маршрутизация Gmail имеет одного импортёра: native IMAP не записывает текст из ярлыкового ящика обходным путём. Его receipt признаёт уже сохранённое письмо только в той же ветке/workstream; нерешённый конфликт или отсутствие маршрута не подтверждает отсутствие ответа.

Дополнительная старая выборка: 24 passed / 11 failed против 21 passed / 14 failed на чистом live. Новых падений нет; оставшиеся ожидают старый allowlist/SQL и старые adapter mocks. Внедрение не ослабляет текущие runtime safeguards ради этих проверок.

Финальный frontend: index-Dz0-P4us.js, 223 JS assets, public hashes unchanged. Реальный viewer: own_read=true, write_denied=true, platform_denied=true. Общий native Gmail выбран новым worker, но обнаружен email_imap_dsn_scope_unverified; прежний успех 08.12 10:06 МСК. Ошибка видна; O6 остаётся открыт.
