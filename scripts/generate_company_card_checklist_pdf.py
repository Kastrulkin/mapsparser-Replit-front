#!/usr/bin/env python3
import argparse
from functools import partial
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Flowable, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


REPO_ROOT = Path(__file__).resolve().parents[1]
OUTPUT_PATH = REPO_ROOT / "output" / "pdf" / "localos-checklist-audita-kartochki.pdf"
FONT_REGULAR = Path("/System/Library/Fonts/Supplemental/Verdana.ttf")
FONT_BOLD = Path("/System/Library/Fonts/Supplemental/Verdana Bold.ttf")

ORANGE = colors.HexColor("#FF6B17")
ORANGE_LIGHT = colors.HexColor("#FFF3E9")
INK = colors.HexColor("#071024")
TEXT = colors.HexColor("#44516A")
MUTED = colors.HexColor("#78849A")
LINE = colors.HexColor("#E6E9EF")
WHITE = colors.white


ENGLISH = {
    '01. Основная информация': '01. Business details',
    'Клиент должен понять, куда он попал и как связаться с компанией.': 'Customers should know what you do and how to reach you.',
    'Название совпадает с вывеской и официальными каналами компании.': 'Your business name matches the sign and your official channels.',
    'Категория точно описывает основной вид деятельности, дополнительные категории не подменяют главную.': 'The primary category describes your main activity. Secondary categories cover additional services.',
    'Адрес, вход, этаж и ориентиры указаны без двусмысленности.': 'The address, entrance, floor and landmarks are clear.',
    'Телефон, сайт и часы работы актуальны, включая праздники и выходные.': 'Your phone number, website and opening hours are current, including holidays and weekends.',
    'Описание отвечает на вопрос, кому и с какой задачей помогает компания.': 'Your description explains whom you help and what you offer.',
    '02. Услуги и цены': '02. Services and prices',
    'Карточка должна помогать выбрать услугу до звонка или перехода на сайт.': 'Customers should be able to choose a service before calling or visiting your website.',
    'Ключевые услуги добавлены отдельно, а не спрятаны в общем описании.': 'List key services individually so they’re easy to find.',
    'Названия услуг понятны клиенту и совпадают с реальными поисковыми формулировками.': 'Use service names customers understand and are likely to search for.',
    'У ключевых услуг есть цена или честный ценовой ориентир.': 'Show a price or a realistic starting price for key services.',
    'В описании услуги указан результат, длительность и важные ограничения.': 'Explain what each service includes, how long it takes and any important limits.',
    'Нет дублей, устаревших услуг и предложений, которые компания больше не оказывает.': 'Remove duplicates, outdated services and offers you no longer provide.',
    'Самые важные услуги видны без длинного прокручивания списка.': 'Put the most important services near the top of the list.',
    '03. Фотографии': '03. Photos',
    'Фото должны снижать неопределённость, а не просто заполнять галерею.': 'Help customers recognise your entrance and know what to expect inside.',
    'Первое фото сразу показывает тип бизнеса и его уровень.': 'Your first photo makes it clear what kind of business you run.',
    'Есть свежие фотографии входа, интерьера, команды, процесса и результата.': 'Add recent photos of the entrance, interior, team, work in progress and finished results.',
    'Клиент может по фото понять, как найти вход и чего ждать внутри.': 'Use photos to show the entrance and what customers will see inside.',
    'Нет размытых, тёмных, устаревших изображений и случайных рекламных макетов.': 'Remove blurry, dark or outdated photos and irrelevant promotional graphics.',
    'Новые фотографии появляются регулярно, а не один раз при создании карточки.': 'Add fresh photos regularly.',
    '04. Отзывы и ответы': '04. Reviews and replies',
    'Отзывы показывают не только рейтинг, но и то, как компания работает с клиентами.': 'Reviews show how you treat customers and what they can expect from a visit.',
    'За последние 30 дней появились новые отзывы.': 'You’ve received new reviews in the past 30 days.',
    'На свежие отзывы есть ответы от компании.': 'You’ve replied to recent reviews.',
    'Ответы содержат конкретику и не выглядят одинаковой копипастой.': 'Your replies mention specific details and vary from one review to the next.',
    'На претензии отвечают спокойно: признают ситуацию, уточняют факты и предлагают следующий шаг.': 'When someone complains, acknowledge what happened, check the facts and offer a next step.',
    'В отзывах упоминаются ключевые услуги, результат и причины выбора компании.': 'Reviews mention key services, results and why customers chose you.',
    'Нет признаков искусственной накрутки: одинаковых текстов, резких всплесков и пустых профилей.': 'Check for possible fake reviews, such as repeated wording, sudden spikes and empty profiles.',
    '05. Активность карточки': '05. Keeping the listing current',
    'Живая карточка регулярно подтверждает, что бизнес работает сейчас.': 'Recent updates show customers that the business is active.',
    'За последний месяц опубликованы новости, предложения или полезные обновления.': 'You’ve shared news, offers or useful updates in the past month.',
    'Публикации отвечают на реальные вопросы клиентов, а не состоят из общих поздравлений.': 'Your posts answer questions customers actually ask.',
    'Акции имеют понятные условия и срок действия.': 'Offers state their terms and end dates.',
    'Изменения цен, расписания и услуг быстро попадают в карточку.': 'Update your listing promptly when prices, hours or services change.',
    'Компания проверяет карточку на основных картах, а не только на одной площадке.': 'Check your listing on each major map platform you use.',
    '06. Путь до действия': '06. From viewing to booking',
    'После просмотра карточки клиенту должно быть легко сделать следующий шаг.': 'Make it easy for customers to act after finding your listing.',
    'Кнопки звонка, маршрута, записи и перехода на сайт работают.': 'The buttons for calling, directions, booking and visiting your website all work.',
    'На сайте или в форме записи открывается нужная услуга, а не главная страница без контекста.': 'Your website or booking link opens the relevant service directly.',
    'Человек понимает, как записаться, сколько ждать ответа и что подготовить к визиту.': 'Customers know how to book, when to expect a reply and what to prepare for their visit.',
    'UTM-метки или внутренняя аналитика позволяют увидеть переходы из карт.': 'UTM tags or your analytics show visits from map listings.',
    'Компания отслеживает звонки, маршруты, переходы, записи и изменение показателей по неделям.': 'Track calls, directions, website visits and bookings week by week.',
    'Чек-лист аудита карточки компании': 'Business listing audit checklist',
    'Проверка карточки локального бизнеса на картах': 'Checking a local business listing on maps',
    'ПРАКТИЧЕСКИЙ МАТЕРИАЛ LOCALOS': 'LOCALOS PRACTICAL GUIDE',
    'Чек-лист аудита<br/>карточки компании': 'Business listing<br/>audit checklist',
    '32 проверки, которые помогут понять, мешает ли карточка клиенту найти, сравнить и выбрать ваш бизнес. Пройдите список по порядку и отметьте только то, что действительно выполнено.': 'Use these 32 checks to see how easily customers can find, compare and choose your business. Work through the list in order and tick each item you’ve completed.',
    'Карточка теряет спрос': 'Customers may be passing you by',
    'Основа есть, нужна системность': 'The basics are in place',
    'Карточка помогает выбирать вас': 'Your listing helps customers choose',
    'Дата проверки: ____________________&nbsp;&nbsp;&nbsp;&nbsp; Компания: ______________________________': 'Audit date: ____________________&nbsp;&nbsp;&nbsp;&nbsp; Business: ______________________________',
    'План на ближайшие 7 дней': 'Plan for the next seven days',
    'Не исправляйте всё сразу. Выберите три пункта, которые сильнее всего мешают клиенту сделать следующий шаг.': 'Choose the three fixes that will make it easiest for customers to take the next step.',
    'Приоритет': 'Priority',
    'Что исправить': 'What to fix',
    'Кто делает': 'Owner',
    'Срок': 'Due date',
    'Хотите не только проверить карточку, но и снять регулярную работу с себя?': 'Want help keeping your listing up to date?',
}


SPANISH = {
    '01. Основная информация': '01. Datos del negocio',
    'Клиент должен понять, куда он попал и как связаться с компанией.': 'El cliente debe entender qué haces y cómo ponerse en contacto contigo.',
    'Название совпадает с вывеской и официальными каналами компании.': 'El nombre coincide con el del rótulo y el de tus canales oficiales.',
    'Категория точно описывает основной вид деятельности, дополнительные категории не подменяют главную.': 'La categoría principal describe tu actividad. Las secundarias recogen servicios adicionales.',
    'Адрес, вход, этаж и ориентиры указаны без двусмысленности.': 'La dirección, la entrada, la planta y los puntos de referencia están claros.',
    'Телефон, сайт и часы работы актуальны, включая праздники и выходные.': 'El teléfono, la web y el horario están al día, incluso en festivos y fines de semana.',
    'Описание отвечает на вопрос, кому и с какой задачей помогает компания.': 'La descripción explica a quién atiendes y qué le ofreces.',
    '02. Услуги и цены': '02. Servicios y precios',
    'Карточка должна помогать выбрать услугу до звонка или перехода на сайт.': 'La ficha debe ayudar a elegir un servicio antes de llamar o entrar en la web.',
    'Ключевые услуги добавлены отдельно, а не спрятаны в общем описании.': 'Los servicios principales aparecen por separado y son fáciles de encontrar.',
    'Названия услуг понятны клиенту и совпадают с реальными поисковыми формулировками.': 'Los nombres de los servicios son claros y reflejan cómo los buscan tus clientes.',
    'У ключевых услуг есть цена или честный ценовой ориентир.': 'Cada servicio principal tiene un precio o una referencia realista.',
    'В описании услуги указан результат, длительность и важные ограничения.': 'La descripción explica qué incluye el servicio, cuánto dura y qué límites tiene.',
    'Нет дублей, устаревших услуг и предложений, которые компания больше не оказывает.': 'Has retirado los duplicados y los servicios u ofertas que ya no están disponibles.',
    'Самые важные услуги видны без длинного прокручивания списка.': 'Los servicios más importantes aparecen al principio de la lista.',
    '03. Фотографии': '03. Fotos',
    'Фото должны снижать неопределённость, а не просто заполнять галерею.': 'Las fotos ayudan a encontrar la entrada y a saber qué hay dentro.',
    'Первое фото сразу показывает тип бизнеса и его уровень.': 'La primera foto deja claro qué tipo de negocio tienes y cómo es.',
    'Есть свежие фотографии входа, интерьера, команды, процесса и результата.': 'Hay fotos recientes de la entrada, el interior, el equipo, el trabajo y el resultado.',
    'Клиент может по фото понять, как найти вход и чего ждать внутри.': 'El cliente puede reconocer la entrada y hacerse una idea de lo que verá dentro.',
    'Нет размытых, тёмных, устаревших изображений и случайных рекламных макетов.': 'Has retirado las fotos borrosas, oscuras o antiguas y los anuncios que no aportan información.',
    'Новые фотографии появляются регулярно, а не один раз при создании карточки.': 'Añades fotos nuevas con regularidad.',
    '04. Отзывы и ответы': '04. Reseñas y respuestas',
    'Отзывы показывают не только рейтинг, но и то, как компания работает с клиентами.': 'Las reseñas muestran cómo atiendes a tus clientes y qué pueden esperar de una visita.',
    'За последние 30 дней появились новые отзывы.': 'Has recibido reseñas en los últimos 30 días.',
    'На свежие отзывы есть ответы от компании.': 'Has respondido a las reseñas recientes.',
    'Ответы содержат конкретику и не выглядят одинаковой копипастой.': 'Las respuestas mencionan detalles de cada visita y no repiten siempre el mismo texto.',
    'На претензии отвечают спокойно: признают ситуацию, уточняют факты и предлагают следующий шаг.': 'Ante una queja, reconoces lo sucedido, compruebas los hechos y propones un siguiente paso.',
    'В отзывах упоминаются ключевые услуги, результат и причины выбора компании.': 'Las reseñas mencionan tus servicios principales, el resultado y por qué te eligieron.',
    'Нет признаков искусственной накрутки: одинаковых текстов, резких всплесков и пустых профилей.': 'Revisas posibles señales de reseñas falsas, como textos idénticos, picos repentinos o perfiles vacíos.',
    '05. Активность карточки': '05. Actualización de la ficha',
    'Живая карточка регулярно подтверждает, что бизнес работает сейчас.': 'Las novedades recientes indican que el negocio sigue abierto y activo.',
    'За последний месяц опубликованы новости, предложения или полезные обновления.': 'Has publicado noticias, ofertas o cambios útiles durante el último mes.',
    'Публикации отвечают на реальные вопросы клиентов, а не состоят из общих поздравлений.': 'Tus publicaciones responden a preguntas que los clientes hacen de verdad.',
    'Акции имеют понятные условия и срок действия.': 'Las ofertas indican sus condiciones y la fecha de caducidad.',
    'Изменения цен, расписания и услуг быстро попадают в карточку.': 'Actualizas la ficha en cuanto cambian los precios, los horarios o los servicios.',
    'Компания проверяет карточку на основных картах, а не только на одной площадке.': 'Revisas la ficha en las principales plataformas de mapas que utilizas.',
    '06. Путь до действия': '06. De la ficha a la reserva',
    'После просмотра карточки клиенту должно быть легко сделать следующий шаг.': 'Facilita el siguiente paso a quien acaba de encontrar tu negocio.',
    'Кнопки звонка, маршрута, записи и перехода на сайт работают.': 'Funcionan los botones para llamar, ver la ruta, reservar y visitar la web.',
    'На сайте или в форме записи открывается нужная услуга, а не главная страница без контекста.': 'El enlace abre directamente el servicio en la web o en el formulario de reserva.',
    'Человек понимает, как записаться, сколько ждать ответа и что подготовить к визиту.': 'El cliente sabe cómo reservar, cuándo esperar respuesta y qué preparar para la visita.',
    'UTM-метки или внутренняя аналитика позволяют увидеть переходы из карт.': 'Las etiquetas UTM o tu herramienta de analítica muestran las visitas desde mapas.',
    'Компания отслеживает звонки, маршруты, переходы, записи и изменение показателей по неделям.': 'Registras llamadas, rutas, visitas a la web y reservas, y comparas los datos cada semana.',
    'Чек-лист аудита карточки компании': 'Lista de comprobación de la ficha de negocio',
    'Проверка карточки локального бизнеса на картах': 'Cómo revisar la ficha de un negocio en los mapas',
    'ПРАКТИЧЕСКИЙ МАТЕРИАЛ LOCALOS': 'GUÍA PRÁCTICA DE LOCALOS',
    'Чек-лист аудита<br/>карточки компании': 'Lista de comprobación<br/>de la ficha de negocio',
    '32 проверки, которые помогут понять, мешает ли карточка клиенту найти, сравнить и выбрать ваш бизнес. Пройдите список по порядку и отметьте только то, что действительно выполнено.': 'Usa estas 32 comprobaciones para saber si tu ficha ayuda a los clientes a encontrarte, comparar opciones y elegirte. Revisa la lista en orden y marca cada punto que ya cumples.',
    'Карточка теряет спрос': 'La ficha puede estar perdiendo clientes',
    'Основа есть, нужна системность': 'Lo básico está cubierto',
    'Карточка помогает выбирать вас': 'La ficha facilita que te elijan',
    'Дата проверки: ____________________&nbsp;&nbsp;&nbsp;&nbsp; Компания: ______________________________': 'Fecha: ____________________&nbsp;&nbsp;&nbsp;&nbsp; Negocio: ______________________________',
    'План на ближайшие 7 дней': 'Plan para los próximos siete días',
    'Не исправляйте всё сразу. Выберите три пункта, которые сильнее всего мешают клиенту сделать следующий шаг.': 'Elige las tres mejoras que más facilitarán el siguiente paso a tus clientes.',
    'Приоритет': 'Prioridad',
    'Что исправить': 'Qué corregir',
    'Кто делает': 'Responsable',
    'Срок': 'Fecha límite',
    'Хотите не только проверить карточку, но и снять регулярную работу с себя?': '¿Quieres ayuda para mantener tu ficha al día?',
}

KAZAKH = {
    '01. Основная информация': '01. Бизнес туралы мәлімет',
    'Клиент должен понять, куда он попал и как связаться с компанией.': 'Клиент немен айналысатыныңызды және сізбен қалай байланысуға болатынын бірден түсінуі керек.',
    'Название совпадает с вывеской и официальными каналами компании.': 'Бизнес атауы маңдайшадағы және ресми парақшалардағы атаумен бірдей.',
    'Категория точно описывает основной вид деятельности, дополнительные категории не подменяют главную.': 'Негізгі санат басты қызметіңізді дәл сипаттайды. Қосымша санаттар басқа қызметтерді көрсетеді.',
    'Адрес, вход, этаж и ориентиры указаны без двусмысленности.': 'Мекенжай, кіреберіс, қабат және бағдарлар анық көрсетілген.',
    'Телефон, сайт и часы работы актуальны, включая праздники и выходные.': 'Телефон, сайт және жұмыс уақыты өзекті. Мереке мен демалыс күндерінің кестесі де көрсетілген.',
    'Описание отвечает на вопрос, кому и с какой задачей помогает компания.': 'Сипаттамадан кімге және қандай көмек ұсынатыныңыз түсінікті.',
    '02. Услуги и цены': '02. Қызметтер мен бағалар',
    'Карточка должна помогать выбрать услугу до звонка или перехода на сайт.': 'Клиент қоңырау шалмай немесе сайтқа өтпей тұрып қызметті таңдай алуы керек.',
    'Ключевые услуги добавлены отдельно, а не спрятаны в общем описании.': 'Негізгі қызметтер жеке-жеке көрсетілген, оларды табу оңай.',
    'Названия услуг понятны клиенту и совпадают с реальными поисковыми формулировками.': 'Қызмет атаулары түсінікті және клиенттер іздеуде қолданатын сөздерге сай.',
    'У ключевых услуг есть цена или честный ценовой ориентир.': 'Негізгі қызметтердің нақты бағасы немесе шамамен қанша тұратыны көрсетілген.',
    'В описании услуги указан результат, длительность и важные ограничения.': 'Сипаттамада қызметке не кіретіні, қанша уақыт алатыны және маңызды шектеулер жазылған.',
    'Нет дублей, устаревших услуг и предложений, которые компания больше не оказывает.': 'Қайталанатын, ескірген немесе енді көрсетілмейтін қызметтер алынып тасталған.',
    'Самые важные услуги видны без длинного прокручивания списка.': 'Ең маңызды қызметтер тізімнің басында тұр.',
    '03. Фотографии': '03. Фотолар',
    'Фото должны снижать неопределённость, а не просто заполнять галерею.': 'Фотолар кіреберісті табуға және іште не күтіп тұрғанын білуге көмектеседі.',
    'Первое фото сразу показывает тип бизнеса и его уровень.': 'Алғашқы фотодан бизнесіңіздің түрі мен орны бірден түсінікті.',
    'Есть свежие фотографии входа, интерьера, команды, процесса и результата.': 'Кіреберістің, интерьердің, команданың, жұмыс барысы мен нәтиженің жаңа фотолары бар.',
    'Клиент может по фото понять, как найти вход и чего ждать внутри.': 'Клиент суреттерден кіреберісті танып, іште не көретінін біле алады.',
    'Нет размытых, тёмных, устаревших изображений и случайных рекламных макетов.': 'Бұлыңғыр, қараңғы, ескірген фотолар мен пайдасыз жарнама суреттері жоқ.',
    'Новые фотографии появляются регулярно, а не один раз при создании карточки.': 'Жаңа фотолар үнемі қосылып отырады.',
    '04. Отзывы и ответы': '04. Пікірлер мен жауаптар',
    'Отзывы показывают не только рейтинг, но и то, как компания работает с клиентами.': 'Пікірлер клиенттерге қалай қызмет көрсететініңізді және келуші не күтетінін көрсетеді.',
    'За последние 30 дней появились новые отзывы.': 'Соңғы 30 күнде жаңа пікірлер түскен.',
    'На свежие отзывы есть ответы от компании.': 'Соңғы пікірлерге жауап берілген.',
    'Ответы содержат конкретику и не выглядят одинаковой копипастой.': 'Жауаптарда әр пікірден нақты бір жайт аталады, бір мәтін қайталана бермейді.',
    'На претензии отвечают спокойно: признают ситуацию, уточняют факты и предлагают следующий шаг.': 'Шағымға сабырмен жауап бересіз: жағдайды мойындап, мән-жайды нақтылап, не істеуге болатынын айтасыз.',
    'В отзывах упоминаются ключевые услуги, результат и причины выбора компании.': 'Пікірлерде негізгі қызметтер, нәтиже және клиенттің сізді неге таңдағаны айтылады.',
    'Нет признаков искусственной накрутки: одинаковых текстов, резких всплесков и пустых профилей.': 'Бірдей мәтіндер, пікірлердің күрт көбеюі немесе бос профильдер сияқты күмәнді белгілер тексерілген.',
    '05. Активность карточки': '05. Парақшаны жаңарту',
    'Живая карточка регулярно подтверждает, что бизнес работает сейчас.': 'Соңғы жаңалықтар клиентке бизнесіңіздің әлі жұмыс істеп тұрғанын көрсетеді.',
    'За последний месяц опубликованы новости, предложения или полезные обновления.': 'Соңғы айда жаңалық, ұсыныс немесе пайдалы ақпарат жарияланған.',
    'Публикации отвечают на реальные вопросы клиентов, а не состоят из общих поздравлений.': 'Жарияланымдар клиенттер шынымен қоятын сұрақтарға жауап береді.',
    'Акции имеют понятные условия и срок действия.': 'Акцияның шарттары мен аяқталатын күні көрсетілген.',
    'Изменения цен, расписания и услуг быстро попадают в карточку.': 'Баға, кесте немесе қызмет өзгерсе, парақша да дер кезінде жаңартылады.',
    'Компания проверяет карточку на основных картах, а не только на одной площадке.': 'Парақшаңызды өзіңіз қолданатын негізгі карта сервистерінің бәрінде тексересіз.',
    '06. Путь до действия': '06. Парақшадан жазылуға дейін',
    'После просмотра карточки клиенту должно быть легко сделать следующий шаг.': 'Клиент парақшаңызды көрген соң келесі қадамды оңай жасай алсын.',
    'Кнопки звонка, маршрута, записи и перехода на сайт работают.': 'Қоңырау шалу, бағыт құру, жазылу және сайтқа өту түймелері жұмыс істейді.',
    'На сайте или в форме записи открывается нужная услуга, а не главная страница без контекста.': 'Сілтеме сайтта немесе жазылу формасында керекті қызметті бірден ашады.',
    'Человек понимает, как записаться, сколько ждать ответа и что подготовить к визиту.': 'Клиент қалай жазылатынын, жауапты қанша күтетінін және келерде нені дайындау керегін біледі.',
    'UTM-метки или внутренняя аналитика позволяют увидеть переходы из карт.': 'UTM белгілері немесе аналитика картадан сайтқа қанша адам өткенін көрсетеді.',
    'Компания отслеживает звонки, маршруты, переходы, записи и изменение показателей по неделям.': 'Қоңырауларды, бағыт құруды, сайтқа өтуді және жазылуды апта сайын салыстырасыз.',
    'Чек-лист аудита карточки компании': 'Картадағы бизнес парақшасын тексеру тізімі',
    'Проверка карточки локального бизнеса на картах': 'Жергілікті бизнестің картадағы парақшасын тексеру',
    'ПРАКТИЧЕСКИЙ МАТЕРИАЛ LOCALOS': 'LOCALOS ПРАКТИКАЛЫҚ НҰСҚАУЛЫҒЫ',
    'Чек-лист аудита<br/>карточки компании': 'Картадағы бизнес парақшасын<br/>тексеру тізімі',
    '32 проверки, которые помогут понять, мешает ли карточка клиенту найти, сравнить и выбрать ваш бизнес. Пройдите список по порядку и отметьте только то, что действительно выполнено.': 'Осы 32 тармақ парақшаңыз клиентке сізді табуға, салыстыруға және таңдауға қаншалық көмектесетінін көрсетеді. Тізімді ретімен қарап, орындалған тармақтарды белгілеңіз.',
    'Карточка теряет спрос': 'Клиенттер сізді байқамай өтуі мүмкін',
    'Основа есть, нужна системность': 'Негізгі мәліметтер бар',
    'Карточка помогает выбирать вас': 'Парақша клиентке таңдау жасауға көмектеседі',
    'Дата проверки: ____________________&nbsp;&nbsp;&nbsp;&nbsp; Компания: ______________________________': 'Тексеру күні: ____________________&nbsp;&nbsp;&nbsp;&nbsp; Бизнес: ______________________________',
    'План на ближайшие 7 дней': 'Алдағы жеті күнге жоспар',
    'Не исправляйте всё сразу. Выберите три пункта, которые сильнее всего мешают клиенту сделать следующий шаг.': 'Клиентке келесі қадамды жасауға ең көп көмектесетін үш өзгерісті таңдаңыз.',
    'Приоритет': 'Кезегі',
    'Что исправить': 'Нені түзету керек',
    'Кто делает': 'Жауапты адам',
    'Срок': 'Мерзімі',
    'Хотите не только проверить карточку, но и снять регулярную работу с себя?': 'Парақшаны жаңартып отыруға көмек керек пе?',
}

FRENCH = {
    '01. Основная информация': '01. Informations essentielles',
    'Клиент должен понять, куда он попал и как связаться с компанией.': 'Le client doit savoir à qui il a affaire et comment vous joindre.',
    'Название совпадает с вывеской и официальными каналами компании.': 'Le nom correspond à l’enseigne et aux canaux officiels de l’établissement.',
    'Категория точно описывает основной вид деятельности, дополнительные категории не подменяют главную.': 'La catégorie principale décrit l’activité. Les catégories secondaires la complètent.',
    'Адрес, вход, этаж и ориентиры указаны без двусмысленности.': 'L’adresse, l’entrée, l’étage et les points de repère sont précis.',
    'Телефон, сайт и часы работы актуальны, включая праздники и выходные.': 'Le téléphone, le site et les horaires sont à jour, y compris les week-ends et jours fériés.',
    'Описание отвечает на вопрос, кому и с какой задачей помогает компания.': 'La description explique à qui vous vous adressez et ce que vous proposez.',
    '02. Услуги и цены': '02. Prestations et tarifs',
    'Карточка должна помогать выбрать услугу до звонка или перехода на сайт.': 'La fiche aide le client à choisir une prestation avant d’appeler ou de consulter le site.',
    'Ключевые услуги добавлены отдельно, а не спрятаны в общем описании.': 'Les prestations principales apparaissent séparément de la description générale.',
    'Названия услуг понятны клиенту и совпадают с реальными поисковыми формулировками.': 'Le nom des prestations est clair et correspond aux termes que les clients recherchent.',
    'У ключевых услуг есть цена или честный ценовой ориентир.': 'Les prestations principales ont un prix ou une estimation réaliste.',
    'В описании услуги указан результат, длительность и важные ограничения.': 'Chaque description indique le résultat, la durée et les principales conditions.',
    'Нет дублей, устаревших услуг и предложений, которые компания больше не оказывает.': 'Les doublons et les prestations ou offres périmées ont été retirés.',
    'Самые важные услуги видны без длинного прокручивания списка.': 'Les prestations essentielles apparaissent en haut de la liste.',
    '03. Фотографии': '03. Photos',
    'Фото должны снижать неопределённость, а не просто заполнять галерею.': 'Les photos aident le client à trouver l’entrée et à savoir à quoi s’attendre.',
    'Первое фото сразу показывает тип бизнеса и его уровень.': 'La première photo montre le type d’établissement et donne une idée de son cadre.',
    'Есть свежие фотографии входа, интерьера, команды, процесса и результата.': 'Des photos récentes montrent l’entrée, l’intérieur, l’équipe, le travail et le résultat.',
    'Клиент может по фото понять, как найти вход и чего ждать внутри.': 'Le client peut reconnaître l’entrée et se faire une idée du lieu avant de venir.',
    'Нет размытых, тёмных, устаревших изображений и случайных рекламных макетов.': 'Les images floues, sombres, anciennes ou publicitaires sans intérêt ont été retirées.',
    'Новые фотографии появляются регулярно, а не один раз при создании карточки.': 'De nouvelles photos sont ajoutées régulièrement.',
    '04. Отзывы и ответы': '04. Avis et réponses',
    'Отзывы показывают не только рейтинг, но и то, как компания работает с клиентами.': 'Les avis donnent une idée de l’accueil et de la qualité du service.',
    'За последние 30 дней появились новые отзывы.': 'De nouveaux avis ont été publiés au cours des 30 derniers jours.',
    'На свежие отзывы есть ответы от компании.': 'L’établissement a répondu aux avis récents.',
    'Ответы содержат конкретику и не выглядят одинаковой копипастой.': 'Les réponses reprennent des détails de chaque visite sans répéter le même texte.',
    'На претензии отвечают спокойно: признают ситуацию, уточняют факты и предлагают следующий шаг.': 'Face à une réclamation, l’équipe reconnaît la situation, vérifie les faits et propose une suite.',
    'В отзывах упоминаются ключевые услуги, результат и причины выбора компании.': 'Les avis mentionnent les prestations principales, le résultat et les raisons du choix.',
    'Нет признаков искусственной накрутки: одинаковых текстов, резких всплесков и пустых профилей.': 'Vérifiez les signaux de faux avis, par exemple des textes identiques, des pics soudains ou des profils vides.',
    '05. Активность карточки': '05. Mises à jour de la fiche',
    'Живая карточка регулярно подтверждает, что бизнес работает сейчас.': 'Des informations récentes montrent que l’établissement est toujours en activité.',
    'За последний месяц опубликованы новости, предложения или полезные обновления.': 'Une actualité, une offre ou une information utile a été publiée au cours du dernier mois.',
    'Публикации отвечают на реальные вопросы клиентов, а не состоят из общих поздравлений.': 'Les publications répondent aux questions que les clients posent réellement.',
    'Акции имеют понятные условия и срок действия.': 'Les offres indiquent leurs conditions et leur date de fin.',
    'Изменения цен, расписания и услуг быстро попадают в карточку.': 'Les changements de prix, d’horaires et de prestations apparaissent rapidement sur la fiche.',
    'Компания проверяет карточку на основных картах, а не только на одной площадке.': 'L’établissement vérifie ses informations sur les principaux services de cartographie.',
    '06. Путь до действия': '06. Du profil à la prise de rendez-vous',
    'После просмотра карточки клиенту должно быть легко сделать следующий шаг.': 'Depuis la fiche, le client doit pouvoir passer facilement à l’étape suivante.',
    'Кнопки звонка, маршрута, записи и перехода на сайт работают.': 'Les boutons d’appel, d’itinéraire, de réservation et de visite du site fonctionnent.',
    'На сайте или в форме записи открывается нужная услуга, а не главная страница без контекста.': 'Le site ou le formulaire de réservation s’ouvre sur la prestation concernée.',
    'Человек понимает, как записаться, сколько ждать ответа и что подготовить к визиту.': 'Le client sait comment réserver, quand attendre une réponse et quoi préparer avant sa visite.',
    'UTM-метки или внутренняя аналитика позволяют увидеть переходы из карт.': 'Les balises UTM ou vos outils d’analyse identifient les visites venues des cartes.',
    'Компания отслеживает звонки, маршруты, переходы, записи и изменение показателей по неделям.': 'L’établissement suit chaque semaine les appels, itinéraires, visites du site et réservations.',
    'Чек-лист аудита карточки компании': 'Liste de contrôle pour auditer votre fiche d’établissement',
    'Проверка карточки локального бизнеса на картах': 'Vérifier la fiche d’un établissement sur les cartes',
    'ПРАКТИЧЕСКИЙ МАТЕРИАЛ LOCALOS': 'GUIDE PRATIQUE LOCALOS',
    'Чек-лист аудита<br/>карточки компании': 'Auditer votre fiche<br/>d’établissement',
    '32 проверки, которые помогут понять, мешает ли карточка клиенту найти, сравнить и выбрать ваш бизнес. Пройдите список по порядку и отметьте только то, что действительно выполнено.': 'Ces 32 vérifications vous aident à voir si vos clients trouvent, comparent et choisissent facilement votre établissement. Parcourez la liste dans l’ordre et cochez ce que vous avez vérifié.',
    'Карточка теряет спрос': 'Des clients peuvent passer à côté',
    'Основа есть, нужна системность': 'Les bases sont en place',
    'Карточка помогает выбирать вас': 'La fiche aide les clients à vous choisir',
    'Дата проверки: ____________________&nbsp;&nbsp;&nbsp;&nbsp; Компания: ______________________________': 'Date : ____________________&nbsp;&nbsp;&nbsp;&nbsp; Établissement : ______________________',
    'План на ближайшие 7 дней': 'Plan pour les sept prochains jours',
    'Не исправляйте всё сразу. Выберите три пункта, которые сильнее всего мешают клиенту сделать следующий шаг.': 'Choisissez les trois points qui freinent le plus vos clients avant de passer à l’action.',
    'Приоритет': 'Priorité',
    'Что исправить': 'À corriger',
    'Кто делает': 'Responsable',
    'Срок': 'Échéance',
    'Хотите не только проверить карточку, но и снять регулярную работу с себя?': 'Vous voulez aussi simplifier le suivi régulier de votre fiche ?',
}

TRANSLATIONS = {"ru": {}, "en": ENGLISH, "es": SPANISH, "kk": KAZAKH, "fr": FRENCH}


class ChecklistItem(Flowable):
    def __init__(self, text: str, style: ParagraphStyle, width: float):
        super().__init__()
        self.paragraph = Paragraph(text, style)
        self.available_width = width
        _, paragraph_height = self.paragraph.wrap(width - 12 * mm, 100 * mm)
        self.height = max(9 * mm, paragraph_height + 3.5 * mm)

    def wrap(self, available_width, available_height):
        return min(self.available_width, available_width), self.height

    def draw(self):
        box_size = 4.2 * mm
        box_y = self.height - box_size - 2.3 * mm
        self.canv.setStrokeColor(ORANGE)
        self.canv.setLineWidth(1.1)
        self.canv.roundRect(0, box_y, box_size, box_size, 1.2 * mm, stroke=1, fill=0)
        paragraph_width = self.available_width - 8 * mm
        _, paragraph_height = self.paragraph.wrap(paragraph_width, self.height)
        self.paragraph.drawOn(self.canv, 8 * mm, self.height - paragraph_height - 1.3 * mm)
        self.canv.setStrokeColor(LINE)
        self.canv.setLineWidth(0.5)
        self.canv.line(8 * mm, 0.4 * mm, self.available_width, 0.4 * mm)


def build_styles():
    pdfmetrics.registerFont(TTFont("Verdana", str(FONT_REGULAR)))
    pdfmetrics.registerFont(TTFont("Verdana-Bold", str(FONT_BOLD)))
    base = getSampleStyleSheet()
    return {
        "cover_label": ParagraphStyle(
            "CoverLabel", parent=base["Normal"], fontName="Verdana-Bold", fontSize=9,
            leading=12, textColor=ORANGE, spaceAfter=10, uppercase=True,
        ),
        "cover_title": ParagraphStyle(
            "CoverTitle", parent=base["Title"], fontName="Verdana-Bold", fontSize=28,
            leading=34, textColor=INK, alignment=TA_LEFT, spaceAfter=12,
        ),
        "cover_text": ParagraphStyle(
            "CoverText", parent=base["BodyText"], fontName="Verdana", fontSize=11,
            leading=18, textColor=TEXT, spaceAfter=18,
        ),
        "section": ParagraphStyle(
            "Section", parent=base["Heading2"], fontName="Verdana-Bold", fontSize=17,
            leading=22, textColor=INK, spaceBefore=5, spaceAfter=7,
        ),
        "section_intro": ParagraphStyle(
            "SectionIntro", parent=base["BodyText"], fontName="Verdana", fontSize=9.4,
            leading=14, textColor=MUTED, spaceAfter=5,
        ),
        "item": ParagraphStyle(
            "Item", parent=base["BodyText"], fontName="Verdana", fontSize=9.6,
            leading=14, textColor=TEXT,
        ),
        "small": ParagraphStyle(
            "Small", parent=base["BodyText"], fontName="Verdana", fontSize=8.5,
            leading=12.5, textColor=MUTED,
        ),
        "score": ParagraphStyle(
            "Score", parent=base["BodyText"], fontName="Verdana-Bold", fontSize=10,
            leading=14, textColor=INK, alignment=TA_CENTER,
        ),
        "plan": ParagraphStyle(
            "Plan", parent=base["BodyText"], fontName="Verdana", fontSize=9.2,
            leading=14, textColor=TEXT,
        ),
        "cta": ParagraphStyle(
            "Cta", parent=base["BodyText"], fontName="Verdana-Bold", fontSize=10.5,
            leading=15, textColor=WHITE,
        ),
        "cta_link": ParagraphStyle(
            "CtaLink", parent=base["BodyText"], fontName="Verdana-Bold", fontSize=10,
            leading=14, textColor=WHITE, alignment=TA_CENTER,
        ),
    }


SECTIONS = [
    (
        "01. Основная информация",
        "Клиент должен понять, куда он попал и как связаться с компанией.",
        [
            "Название совпадает с вывеской и официальными каналами компании.",
            "Категория точно описывает основной вид деятельности, дополнительные категории не подменяют главную.",
            "Адрес, вход, этаж и ориентиры указаны без двусмысленности.",
            "Телефон, сайт и часы работы актуальны, включая праздники и выходные.",
            "Описание отвечает на вопрос, кому и с какой задачей помогает компания.",
        ],
    ),
    (
        "02. Услуги и цены",
        "Карточка должна помогать выбрать услугу до звонка или перехода на сайт.",
        [
            "Ключевые услуги добавлены отдельно, а не спрятаны в общем описании.",
            "Названия услуг понятны клиенту и совпадают с реальными поисковыми формулировками.",
            "У ключевых услуг есть цена или честный ценовой ориентир.",
            "В описании услуги указан результат, длительность и важные ограничения.",
            "Нет дублей, устаревших услуг и предложений, которые компания больше не оказывает.",
            "Самые важные услуги видны без длинного прокручивания списка.",
        ],
    ),
    (
        "03. Фотографии",
        "Фото должны снижать неопределённость, а не просто заполнять галерею.",
        [
            "Первое фото сразу показывает тип бизнеса и его уровень.",
            "Есть свежие фотографии входа, интерьера, команды, процесса и результата.",
            "Клиент может по фото понять, как найти вход и чего ждать внутри.",
            "Нет размытых, тёмных, устаревших изображений и случайных рекламных макетов.",
            "Новые фотографии появляются регулярно, а не один раз при создании карточки.",
        ],
    ),
    (
        "04. Отзывы и ответы",
        "Отзывы показывают не только рейтинг, но и то, как компания работает с клиентами.",
        [
            "За последние 30 дней появились новые отзывы.",
            "На свежие отзывы есть ответы от компании.",
            "Ответы содержат конкретику и не выглядят одинаковой копипастой.",
            "На претензии отвечают спокойно: признают ситуацию, уточняют факты и предлагают следующий шаг.",
            "В отзывах упоминаются ключевые услуги, результат и причины выбора компании.",
            "Нет признаков искусственной накрутки: одинаковых текстов, резких всплесков и пустых профилей.",
        ],
    ),
    (
        "05. Активность карточки",
        "Живая карточка регулярно подтверждает, что бизнес работает сейчас.",
        [
            "За последний месяц опубликованы новости, предложения или полезные обновления.",
            "Публикации отвечают на реальные вопросы клиентов, а не состоят из общих поздравлений.",
            "Акции имеют понятные условия и срок действия.",
            "Изменения цен, расписания и услуг быстро попадают в карточку.",
            "Компания проверяет карточку на основных картах, а не только на одной площадке.",
        ],
    ),
    (
        "06. Путь до действия",
        "После просмотра карточки клиенту должно быть легко сделать следующий шаг.",
        [
            "Кнопки звонка, маршрута, записи и перехода на сайт работают.",
            "На сайте или в форме записи открывается нужная услуга, а не главная страница без контекста.",
            "Человек понимает, как записаться, сколько ждать ответа и что подготовить к визиту.",
            "UTM-метки или внутренняя аналитика позволяют увидеть переходы из карт.",
            "Компания отслеживает звонки, маршруты, переходы, записи и изменение показателей по неделям.",
        ],
    ),
]


def section_block(title, intro, items, styles, width):
    content = [Paragraph(title, styles["section"]), Paragraph(intro, styles["section_intro"])]
    content.extend(ChecklistItem(item, styles["item"], width) for item in items)
    content.append(Spacer(1, 4 * mm))
    return KeepTogether(content)


def page_decor(canvas, document, text):
    canvas.saveState()
    width, height = A4
    canvas.setFillColor(INK)
    canvas.setFont("Verdana-Bold", 8.5)
    canvas.drawString(18 * mm, height - 12 * mm, "LocalOS")
    canvas.setFillColor(MUTED)
    canvas.setFont("Verdana", 8)
    canvas.drawRightString(width - 18 * mm, height - 12 * mm, text("Чек-лист аудита карточки компании"))
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(0.5)
    canvas.line(18 * mm, 15 * mm, width - 18 * mm, 15 * mm)
    canvas.setFillColor(MUTED)
    canvas.drawString(18 * mm, 9 * mm, "localos.pro")
    canvas.drawRightString(width - 18 * mm, 9 * mm, f"{document.page}")
    canvas.restoreState()


def build_pdf(output_path=OUTPUT_PATH, language="ru"):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    translations = TRANSLATIONS[language]

    def text(source):
        return translations.get(source, source)

    sections = [(text(title), text(intro), [text(item) for item in items]) for title, intro, items in SECTIONS]
    styles = build_styles()
    page_width = A4[0] - 36 * mm
    document = SimpleDocTemplate(
        str(output_path), pagesize=A4, rightMargin=18 * mm, leftMargin=18 * mm,
        topMargin=22 * mm, bottomMargin=20 * mm, title=text("Чек-лист аудита карточки компании"),
        author="LocalOS", subject=text("Проверка карточки локального бизнеса на картах"),
    )

    story = [
        Spacer(1, 8 * mm),
        Paragraph(text("ПРАКТИЧЕСКИЙ МАТЕРИАЛ LOCALOS"), styles["cover_label"]),
        Paragraph(text("Чек-лист аудита<br/>карточки компании"), styles["cover_title"]),
        Paragraph(
            text("32 проверки, которые помогут понять, мешает ли карточка клиенту найти, сравнить и выбрать ваш бизнес. "
            "Пройдите список по порядку и отметьте только то, что действительно выполнено."),
            styles["cover_text"],
        ),
    ]

    score_data = [
        [Paragraph("0-12", styles["score"]), Paragraph("13-23", styles["score"]), Paragraph("24-32", styles["score"])],
        [Paragraph(text("Карточка теряет спрос"), styles["small"]), Paragraph(text("Основа есть, нужна системность"), styles["small"]), Paragraph(text("Карточка помогает выбирать вас"), styles["small"])],
    ]
    score_table = Table(score_data, colWidths=[page_width / 3] * 3, rowHeights=[12 * mm, 14 * mm])
    score_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), ORANGE_LIGHT),
        ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#FFD1B2")),
        ("INNERGRID", (0, 0), (-1, -1), 0.6, colors.HexColor("#FFD1B2")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("LEFTPADDING", (0, 0), (-1, -1), 3 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 3 * mm),
    ]))
    story.extend([
        score_table,
        Spacer(1, 7 * mm),
        Paragraph(text("Дата проверки: ____________________&nbsp;&nbsp;&nbsp;&nbsp; Компания: ______________________________"), styles["small"]),
        Spacer(1, 8 * mm),
        section_block(*sections[0], styles, page_width),
        PageBreak(),
        section_block(*sections[1], styles, page_width),
        section_block(*sections[2], styles, page_width),
        PageBreak(),
        section_block(*sections[3], styles, page_width),
        section_block(*sections[4], styles, page_width),
        PageBreak(),
        section_block(*sections[5], styles, page_width),
        Paragraph(text("План на ближайшие 7 дней"), styles["section"]),
        Paragraph(text("Не исправляйте всё сразу. Выберите три пункта, которые сильнее всего мешают клиенту сделать следующий шаг."), styles["section_intro"]),
    ])

    plan_rows = [[Paragraph(text("Приоритет"), styles["score"]), Paragraph(text("Что исправить"), styles["score"]), Paragraph(text("Кто делает"), styles["score"]), Paragraph(text("Срок"), styles["score"])]]
    for number in range(1, 4):
        plan_rows.append([Paragraph(str(number), styles["score"]), "", "", ""])
    plan_table = Table(plan_rows, colWidths=[23 * mm, 77 * mm, 42 * mm, 31 * mm], rowHeights=[11 * mm, 20 * mm, 20 * mm, 20 * mm])
    plan_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), ORANGE_LIGHT),
        ("BOX", (0, 0), (-1, -1), 0.7, LINE),
        ("INNERGRID", (0, 0), (-1, -1), 0.7, LINE),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (0, 0), (0, -1), "CENTER"),
    ]))
    story.extend([
        plan_table,
        Spacer(1, 8 * mm),
        Table(
            [[Paragraph(text("Хотите не только проверить карточку, но и снять регулярную работу с себя?"), styles["cta"]), Paragraph("localos.pro", styles["cta_link"])]],
            colWidths=[130 * mm, 43 * mm],
            style=TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), INK),
                ("TEXTCOLOR", (0, 0), (-1, -1), WHITE),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 7 * mm),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7 * mm),
                ("TOPPADDING", (0, 0), (-1, -1), 5 * mm),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5 * mm),
            ]),
        ),
    ])

    decorate = partial(page_decor, text=text)
    document.build(story, onFirstPage=decorate, onLaterPages=decorate)
    print(output_path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build the LocalOS map listing checklist")
    parser.add_argument("--language", choices=TRANSLATIONS, default="ru")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    default_output = OUTPUT_PATH if args.language == "ru" else OUTPUT_PATH.with_stem(f"{OUTPUT_PATH.stem}-{args.language}")
    build_pdf(args.output or default_output, args.language)
