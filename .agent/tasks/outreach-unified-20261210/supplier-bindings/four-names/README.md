# Четыре названия уточнены — 11.12.2026

Полные четыре Gmailthreads проверены через Riderracs connector: по одному исходящему письму, без ответов. Имя в приветствии и описание услуг совпадают с официальной страницей с точным email. Это подтверждение публичного коммерческого названия, не юридической формы.

| Email | Название | Источник |
| --- | --- | --- |
| douglashurtadoa@gmail.com | Taxi Aeropuerto Valencia | [Официальный сайт](https://www.taxiaeropuertovalencia.es/contacto) |
| ricardotaxixativa@gmail.com | Taxi Xàtiva | [Официальный сайт](https://www.taxixativa.es/aviso-legal/) |
| santimedina919@gmail.com | Transporte Medina | [Официальный сайт](https://www.transportemedina.com/contacto/) |
| cullerataxi@gmail.com | Taxi Cullera | [Официальный сайт](https://cullerataxi.es/contacto/) |

Обновлены четыре существующие CustomerCompany вCRM Riderra, четыре prospectingleads, связанные canonical_name CompanyRegistry и display_name только у локаций со старым нейтральным названием. IDs, привязки, история и задачи сохранены; новые карточки не создавались. nameNeedsReview/name_needs_review сняты, source URLs и previous name сохранены в evidence metadata. Сравнение полного digest таблиц outreach_mail_messages/lead_workstreams/outreach_external_task_bindings до/после совпало. CRM иLocalOS прочитаны повторно после commit: все4names/flags совпадают с источниками.

Дубли проверены по name/email/domain/phone вCustomerCompany иCrmCompany сконтактами, а также companies/contact_points/identity_keys LocalOS. Других кандидатов нет; автоматического объединения не выполнялось. Ничего не отправлялось, цены/задачи/сроки не менялись. Private before snapshots вserver operationfour-names-localos-before.json иRiderra/tmp/riderra-four-names-crm-before.json. Сырые письма и юридические идентификаторы не сохранялись вGit.
