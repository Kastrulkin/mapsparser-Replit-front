import type { Language } from '@/i18n/LanguageContext.logic';

type IntegrationAccessCopy = {
  title: string;
  yandex_maps: readonly string[];
  '2gis': readonly string[];
  crm: readonly string[];
  telegram: readonly string[];
  telegramPlatform: readonly string[];
  meta: readonly string[];
  outreach_email: readonly string[];
  outreach_max: readonly string[];
  vk: readonly string[];
  outreach_vk: readonly string[];
  whatsapp: readonly string[];
  maton: readonly string[];
  google_sheets: readonly string[];
  google_business: readonly string[];
};

export const integrationAccessCopy: Record<Language, IntegrationAccessCopy> = {
  ru: {
    telegram: [
      "Откройте настройки канала и список администраторов.",
      "Добавьте бота LocalOS и дайте ему право публиковать сообщения.",
      "Укажите канал в форме и проверьте доступ. Чтобы отключить бота, удалите его из администраторов.",
    ],
    telegramPlatform: [
      "Создайте приложение Telegram API на my.telegram.org.",
      "Введите номер телефона, ID и ключ приложения. Подтвердите вход кодом и, если нужно, паролем двухэтапной проверки.",
      "Разрешите радар и сообщения от имени LocalOS отдельно. Для отправки нужно подтвердить кампанию.",
    ],
    meta: [
      "Войдите через Meta.",
      "Выберите страницу Facebook.",
      "Проверьте связанный профессиональный аккаунт Instagram.",
    ],
    outreach_email: [
      "Возьмите у почтового провайдера настройки SMTP и IMAP и пароль приложения.",
      "Проверьте подключение без отправки письма.",
      "Разрешите отправку отдельно. Вместе с ней включится проверка ответов.",
    ],
    outreach_max: [
      "Укажите номер личного аккаунта MAX.",
      "LocalOS добавит MAX в список каналов для ручной отправки и подготовит текст.",
      "После отправки отметьте в LocalOS, что сообщение отправлено, и зафиксируйте ответ, если он поступил.",
    ],
    vk: [
      "Откройте настройки сообщества VK и найдите ключи доступа.",
      "Создайте ключ с доступом к стене. Введите ID сообщества и ключ в форму.",
      "Проверьте подключение. Чтобы снять доступ, отзовите ключ в VK.",
    ],
    outreach_vk: [
      "Создайте ключ сообщества VK с правом на отправку сообщений.",
      "LocalOS покажет имя отправителя и проверит доступ без отправки сообщения.",
      "Разрешите отправку отдельно. Вместе с ней включится проверка ответов.",
    ],
    whatsapp: [
      "Добавьте номер компании.",
      "Введите WABA Phone ID и токен доступа.",
      "Проверьте состояние подключения перед отправкой сообщений.",
    ],
    maton: [
      "Скопируйте API-ключ Maton.ai.",
      "Сохраните ключ в LocalOS.",
      "Проверьте, что агент видит подключение.",
    ],
    google_sheets: [
      "Нажмите кнопку подключения Google.",
      "Выберите аккаунт, в котором доступна нужная таблица.",
      "Вернитесь к агенту и запустите безопасный тест.",
    ],
    google_business: [
      "Подключите аккаунт Google.",
      "Загрузите список карточек.",
      "Выберите карточку компании и синхронизируйте данные.",
    ],
    title: "Как дать нам доступ",
    yandex_maps: [
      "Откройте Яндекс Бизнес и выберите нужную организацию или филиал.",
      "В разделе «Доступы» добавьте Яндекс ID команды LocalOS с ролью «Представитель». Если ID ещё не получили, напишите нам.",
      "Сообщите нам, какой филиал подключили. Снять права можно в том же разделе.",
    ],
    "2gis": [
      "Откройте личный кабинет 2ГИС и выберите компанию.",
      "Пригласите аккаунт команды LocalOS. Если адрес для приглашения ещё не получили, напишите нам.",
      "Сообщите нам, какую компанию подключили. Проверим доступ вместе с вами.",
    ],
    crm: [
      "Найдите ID филиала.",
      "Введите токен партнёра и токен пользователя.",
      "Проверьте предварительный просмотр перед подтверждением импорта.",
    ],
  },
  en: {
    telegram: [
      "Open the channel settings and the list of administrators.",
      "Add the LocalOS bot and give it permission to publish messages.",
      "Enter the channel in the form and check access. To disconnect the bot, remove it from the administrators.",
    ],
    telegramPlatform: [
      "Create a Telegram API app at my.telegram.org.",
      "Enter the phone number, app ID and key. Confirm sign-in with the code and, if required, your two-step verification password.",
      "Enable radar and messaging on behalf of LocalOS separately. Sending requires campaign approval.",
    ],
    meta: [
      "Sign in through Meta.",
      "Select a Facebook Page.",
      "Check the linked Instagram professional account.",
    ],
    outreach_email: [
      "Get the SMTP and IMAP settings and an app password from your email provider.",
      "Check the connection without sending an email.",
      "Enable sending separately. This also turns on reply checks.",
    ],
    outreach_max: [
      "Enter the number for your personal MAX account.",
      "LocalOS adds MAX to the channels for manual sending and drafts the message.",
      "After sending, mark the message as sent in LocalOS and log any reply.",
    ],
    vk: [
      "Open the VK community settings and find its access keys.",
      "Create a key with wall permissions. Enter the community ID and key in the form.",
      "Check the connection. Revoke the key in VK to remove access.",
    ],
    outreach_vk: [
      "Create a VK community key with permission to send messages.",
      "LocalOS will show the sender name and check access without sending a message.",
      "Enable sending separately. This also turns on reply checks.",
    ],
    whatsapp: [
      "Add the business phone number.",
      "Enter the WABA Phone ID and access token.",
      "Check the connection status before sending messages.",
    ],
    maton: [
      "Copy the Maton.ai API key.",
      "Save the key in LocalOS.",
      "Check that the agent can see the connection.",
    ],
    google_sheets: [
      "Click the button to connect Google.",
      "Choose the account that has access to the spreadsheet.",
      "Return to the agent and run a safe test.",
    ],
    google_business: [
      "Connect your Google account.",
      "Load the list of business profiles.",
      "Select the business profile and sync its data.",
    ],
    title: "How to grant access",
    yandex_maps: [
      "Open Yandex Business and select the organization or location.",
      "In Access, add the LocalOS team’s Yandex ID with the Representative role. Contact us if you need the ID.",
      "Tell us which location you connected. You can revoke access in the same section.",
    ],
    "2gis": [
      "Open the 2GIS business dashboard and select the company.",
      "Invite the LocalOS team’s account. Contact us if you need the email address for the invitation.",
      "Tell us which company you connected. We’ll check access with you.",
    ],
    crm: [
      "Find the location ID.",
      "Enter the partner token and user token.",
      "Review the preview before confirming the import.",
    ],
  },
  es: {
    telegram: [
      "Abre los ajustes del canal y la lista de administradores.",
      "Añade el bot de LocalOS y dale permiso para publicar mensajes.",
      "Indica el canal en el formulario y comprueba el acceso. Para desconectar el bot, quítalo de la lista de administradores.",
    ],
    telegramPlatform: [
      "Crea una aplicación de la API de Telegram en my.telegram.org.",
      "Introduce el teléfono, el ID y la clave de la aplicación. Confirma el acceso con el código y, si hace falta, con la contraseña de verificación en dos pasos.",
      "Activa por separado el radar y los mensajes en nombre de LocalOS. Para enviar mensajes, aprueba la campaña.",
    ],
    meta: [
      "Inicia sesión con Meta.",
      "Elige una página de Facebook.",
      "Comprueba la cuenta profesional de Instagram vinculada.",
    ],
    outreach_email: [
      "Obtén los ajustes de SMTP e IMAP y una contraseña de aplicación de tu proveedor de correo.",
      "Comprueba la conexión sin enviar un correo.",
      "Activa el envío por separado. Esto también activa la comprobación de respuestas.",
    ],
    outreach_max: [
      "Introduce el número de tu cuenta personal de MAX.",
      "LocalOS añade MAX a los canales de envío manual y prepara el mensaje.",
      "Después de enviarlo, márcalo como enviado en LocalOS y registra la respuesta si la recibes.",
    ],
    vk: [
      "Abre los ajustes de la comunidad de VK y busca las claves de acceso.",
      "Crea una clave con permiso para el muro. Introduce el ID y la clave en el formulario.",
      "Comprueba la conexión. Revoca la clave en VK para retirar el acceso.",
    ],
    outreach_vk: [
      "Crea una clave de la comunidad de VK con permiso para enviar mensajes.",
      "LocalOS mostrará el nombre del remitente y comprobará el acceso sin enviar mensajes.",
      "Activa el envío por separado. Esto también activa la comprobación de respuestas.",
    ],
    whatsapp: [
      "Añade el número de teléfono de la empresa.",
      "Introduce el WABA Phone ID y el token de acceso.",
      "Comprueba el estado de la conexión antes de enviar mensajes.",
    ],
    maton: [
      "Copia la clave API de Maton.ai.",
      "Guarda la clave en LocalOS.",
      "Comprueba que el agente puede ver la conexión.",
    ],
    google_sheets: [
      "Pulsa el botón para conectar Google.",
      "Elige la cuenta que tiene acceso a la hoja de cálculo.",
      "Vuelve al agente y ejecuta una prueba segura.",
    ],
    google_business: [
      "Conecta tu cuenta de Google.",
      "Carga la lista de fichas de empresa.",
      "Elige la ficha de empresa y sincroniza los datos.",
    ],
    title: "Cómo darnos acceso",
    yandex_maps: [
      "Abre Yandex Business y selecciona la empresa o sucursal.",
      "En Accesos, añade el ID de Yandex del equipo de LocalOS con el rol de representante. Escríbenos si necesitas el ID.",
      "Dinos qué sucursal has conectado. Puedes revocar el acceso en la misma sección.",
    ],
    "2gis": [
      "Abre el panel de empresa de 2GIS y selecciona la compañía.",
      "Invita a la cuenta del equipo de LocalOS. Escríbenos si necesitas la dirección de correo.",
      "Dinos qué compañía has conectado. Comprobaremos el acceso contigo.",
    ],
    crm: [
      "Busca el ID de la sucursal.",
      "Introduce el token de socio y el token de usuario.",
      "Revisa la vista previa antes de confirmar la importación.",
    ],
  },
  fr: {
    telegram: [
      "Ouvrez les paramètres du canal et la liste des administrateurs.",
      "Ajoutez le bot LocalOS et autorisez-le à publier des messages.",
      "Indiquez le canal dans le formulaire et vérifiez l’accès. Pour déconnecter le bot, retirez-le des administrateurs.",
    ],
    telegramPlatform: [
      "Créez une application API Telegram sur my.telegram.org.",
      "Saisissez le numéro de téléphone, l’identifiant et la clé de l’application. Confirmez la connexion avec le code et, si nécessaire, le mot de passe de vérification en deux étapes.",
      "Activez séparément le radar et les messages au nom de LocalOS. La campagne doit être validée avant l’envoi.",
    ],
    meta: [
      "Connectez-vous via Meta.",
      "Sélectionnez une page Facebook.",
      "Vérifiez le compte professionnel Instagram associé.",
    ],
    outreach_email: [
      "Récupérez les paramètres SMTP et IMAP ainsi qu’un mot de passe d’application auprès de votre fournisseur de messagerie.",
      "Vérifiez la connexion sans envoyer d’e-mail.",
      "Activez l’envoi séparément. Cela active aussi la vérification des réponses.",
    ],
    outreach_max: [
      "Saisissez le numéro de votre compte MAX personnel.",
      "LocalOS ajoute MAX aux canaux d’envoi manuel et prépare le message.",
      "Après l’envoi, indiquez dans LocalOS que le message a été envoyé et consignez la réponse si vous en recevez une.",
    ],
    vk: [
      "Ouvrez les paramètres de la communauté VK et repérez les clés d’accès.",
      "Créez une clé avec accès au mur. Saisissez l’identifiant et la clé dans le formulaire.",
      "Vérifiez la connexion. Révoquez la clé dans VK pour retirer l’accès.",
    ],
    outreach_vk: [
      "Créez une clé pour la communauté VK avec le droit d’envoyer des messages.",
      "LocalOS affiche le nom de l’expéditeur et vérifie l’accès sans envoyer de message.",
      "Activez l’envoi séparément. Cela active aussi la vérification des réponses.",
    ],
    whatsapp: [
      "Ajoutez le numéro de téléphone de l’établissement.",
      "Saisissez le WABA Phone ID et le jeton d’accès.",
      "Vérifiez l’état de la connexion avant d’envoyer des messages.",
    ],
    maton: [
      "Copiez la clé API Maton.ai.",
      "Enregistrez la clé dans LocalOS.",
      "Vérifiez que l’agent voit la connexion.",
    ],
    google_sheets: [
      "Cliquez sur le bouton de connexion à Google.",
      "Choisissez le compte qui a accès à la feuille de calcul.",
      "Revenez à l’agent et lancez un test sécurisé.",
    ],
    google_business: [
      "Connectez votre compte Google.",
      "Chargez la liste des fiches d’établissement.",
      "Sélectionnez la fiche et synchronisez ses données.",
    ],
    title: "Comment nous donner accès",
    yandex_maps: [
      "Ouvrez Yandex Business et sélectionnez l’entreprise ou l’établissement.",
      "Dans Accès, ajoutez l’identifiant Yandex de l’équipe LocalOS avec le rôle de représentant. Contactez-nous si vous avez besoin de cet identifiant.",
      "Dites-nous quel établissement vous avez connecté. Vous pouvez retirer l’accès dans la même rubrique.",
    ],
    "2gis": [
      "Ouvrez l’espace professionnel 2GIS et sélectionnez l’entreprise.",
      "Invitez le compte de l’équipe LocalOS. Contactez-nous si vous avez besoin de l’adresse e-mail.",
      "Dites-nous quelle entreprise vous avez connectée. Nous vérifierons l’accès avec vous.",
    ],
    crm: [
      "Repérez l’identifiant de l’établissement.",
      "Saisissez le jeton partenaire et le jeton utilisateur.",
      "Vérifiez l’aperçu avant de confirmer l’import.",
    ],
  },
  de: {
    telegram: [
      "Öffnen Sie die Kanaleinstellungen und die Liste der Administratoren.",
      "Fügen Sie den LocalOS-Bot hinzu und erlauben Sie ihm, Nachrichten zu veröffentlichen.",
      "Geben Sie den Kanal im Formular an und prüfen Sie den Zugriff. Entfernen Sie den Bot aus der Administratorenliste, um ihn zu trennen.",
    ],
    telegramPlatform: [
      "Erstellen Sie auf my.telegram.org eine Anwendung für die Telegram-API.",
      "Geben Sie Telefonnummer, App-ID und Schlüssel ein. Bestätigen Sie die Anmeldung mit dem Code und bei Bedarf mit dem Passwort für die Zwei-Schritt-Verifizierung.",
      "Aktivieren Sie Radar und Nachrichten im Namen von LocalOS separat. Vor dem Versand muss die Kampagne freigegeben werden.",
    ],
    meta: [
      "Melden Sie sich über Meta an.",
      "Wählen Sie eine Facebook-Seite aus.",
      "Prüfen Sie das verbundene professionelle Instagram-Konto.",
    ],
    outreach_email: [
      "Holen Sie die SMTP- und IMAP-Einstellungen sowie ein App-Passwort bei Ihrem E-Mail-Anbieter.",
      "Prüfen Sie die Verbindung, ohne eine E-Mail zu senden.",
      "Aktivieren Sie den Versand separat. Dadurch wird auch die Antwortprüfung aktiviert.",
    ],
    outreach_max: [
      "Geben Sie die Nummer Ihres persönlichen MAX-Kontos ein.",
      "LocalOS fügt MAX zu den Kanälen für den manuellen Versand hinzu und bereitet die Nachricht vor.",
      "Markieren Sie die Nachricht nach dem Versand in LocalOS als gesendet und erfassen Sie eine etwaige Antwort.",
    ],
    vk: [
      "Öffnen Sie die Einstellungen der VK-Community und suchen Sie die Zugriffsschlüssel.",
      "Erstellen Sie einen Schlüssel mit Pinnwandzugriff. Geben Sie Community-ID und Schlüssel in das Formular ein.",
      "Prüfen Sie die Verbindung. Widerrufen Sie den Schlüssel in VK, um den Zugriff zu entziehen.",
    ],
    outreach_vk: [
      "Erstellen Sie einen Schlüssel für die VK-Community mit der Berechtigung zum Nachrichtenversand.",
      "LocalOS zeigt den Absendernamen an und prüft den Zugriff, ohne eine Nachricht zu senden.",
      "Aktivieren Sie den Versand separat. Dadurch wird auch die Antwortprüfung aktiviert.",
    ],
    whatsapp: [
      "Fügen Sie die Telefonnummer des Betriebs hinzu.",
      "Geben Sie die WABA Phone ID und das Zugriffstoken ein.",
      "Prüfen Sie den Verbindungsstatus vor dem Senden von Nachrichten.",
    ],
    maton: [
      "Kopieren Sie den Maton.ai-API-Schlüssel.",
      "Speichern Sie den Schlüssel in LocalOS.",
      "Prüfen Sie, ob der Agent die Verbindung sieht.",
    ],
    google_sheets: [
      "Klicken Sie auf die Schaltfläche, um Google zu verbinden.",
      "Wählen Sie das Konto mit Zugriff auf die gewünschte Tabelle.",
      "Kehren Sie zum Agenten zurück und führen Sie einen sicheren Test aus.",
    ],
    google_business: [
      "Verbinden Sie Ihr Google-Konto.",
      "Laden Sie die Liste der Unternehmensprofile.",
      "Wählen Sie das Unternehmensprofil und synchronisieren Sie die Daten.",
    ],
    title: "So erteilen Sie Zugriff",
    yandex_maps: [
      "Öffnen Sie Yandex Business und wählen Sie den Betrieb oder Standort aus.",
      "Fügen Sie unter „Zugriff“ die Yandex-ID des LocalOS-Teams mit der Rolle „Vertreter“ hinzu. Melden Sie sich bei uns, wenn Sie die ID benötigen.",
      "Teilen Sie uns mit, welchen Standort Sie verbunden haben. Den Zugriff können Sie im selben Bereich widerrufen.",
    ],
    "2gis": [
      "Öffnen Sie das 2GIS-Geschäftskonto und wählen Sie das Unternehmen aus.",
      "Laden Sie das Konto des LocalOS-Teams ein. Melden Sie sich bei uns, wenn Sie die E-Mail-Adresse benötigen.",
      "Teilen Sie uns mit, welches Unternehmen Sie verbunden haben. Wir prüfen den Zugriff gemeinsam.",
    ],
    crm: [
      "Suchen Sie die Standort-ID.",
      "Geben Sie das Partner-Token und das Benutzer-Token ein.",
      "Prüfen Sie die Vorschau, bevor Sie den Import bestätigen.",
    ],
  },
  kk: {
    telegram: [
      "Арна баптауларын және әкімшілер тізімін ашыңыз.",
      "LocalOS ботын қосып, оған хабарлама жариялау құқығын беріңіз.",
      "Арнаны формада көрсетіп, рұқсатты тексеріңіз. Ботты ажырату үшін оны әкімшілер тізімінен алып тастаңыз.",
    ],
    telegramPlatform: [
      "my.telegram.org сайтында Telegram API қолданбасын жасаңыз.",
      "Телефон нөмірін, қолданбаның ID нөмірі мен кілтін енгізіңіз. Кіруді кодпен және қажет болса, екі қадамдық тексеру құпиясөзімен растаңыз.",
      "LocalOS атынан радар мен хабарлама жіберуге бөлек рұқсат беріңіз. Жіберу үшін науқанды растау қажет.",
    ],
    meta: [
      "Meta арқылы кіріңіз.",
      "Facebook парақшасын таңдаңыз.",
      "Байланыстырылған Instagram кәсіби аккаунтын тексеріңіз.",
    ],
    outreach_email: [
      "Пошта провайдерінен SMTP және IMAP баптауларын және қолданба құпиясөзін алыңыз.",
      "Хат жібермей-ақ қосылымды тексеріңіз.",
      "Жіберуді бөлек қосыңыз. Онымен бірге жауаптарды тексеру де қосылады.",
    ],
    outreach_max: [
      "Жеке MAX аккаунтыңыздың нөмірін енгізіңіз.",
      "LocalOS MAX-ты қолмен жіберу арналарына қосып, хабарлама мәтінін дайындайды.",
      "Жіберілген хабарламаны LocalOS-та белгілеңіз. Жауап келсе, оны да тіркеңіз.",
    ],
    vk: [
      "VK қауымдастығының баптауларын ашып, кіру кілттерін табыңыз.",
      "Қабырғаға рұқсаты бар кілт жасаңыз. Қауымдастықтың ID нөмірі мен кілтін формаға енгізіңіз.",
      "Қосылымды тексеріңіз. Рұқсатты алып тастау үшін VK ішінде кілтті қайтарып алыңыз.",
    ],
    outreach_vk: [
      "VK қауымдастығына хабарлама жіберуге рұқсаты бар кілт жасаңыз.",
      "LocalOS жіберушінің атын көрсетіп, хабарлама жібермей-ақ рұқсатты тексереді.",
      "Жіберуді бөлек қосыңыз. Онымен бірге жауаптарды тексеру де қосылады.",
    ],
    whatsapp: [
      "Компанияның телефон нөмірін қосыңыз.",
      "WABA Phone ID мен рұқсат токенін енгізіңіз.",
      "Хабарлама жібермес бұрын қосылым күйін тексеріңіз.",
    ],
    maton: [
      "Maton.ai API кілтін көшіріңіз.",
      "Кілтті LocalOS-та сақтаңыз.",
      "Қосылым агентке көрінетінін тексеріңіз.",
    ],
    google_sheets: [
      "Google-ды қосу түймесін басыңыз.",
      "Қажетті кестеге рұқсаты бар аккаунтты таңдаңыз.",
      "Агентке оралып, қауіпсіз сынақты іске қосыңыз.",
    ],
    google_business: [
      "Google аккаунтыңызды қосыңыз.",
      "Бизнес карточкаларының тізімін жүктеңіз.",
      "Компания карточкасын таңдап, деректерді синхрондаңыз.",
    ],
    title: "Бізге рұқсат беру жолы",
    yandex_maps: [
      "Яндекс Бизнесті ашып, ұйымды немесе филиалды таңдаңыз.",
      "«Қолжетімділік» бөлімінде LocalOS командасының Яндекс ID нөмірін «Өкіл» рөлімен қосыңыз. ID керек болса, бізге жазыңыз.",
      "Қай филиалды қосқаныңызды айтыңыз. Рұқсатты сол бөлімде алып тастауға болады.",
    ],
    "2gis": [
      "2GIS бизнес кабинетін ашып, компанияны таңдаңыз.",
      "LocalOS командасының аккаунтын шақырыңыз. Электрондық пошта мекенжайы керек болса, бізге жазыңыз.",
      "Қай компанияны қосқаныңызды айтыңыз. Рұқсатты бірге тексереміз.",
    ],
    crm: [
      "Филиалдың ID нөмірін табыңыз.",
      "Серіктес токені мен пайдаланушы токенін енгізіңіз.",
      "Импортты растамас бұрын алдын ала көріністі тексеріңіз.",
    ],
  },
  tr: {
    telegram: [
      "Kanal ayarlarını ve yönetici listesini açın.",
      "LocalOS botunu ekleyin ve mesaj yayınlama izni verin.",
      "Kanalı forma girip erişimi kontrol edin. Botun bağlantısını kesmek için onu yönetici listesinden çıkarın.",
    ],
    telegramPlatform: [
      "my.telegram.org adresinde bir Telegram API uygulaması oluşturun.",
      "Telefon numarasını, uygulama kimliğini ve anahtarı girin. Girişi kodla ve gerekirse iki adımlı doğrulama parolasıyla onaylayın.",
      "Radar ve LocalOS adına mesajlaşmayı ayrı ayrı etkinleştirin. Gönderim için kampanya onayı gerekir.",
    ],
    meta: [
      "Meta ile giriş yapın.",
      "Bir Facebook sayfası seçin.",
      "Bağlı profesyonel Instagram hesabını kontrol edin.",
    ],
    outreach_email: [
      "E-posta sağlayıcınızdan SMTP ve IMAP ayarlarını ve uygulama şifresini alın.",
      "E-posta göndermeden bağlantıyı kontrol edin.",
      "Gönderimi ayrıca etkinleştirin. Böylece yanıt kontrolü de açılır.",
    ],
    outreach_max: [
      "Kişisel MAX hesabınızın numarasını girin.",
      "LocalOS, MAX’i elle gönderim kanallarına ekler ve mesaj taslağını hazırlar.",
      "Gönderdikten sonra mesajı LocalOS’ta gönderildi olarak işaretleyin ve varsa yanıtı kaydedin.",
    ],
    vk: [
      "VK topluluğunun ayarlarını açıp erişim anahtarlarını bulun.",
      "Duvar izni olan bir anahtar oluşturun. Formda topluluk kimliğini ve anahtarı girin.",
      "Bağlantıyı kontrol edin. Erişimi kaldırmak için anahtarı VK’de iptal edin.",
    ],
    outreach_vk: [
      "VK topluluğu için mesaj gönderme izni olan bir anahtar oluşturun.",
      "LocalOS gönderenin adını gösterir ve mesaj göndermeden erişimi kontrol eder.",
      "Gönderimi ayrıca etkinleştirin. Böylece yanıt kontrolü de açılır.",
    ],
    whatsapp: [
      "İşletmenin telefon numarasını ekleyin.",
      "WABA Phone ID ve erişim anahtarını girin.",
      "Mesaj göndermeden önce bağlantı durumunu kontrol edin.",
    ],
    maton: [
      "Maton.ai API anahtarını kopyalayın.",
      "Anahtarı LocalOS’a kaydedin.",
      "Ajanın bağlantıyı görebildiğini kontrol edin.",
    ],
    google_sheets: [
      "Google’ı bağlama düğmesine tıklayın.",
      "İlgili tabloya erişebilen hesabı seçin.",
      "Ajana dönün ve güvenli bir test çalıştırın.",
    ],
    google_business: [
      "Google hesabınızı bağlayın.",
      "İşletme profillerini yükleyin.",
      "İşletme profilini seçip verilerini eşitleyin.",
    ],
    title: "Nasıl erişim verilir?",
    yandex_maps: [
      "Yandex Business’ı açın ve işletmeyi veya şubeyi seçin.",
      "Erişim bölümünde LocalOS ekibinin Yandex kimliğini Temsilci rolüyle ekleyin. Kimliği bilmiyorsanız bize yazın.",
      "Hangi şubeyi bağladığınızı bize bildirin. Erişimi aynı bölümden kaldırabilirsiniz.",
    ],
    "2gis": [
      "2GIS işletme panelini açın ve şirketi seçin.",
      "LocalOS ekibinin hesabını davet edin. Davet e-postasına ihtiyacınız varsa bize yazın.",
      "Hangi şirketi bağladığınızı bize bildirin. Erişimi birlikte kontrol ederiz.",
    ],
    crm: [
      "Şube kimliğini bulun.",
      "İş ortağı ve kullanıcı erişim anahtarlarını girin.",
      "İçe aktarmayı onaylamadan önce önizlemeyi inceleyin.",
    ],
  },
  el: {
    telegram: [
      "Ανοίξτε τις ρυθμίσεις του καναλιού και τη λίστα διαχειριστών.",
      "Προσθέστε το bot του LocalOS και δώστε του άδεια να δημοσιεύει μηνύματα.",
      "Δηλώστε το κανάλι στη φόρμα και ελέγξτε την πρόσβαση. Για αποσύνδεση, αφαιρέστε το bot από τους διαχειριστές.",
    ],
    telegramPlatform: [
      "Δημιουργήστε εφαρμογή Telegram API στο my.telegram.org.",
      "Εισαγάγετε τον αριθμό τηλεφώνου, το ID και το κλειδί εφαρμογής. Επιβεβαιώστε τη σύνδεση με τον κωδικό και, αν χρειάζεται, τον κωδικό πρόσβασης της επαλήθευσης δύο βημάτων.",
      "Ενεργοποιήστε χωριστά το ραντάρ και τα μηνύματα εκ μέρους του LocalOS. Για αποστολή απαιτείται έγκριση της καμπάνιας.",
    ],
    meta: [
      "Συνδεθείτε μέσω Meta.",
      "Επιλέξτε σελίδα Facebook.",
      "Ελέγξτε τον συνδεδεμένο επαγγελματικό λογαριασμό Instagram.",
    ],
    outreach_email: [
      "Ζητήστε από τον πάροχο email τις ρυθμίσεις SMTP και IMAP και έναν κωδικό εφαρμογής.",
      "Ελέγξτε τη σύνδεση χωρίς να στείλετε email.",
      "Ενεργοποιήστε χωριστά την αποστολή. Έτσι ενεργοποιείται και ο έλεγχος απαντήσεων.",
    ],
    outreach_max: [
      "Εισαγάγετε τον αριθμό του προσωπικού σας λογαριασμού MAX.",
      "Το LocalOS προσθέτει το MAX στα κανάλια χειροκίνητης αποστολής και ετοιμάζει το μήνυμα.",
      "Μετά την αποστολή, σημειώστε στο LocalOS ότι το μήνυμα στάλθηκε και καταγράψτε τυχόν απάντηση.",
    ],
    vk: [
      "Ανοίξτε τις ρυθμίσεις της κοινότητας VK και βρείτε τα κλειδιά πρόσβασης.",
      "Δημιουργήστε κλειδί με πρόσβαση στον τοίχο. Εισαγάγετε το ID και το κλειδί στη φόρμα.",
      "Ελέγξτε τη σύνδεση. Για να αφαιρέσετε την πρόσβαση, ανακαλέστε το κλειδί στο VK.",
    ],
    outreach_vk: [
      "Δημιουργήστε κλειδί κοινότητας VK με δικαίωμα αποστολής μηνυμάτων.",
      "Το LocalOS εμφανίζει το όνομα του αποστολέα και ελέγχει την πρόσβαση χωρίς αποστολή μηνύματος.",
      "Ενεργοποιήστε χωριστά την αποστολή. Έτσι ενεργοποιείται και ο έλεγχος απαντήσεων.",
    ],
    whatsapp: [
      "Προσθέστε τον αριθμό τηλεφώνου της επιχείρησης.",
      "Εισαγάγετε το WABA Phone ID και το κλειδί πρόσβασης.",
      "Ελέγξτε την κατάσταση της σύνδεσης πριν στείλετε μηνύματα.",
    ],
    maton: [
      "Αντιγράψτε το κλειδί API του Maton.ai.",
      "Αποθηκεύστε το κλειδί στο LocalOS.",
      "Ελέγξτε ότι ο πράκτορας βλέπει τη σύνδεση.",
    ],
    google_sheets: [
      "Πατήστε το κουμπί σύνδεσης με το Google.",
      "Επιλέξτε τον λογαριασμό με πρόσβαση στο υπολογιστικό φύλλο.",
      "Επιστρέψτε στον πράκτορα και εκτελέστε μια ασφαλή δοκιμή.",
    ],
    google_business: [
      "Συνδέστε τον λογαριασμό σας Google.",
      "Φορτώστε τη λίστα των επιχειρηματικών προφίλ.",
      "Επιλέξτε το επιχειρηματικό προφίλ και συγχρονίστε τα δεδομένα του.",
    ],
    title: "Πώς να μας δώσετε πρόσβαση",
    yandex_maps: [
      "Ανοίξτε το Yandex Business και επιλέξτε επιχείρηση ή κατάστημα.",
      "Στην ενότητα Πρόσβαση, προσθέστε το Yandex ID της ομάδας LocalOS με ρόλο Εκπροσώπου. Επικοινωνήστε μαζί μας αν χρειάζεστε το ID.",
      "Πείτε μας ποιο κατάστημα συνδέσατε. Μπορείτε να ανακαλέσετε την πρόσβαση στην ίδια ενότητα.",
    ],
    "2gis": [
      "Ανοίξτε τον πίνακα επιχειρήσεων του 2GIS και επιλέξτε την εταιρεία.",
      "Προσκαλέστε τον λογαριασμό της ομάδας LocalOS. Επικοινωνήστε μαζί μας αν χρειάζεστε τη διεύθυνση email.",
      "Πείτε μας ποια εταιρεία συνδέσατε. Θα ελέγξουμε μαζί την πρόσβαση.",
    ],
    crm: [
      "Βρείτε το ID του καταστήματος.",
      "Εισαγάγετε το κλειδί πρόσβασης συνεργάτη και το κλειδί χρήστη.",
      "Ελέγξτε την προεπισκόπηση πριν επιβεβαιώσετε την εισαγωγή.",
    ],
  },
  ar: {
    telegram: [
      "افتح إعدادات القناة وقائمة المشرفين.",
      "أضف بوت LocalOS وامنحه صلاحية نشر الرسائل.",
      "أدخل القناة في النموذج وتحقّق من الوصول. لفصل البوت، أزله من قائمة المشرفين.",
    ],
    telegramPlatform: [
      "أنشئ تطبيقًا لواجهة Telegram API على my.telegram.org.",
      "أدخل رقم الهاتف ومعرّف التطبيق ومفتاحه. أكّد تسجيل الدخول بالرمز وبكلمة مرور التحقّق بخطوتين إذا لزم الأمر.",
      "فعّل الرادار والمراسلة باسم LocalOS بشكل منفصل. يتطلّب الإرسال الموافقة على الحملة.",
    ],
    meta: [
      "سجّل الدخول عبر Meta.",
      "اختر صفحة Facebook.",
      "تحقّق من حساب Instagram الاحترافي المرتبط.",
    ],
    outreach_email: [
      "احصل من مزوّد البريد على إعدادات SMTP وIMAP وكلمة مرور التطبيق.",
      "تحقّق من الربط دون إرسال بريد إلكتروني.",
      "فعّل الإرسال بشكل منفصل. يؤدي ذلك أيضًا إلى تفعيل فحص الردود.",
    ],
    outreach_max: [
      "أدخل رقم حسابك الشخصي على MAX.",
      "يضيف LocalOS منصة MAX إلى قنوات الإرسال اليدوي ويجهّز الرسالة.",
      "بعد الإرسال، علّم الرسالة بأنها أُرسلت في LocalOS وسجّل أي رد يصلك.",
    ],
    vk: [
      "افتح إعدادات مجتمع VK وابحث عن مفاتيح الوصول.",
      "أنشئ مفتاحًا يتيح الوصول إلى الحائط. أدخل معرّف المجتمع والمفتاح في النموذج.",
      "تحقّق من الربط. لإزالة الصلاحية، ألغِ المفتاح في VK.",
    ],
    outreach_vk: [
      "أنشئ مفتاحًا لمجتمع VK يسمح بإرسال الرسائل.",
      "يعرض LocalOS اسم المُرسل ويتحقّق من الصلاحية دون إرسال رسالة.",
      "فعّل الإرسال بشكل منفصل. يؤدي ذلك أيضًا إلى تفعيل فحص الردود.",
    ],
    whatsapp: [
      "أضف رقم هاتف النشاط التجاري.",
      "أدخل معرّف الهاتف في WABA ورمز الوصول.",
      "تحقّق من حالة الربط قبل إرسال الرسائل.",
    ],
    maton: [
      "انسخ مفتاح API لخدمة Maton.ai.",
      "احفظ المفتاح في LocalOS.",
      "تحقّق من أن الاتصال ظاهر للوكيل.",
    ],
    google_sheets: [
      "اضغط على زر الربط مع Google.",
      "اختر الحساب الذي يمكنه الوصول إلى جدول البيانات المطلوب.",
      "ارجع إلى الوكيل وشغّل اختبارًا آمنًا.",
    ],
    google_business: [
      "اربط حساب Google.",
      "حمّل قائمة الملفات التجارية.",
      "اختر ملف النشاط التجاري وزامن بياناته.",
    ],
    title: "طريقة منحنا صلاحية الوصول",
    yandex_maps: [
      "افتح Yandex Business واختر النشاط التجاري أو الفرع.",
      "في قسم الوصول، أضف معرّف Yandex لفريق LocalOS بدور الممثل. راسلنا إذا احتجت إلى المعرّف.",
      "أخبرنا بالفرع الذي ربطته. يمكنك إلغاء الصلاحية من القسم نفسه.",
    ],
    "2gis": [
      "افتح لوحة الأعمال في 2GIS واختر الشركة.",
      "ادعُ حساب فريق LocalOS. راسلنا إذا احتجت إلى عنوان البريد الإلكتروني للدعوة.",
      "أخبرنا بالشركة التي ربطتها. سنتحقّق من الوصول معك.",
    ],
    crm: [
      "اعثر على معرّف الفرع.",
      "أدخل رمز وصول الشريك ورمز وصول المستخدم.",
      "راجع المعاينة قبل تأكيد الاستيراد.",
    ],
  },
  ha: {
    telegram: [
      "Buɗe saitunan tashar da jerin masu gudanarwa.",
      "Ƙara bot ɗin LocalOS kuma ba shi izinin wallafa saƙonni.",
      "Shigar da tashar a fom, ka duba damar shiga. Don cire bot ɗin, cire shi daga jerin masu gudanarwa.",
    ],
    telegramPlatform: [
      "Ƙirƙiri manhajar Telegram API a my.telegram.org.",
      "Shigar da lambar waya, ID da maɓallin manhajar. Tabbatar da shiga da lambar tantancewa da kalmar sirrin tabbatarwa ta matakai biyu idan an buƙata.",
      "Kunna radar da aika saƙonni da sunan LocalOS dabam. Sai an amince da kamfen kafin aikawa.",
    ],
    meta: [
      "Shiga ta Meta.",
      "Zaɓi shafin Facebook.",
      "Duba asusun ƙwararru na Instagram da aka haɗa.",
    ],
    outreach_email: [
      "Nemi saitunan SMTP da IMAP da kalmar sirrin manhaja daga mai ba ka sabis na imel.",
      "Duba haɗin ba tare da aika imel ba.",
      "Kunna aikawa dabam. Hakan zai kunna duba amsoshi ma.",
    ],
    outreach_max: [
      "Shigar da lambar asusun MAX na kanka.",
      "LocalOS zai ƙara MAX a tashoshin aikawa da hannu, ya kuma shirya saƙon.",
      "Bayan aikawa, yi alama a LocalOS cewa ka aika saƙon, ka kuma rubuta amsar da ka samu.",
    ],
    vk: [
      "Buɗe saitunan al’ummar VK ka nemo maɓallan shiga.",
      "Ƙirƙiri maɓalli da damar shiga bangon wallafa. Shigar da ID na al’umma da maɓallin a fom.",
      "Duba haɗin. Don cire damar shiga, soke maɓallin a VK.",
    ],
    outreach_vk: [
      "Ƙirƙiri maɓallin al’ummar VK da izinin aika saƙonni.",
      "LocalOS zai nuna sunan mai aikawa ya duba damar ba tare da aika saƙo ba.",
      "Kunna aikawa dabam. Hakan zai kunna duba amsoshi ma.",
    ],
    whatsapp: [
      "Ƙara lambar wayar kasuwancin.",
      "Shigar da WABA Phone ID da maɓallin shiga.",
      "Duba matsayin haɗin kafin aika saƙonni.",
    ],
    maton: [
      "Kwafi maɓallin API na Maton.ai.",
      "Adana maɓallin a LocalOS.",
      "Duba ko wakilin yana ganin haɗin.",
    ],
    google_sheets: [
      "Danna maɓallin haɗa Google.",
      "Zaɓi asusun da ke da damar shiga teburin bayanan da kake buƙata.",
      "Koma wajen wakilin, ka gudanar da gwaji cikin aminci.",
    ],
    google_business: [
      "Haɗa asusun Google ɗinka.",
      "Loda jerin shafukan kasuwanci.",
      "Zaɓi shafin kasuwancin, ka daidaita bayanansa.",
    ],
    title: "Yadda za ka ba mu damar shiga",
    yandex_maps: [
      "Buɗe Yandex Business ka zaɓi kasuwanci ko reshe.",
      "A sashen damar shiga, ƙara Yandex ID na ƙungiyar LocalOS da matsayin wakili. Tuntuɓe mu idan kana buƙatar ID ɗin.",
      "Faɗa mana reshen da ka haɗa. Za ka iya cire damar a wannan sashe.",
    ],
    "2gis": [
      "Buɗe shafin kasuwanci na 2GIS ka zaɓi kamfani.",
      "Gayyaci asusun ƙungiyar LocalOS. Tuntuɓe mu idan kana buƙatar adireshin imel don gayyatar.",
      "Faɗa mana kamfanin da ka haɗa. Za mu duba damar tare da kai.",
    ],
    crm: [
      "Nemo ID na reshe.",
      "Shigar da maɓallin shiga na abokin hulɗa da na mai amfani.",
      "Duba bayanan kafin ka tabbatar da shigo da su.",
    ],
  },
  hy: {
    telegram: [
      "Բացեք ալիքի կարգավորումները և ադմինիստրատորների ցանկը։",
      "Ավելացրեք LocalOS բոտը և թույլատրեք նրան հրապարակել հաղորդագրություններ։",
      "Ձևում նշեք ալիքը և ստուգեք հասանելիությունը։ Բոտն անջատելու համար հեռացրեք այն ադմինիստրատորների ցանկից։",
    ],
    telegramPlatform: [
      "Ստեղծեք Telegram API հավելված my.telegram.org կայքում։",
      "Մուտքագրեք հեռախոսահամարը, հավելվածի ID-ն ու բանալին։ Հաստատեք մուտքը կոդով և անհրաժեշտության դեպքում՝ երկքայլ ստուգման գաղտնաբառով։",
      "Առանձին թույլատրեք ռադարը և LocalOS-ի անունից հաղորդագրությունները։ Ուղարկելուց առաջ հաստատեք արշավը։",
    ],
    meta: [
      "Մուտք գործեք Meta-ի միջոցով։",
      "Ընտրեք Facebook-ի էջը։",
      "Ստուգեք կապակցված մասնագիտական Instagram հաշիվը։",
    ],
    outreach_email: [
      "Փոստի մատակարարից վերցրեք SMTP-ի և IMAP-ի կարգավորումներն ու հավելվածի գաղտնաբառը։",
      "Ստուգեք կապը՝ առանց նամակ ուղարկելու։",
      "Ուղարկումն ակտիվացրեք առանձին։ Դրանով կակտիվանա նաև պատասխանների ստուգումը։",
    ],
    outreach_max: [
      "Մուտքագրեք ձեր անձնական MAX հաշվի համարը։",
      "LocalOS-ը MAX-ը կավելացնի ձեռքով ուղարկման ալիքների ցանկում և կպատրաստի հաղորդագրությունը։",
      "Ուղարկելուց հետո LocalOS-ում նշեք, որ հաղորդագրությունն ուղարկվել է, և գրանցեք պատասխանը, եթե այն ստանաք։",
    ],
    vk: [
      "Բացեք VK համայնքի կարգավորումները և գտեք մուտքի բանալիները։",
      "Ստեղծեք պատին հասանելիություն ունեցող բանալի։ Ձևում մուտքագրեք համայնքի ID-ն ու բանալին։",
      "Ստուգեք կապը։ Հասանելիությունը հեռացնելու համար չեղարկեք բանալին VK-ում։",
    ],
    outreach_vk: [
      "Ստեղծեք VK համայնքի բանալի՝ հաղորդագրություններ ուղարկելու իրավունքով։",
      "LocalOS-ը ցույց կտա ուղարկողի անունը և կստուգի հասանելիությունը՝ առանց հաղորդագրություն ուղարկելու։",
      "Ուղարկումն ակտիվացրեք առանձին։ Դրանով կակտիվանա նաև պատասխանների ստուգումը։",
    ],
    whatsapp: [
      "Ավելացրեք բիզնեսի հեռախոսահամարը։",
      "Մուտքագրեք WABA Phone ID-ն և մուտքի թոքենը։",
      "Հաղորդագրություններ ուղարկելուց առաջ ստուգեք կապի վիճակը։",
    ],
    maton: [
      "Պատճենեք Maton.ai-ի API բանալին։",
      "Պահպանեք բանալին LocalOS-ում։",
      "Ստուգեք, որ գործակալը տեսնում է կապը։",
    ],
    google_sheets: [
      "Սեղմեք Google-ը միացնելու կոճակը։",
      "Ընտրեք այն հաշիվը, որին հասանելի է անհրաժեշտ աղյուսակը։",
      "Վերադարձեք գործակալի մոտ և գործարկեք անվտանգ փորձարկում։",
    ],
    google_business: [
      "Միացրեք ձեր Google հաշիվը։",
      "Բեռնեք ընկերությունների էջերի ցանկը։",
      "Ընտրեք ընկերության էջը և համաժամացրեք տվյալները։",
    ],
    title: "Ինչպես մեզ հասանելիություն տալ",
    yandex_maps: [
      "Բացեք Yandex Business-ը և ընտրեք ընկերությունը կամ մասնաճյուղը։",
      "Հասանելիության բաժնում ավելացրեք LocalOS թիմի Yandex ID-ն ներկայացուցչի դերով։ Գրեք մեզ, եթե ID-ն չունեք։",
      "Հայտնեք՝ որ մասնաճյուղն եք միացրել։ Հասանելիությունը կարող եք չեղարկել նույն բաժնից։",
    ],
    "2gis": [
      "Բացեք 2GIS-ի բիզնեսի էջը և ընտրեք ընկերությունը։",
      "Հրավիրեք LocalOS թիմի հաշիվը։ Գրեք մեզ, եթե հրավերի համար էլ․ հասցեն չունեք։",
      "Հայտնեք՝ որ ընկերությունն եք միացրել։ Հասանելիությունը միասին կստուգենք։",
    ],
    crm: [
      "Գտեք մասնաճյուղի ID-ն։",
      "Մուտքագրեք գործընկերոջ և օգտվողի թոքենները։",
      "Դիտեք նախադիտումը՝ ներմուծումը հաստատելուց առաջ։",
    ],
  },
  th: {
    telegram: [
      "เปิดการตั้งค่าช่องและรายชื่อผู้ดูแล",
      "เพิ่มบอต LocalOS แล้วให้สิทธิ์เผยแพร่ข้อความ",
      "ระบุช่องในแบบฟอร์มแล้วตรวจสิทธิ์ หากต้องการยกเลิกการเชื่อมต่อ ให้นำบอตออกจากรายชื่อผู้ดูแล",
    ],
    telegramPlatform: [
      "สร้างแอป Telegram API ที่ my.telegram.org",
      "กรอกเบอร์โทร ID แอป และคีย์ ยืนยันการเข้าสู่ระบบด้วยรหัส และใช้รหัสผ่านการยืนยันสองขั้นตอนหากจำเป็น",
      "เปิดใช้เรดาร์และการส่งข้อความในนาม LocalOS แยกกัน ต้องอนุมัติแคมเปญก่อนส่ง",
    ],
    meta: [
      "เข้าสู่ระบบผ่าน Meta",
      "เลือกเพจ Facebook",
      "ตรวจสอบบัญชี Instagram แบบมืออาชีพที่เชื่อมไว้",
    ],
    outreach_email: [
      "ขอการตั้งค่า SMTP และ IMAP รวมถึงรหัสผ่านแอปจากผู้ให้บริการอีเมล",
      "ตรวจสอบการเชื่อมต่อโดยไม่ส่งอีเมล",
      "เปิดใช้การส่งแยกต่างหาก ระบบจะเปิดการตรวจสอบการตอบกลับด้วย",
    ],
    outreach_max: [
      "กรอกหมายเลขบัญชี MAX ส่วนตัว",
      "LocalOS จะเพิ่ม MAX ในช่องทางสำหรับส่งเองและร่างข้อความให้",
      "หลังส่ง ให้ทำเครื่องหมายใน LocalOS ว่าส่งแล้ว และบันทึกการตอบกลับถ้ามี",
    ],
    vk: [
      "เปิดการตั้งค่าชุมชน VK แล้วไปที่คีย์เข้าถึง",
      "สร้างคีย์ที่มีสิทธิ์เข้าถึงวอลล์ แล้วกรอก ID ชุมชนและคีย์ในแบบฟอร์ม",
      "ตรวจสอบการเชื่อมต่อ หากต้องการถอนสิทธิ์ ให้เพิกถอนคีย์ใน VK",
    ],
    outreach_vk: [
      "สร้างคีย์ของชุมชน VK ที่มีสิทธิ์ส่งข้อความ",
      "LocalOS จะแสดงชื่อผู้ส่งและตรวจสอบสิทธิ์โดยไม่ส่งข้อความ",
      "เปิดใช้การส่งแยกต่างหาก ระบบจะเปิดการตรวจสอบการตอบกลับด้วย",
    ],
    whatsapp: [
      "เพิ่มเบอร์โทรศัพท์ของธุรกิจ",
      "กรอก WABA Phone ID และโทเค็นการเข้าถึง",
      "ตรวจสถานะการเชื่อมต่อก่อนส่งข้อความ",
    ],
    maton: [
      "คัดลอกคีย์ API ของ Maton.ai",
      "บันทึกคีย์ใน LocalOS",
      "ตรวจว่าเอเจนต์เห็นการเชื่อมต่อ",
    ],
    google_sheets: [
      "กดปุ่มเชื่อมต่อ Google",
      "เลือกบัญชีที่มีสิทธิ์เข้าถึงสเปรดชีตที่ต้องการ",
      "กลับไปที่เอเจนต์แล้วเริ่มการทดสอบแบบปลอดภัย",
    ],
    google_business: [
      "เชื่อมบัญชี Google ของคุณ",
      "โหลดรายชื่อโปรไฟล์ธุรกิจ",
      "เลือกโปรไฟล์ธุรกิจแล้วซิงค์ข้อมูล",
    ],
    title: "วิธีให้สิทธิ์เข้าถึง",
    yandex_maps: [
      "เปิด Yandex Business แล้วเลือกธุรกิจหรือสาขา",
      "ในส่วนการเข้าถึง ให้เพิ่ม Yandex ID ของทีม LocalOS ด้วยบทบาทตัวแทน ติดต่อเราหากยังไม่มี ID",
      "บอกเราว่าเชื่อมสาขาไหน คุณยกเลิกสิทธิ์ได้ในส่วนเดิม",
    ],
    "2gis": [
      "เปิดแดชบอร์ดธุรกิจของ 2GIS แล้วเลือกบริษัท",
      "เชิญบัญชีของทีม LocalOS ติดต่อเราหากต้องการอีเมลสำหรับส่งคำเชิญ",
      "บอกเราว่าเชื่อมบริษัทไหน เราจะตรวจสอบสิทธิ์ไปพร้อมกับคุณ",
    ],
    crm: [
      "หา ID สาขา",
      "กรอกโทเค็นพาร์ตเนอร์และโทเค็นผู้ใช้",
      "ตรวจสอบตัวอย่างก่อนยืนยันการนำเข้า",
    ],
  },
};

export const integrationSetupLabels: Record<Language, readonly [
  backToLead: string, selectBusiness: string, facebookPage: string,
]> = {
  ru: ["Вернуться к выбранному лиду", "Сначала выберите бизнес.", "Страница Facebook"],
  en: ["Back to the selected lead", "Select a business first.", "Facebook Page"],
  es: ["Volver al contacto seleccionado", "Elige primero un negocio.", "Página de Facebook"],
  fr: ["Revenir au prospect sélectionné", "Sélectionnez d’abord un établissement.", "Page Facebook"],
  de: ["Zurück zum ausgewählten Lead", "Wählen Sie zuerst ein Unternehmen aus.", "Facebook-Seite"],
  el: ["Επιστροφή στον επιλεγμένο υποψήφιο πελάτη", "Επιλέξτε πρώτα μια επιχείρηση.", "Σελίδα Facebook"],
  tr: ["Seçili potansiyel müşteriye dön", "Önce bir işletme seçin.", "Facebook Sayfası"],
  ar: ["العودة إلى العميل المحتمل المحدد", "اختر نشاطًا تجاريًا أولًا.", "صفحة فيسبوك"],
  th: ["กลับไปยังผู้มุ่งหวังที่เลือกไว้", "เลือกธุรกิจก่อน", "เพจ Facebook"],
  hy: ["Վերադառնալ ընտրված հավանական հաճախորդին", "Նախ ընտրեք բիզնեսը։", "Facebook-ի էջ"],
  ha: ["Komawa ga abokin cinikin da aka zaɓa", "Da farko, zaɓi kasuwanci.", "Shafin Facebook"],
  kk: ["Таңдалған ықтимал клиентке оралу", "Алдымен бизнесті таңдаңыз.", "Facebook парақшасы"],
};
