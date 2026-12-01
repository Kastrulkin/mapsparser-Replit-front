import type { Language } from './LanguageContext.logic';

type LoginCopy = {
  loginTitle: string;
  registerTitle: string;
  resetTitle: string;
  journeyTitle: string;
  loginSubtitle: string;
  loginTab: string;
  registerTab: string;
  resetTab: string;
  loginError: string;
  registerError: string;
  registrationFailed: string;
  registerRequired: string;
  businessRequired: string;
  consentRequired: string;
  consentText: string;
  policyLabel: string;
  registerSuccess: string;
  registerPending: string;
  resetSent: string;
  resetError: string;
  resetFailed: string;
  email: string;
  password: string;
  personalData: string;
  businessData: string;
  name: string;
  phone: string;
  businessName: string;
  address: string;
  addressPlaceholder: string;
  city: string;
  country: string;
  countryPlaceholder: string;
  countryHint: string;
  signIn: string;
  signingIn: string;
  signUp: string;
  signingUp: string;
  postRegisterHint: string;
  checkEmailHint: string;
  accountCreated: string;
  emailDeliveryFailed: string;
  journeyUnavailableHint: string;
  continueWithoutJourney: string;
  resendVerification: string;
  resendVerificationDone: string;
  resendVerificationFailed: string;
  sendReset: string;
  sendingReset: string;
  mapLinkAddressError: string;
  mapLinkCityError: string;
  journeyResultTitle: string;
  journeyResultText: string;
};

const ru: LoginCopy = {
  accountCreated: "Аккаунт и бизнес созданы",
  emailDeliveryFailed: "Аккаунт создан, но письмо подтверждения не отправлено. Отправьте его ещё раз.",
  journeyUnavailableHint: "Персональная ссылка больше недоступна. Можно зарегистрироваться без неё: введённые данные сохранятся, а предложение по ссылке не будет перенесено.",
  continueWithoutJourney: "Продолжить без персональной ссылки",
  loginTitle: 'Вход в систему', registerTitle: 'Регистрация', resetTitle: 'Восстановление пароля', journeyTitle: 'Завершите первое действие', loginSubtitle: 'Новые клиенты для вашего бизнеса',
  loginTab: 'Вход', registerTab: 'Регистрация', resetTab: 'Восстановление', loginError: 'Ошибка входа: ', registerError: 'Ошибка регистрации: ', registrationFailed: 'Ошибка регистрации',
  registerRequired: 'Email и пароль обязательны', businessRequired: 'Название бизнеса, адрес и город обязательны', consentRequired: 'Нужно согласие на обработку персональных данных',
  consentText: 'Я согласен на обработку персональных данных и принимаю политику сервиса', policyLabel: 'Политика обработки персональных данных',
  registerSuccess: 'Регистрация почти завершена. Проверьте почту и подтвердите email.', registerPending: 'Бизнес создан и ожидает модерации. Осталось подтвердить email по письму.',
  resetSent: 'Инструкции по восстановлению пароля отправлены на email. Проверьте почту!', resetError: 'Ошибка восстановления пароля: ', resetFailed: 'Ошибка восстановления пароля',
  email: 'Email', password: 'Пароль', personalData: 'Личные данные', businessData: 'Данные бизнеса', name: 'Имя', phone: 'Телефон', businessName: 'Название бизнеса *',
  address: 'Адрес *', addressPlaceholder: 'Например: Невский проспект, 10', city: 'Город *', country: 'Страна', countryPlaceholder: 'Начните вводить название страны',
  countryHint: 'Можно выбрать из списка или вписать страну вручную.', signIn: 'Войти', signingIn: 'Вход...', signUp: 'Зарегистрироваться', signingUp: 'Регистрация...',
  postRegisterHint: 'После подтверждения email откроется кабинет: можно заполнить профиль и добавить ссылку на компанию. Платные действия включаются отдельно.',
  checkEmailHint: 'Мы отправили письмо со ссылкой подтверждения. После подтверждения email вы автоматически войдёте в кабинет без оплаты.',
  resendVerification: 'Отправить письмо ещё раз', resendVerificationDone: 'Письмо подтверждения отправлено повторно.', resendVerificationFailed: 'Не удалось отправить письмо повторно',
  sendReset: 'Восстановить пароль', sendingReset: 'Отправка...', mapLinkAddressError: 'Поле «Адрес» не должно содержать ссылку на карту', mapLinkCityError: 'Поле «Город» не должно содержать ссылку на карту',
  journeyResultTitle: 'Выбранное направление сохранено', journeyResultText: 'После регистрации откроется нужный раздел LocalOS.',
};

const en: LoginCopy = {
  accountCreated: "Account and business created",
  emailDeliveryFailed: "Your account was created, but the confirmation email was not sent. Please try sending it again.",
  journeyUnavailableHint: "This personal link is no longer available. You can register without it: your entered details will be kept, but the linked offer will not be transferred.",
  continueWithoutJourney: "Continue without the personal link",
  loginTitle: 'Sign in', registerTitle: 'Create an account', resetTitle: 'Reset your password', journeyTitle: 'Complete your first action', loginSubtitle: 'New clients for your business',
  loginTab: 'Login', registerTab: 'Register', resetTab: 'Reset', loginError: 'Sign-in error: ', registerError: 'Registration error: ', registrationFailed: 'Registration failed',
  registerRequired: 'Email and password are required', businessRequired: 'Business name, address, and city are required', consentRequired: 'Personal data consent is required',
  consentText: 'I agree to personal data processing and accept the service policy', policyLabel: 'Personal data policy',
  registerSuccess: 'Registration is almost complete. Check your email and confirm it.', registerPending: 'Your business is pending moderation. Confirm your email to continue.',
  resetSent: 'Password reset instructions were sent to your email.', resetError: 'Password reset error: ', resetFailed: 'Password reset failed',
  email: 'Email', password: 'Password', personalData: 'Personal details', businessData: 'Business details', name: 'Name', phone: 'Phone', businessName: 'Business name *',
  address: 'Address *', addressPlaceholder: 'Example: 123 Main St', city: 'City *', country: 'Country', countryPlaceholder: 'Start typing a country',
  countryHint: 'Choose from the list or enter the country manually.', signIn: 'Sign in', signingIn: 'Signing in...', signUp: 'Sign up', signingUp: 'Registering...',
  postRegisterHint: 'After email confirmation you can fill in your profile and add a company link. Paid actions are enabled separately.',
  checkEmailHint: 'We sent a confirmation link. After confirming the email you will be signed in without payment.',
  resendVerification: 'Send email again', resendVerificationDone: 'Confirmation email was sent again.', resendVerificationFailed: 'Could not resend the email',
  sendReset: 'Reset password', sendingReset: 'Sending...', mapLinkAddressError: 'The address field must not contain a map link', mapLinkCityError: 'The city field must not contain a map link',
  journeyResultTitle: 'Your chosen direction is saved', journeyResultText: 'The relevant LocalOS section will open after registration.',
};

const hy: LoginCopy = {
  accountCreated: "Հաշիվը և բիզնեսը ստեղծված են",
  emailDeliveryFailed: "Հաշիվը ստեղծվել է, բայց հաստատման նամակը չի ուղարկվել։ Փորձեք նորից ուղարկել։",
  journeyUnavailableHint: "Անձնական հղումն այլևս հասանելի չէ։ Կարող եք գրանցվել առանց դրա․ մուտքագրված տվյալները կպահպանվեն, իսկ հղման առաջարկը չի փոխանցվի։",
  continueWithoutJourney: "Շարունակել առանց անձնական հղման",
  loginTitle: "Մուտք գործեք", registerTitle: "Ստեղծեք հաշիվ", resetTitle: "Վերականգնել ձեր գաղտնաբառը", journeyTitle: "Կատարեք ձեր առաջին գործողությունը", loginSubtitle: "Նոր հաճախորդներ ձեր բիզնեսի համար",
  loginTab: "Մուտք գործել", registerTab: "Գրանցվել", resetTab: "Վերականգնել", loginError: "Մուտքի սխալ.", registerError: "Գրանցման սխալ.", registrationFailed: "Գրանցումը ձախողվեց",
  registerRequired: "Պահանջվում է էլ.փոստ և գաղտնաբառը", businessRequired: "Բիզնեսի անվանումը, հասցեն և քաղաքը պարտադիր են", consentRequired: "Անձնական տվյալների համաձայնությունը պարտադիր է",
  consentText: "Ես համաձայն եմ անձնական տվյալների մշակմանը և ընդունում եմ ծառայության քաղաքականությունը", policyLabel: "Անձնական տվյալների քաղաքականություն",
  registerSuccess: "Գրանցումը գրեթե ավարտված է։ Ստուգեք ձեր էլ.փոստը և հաստատեք այն:", registerPending: "Ձեր բիզնեսը սպասվում է հսկողության: Շարունակելու համար հաստատեք ձեր էլ.",
  resetSent: "Գաղտնաբառի վերակայման հրահանգները ուղարկվել են ձեր էլ.", resetError: "Գաղտնաբառի վերակայման սխալ.", resetFailed: "Գաղտնաբառի վերականգնումը ձախողվեց",
  email: "Էլ", password: "Գաղտնաբառ", personalData: "Անձնական տվյալներ", businessData: "Բիզնեսի մանրամասները", name: "Անուն", phone: "Հեռախոս", businessName: "Ձեռնարկության անվանումը *",
  address: "Հասցե *", addressPlaceholder: "Օրինակ՝ 123 Main St", city: "Քաղաք *", country: "Երկիր", countryPlaceholder: "Սկսեք մուտքագրել երկիր",
  countryHint: "Ընտրեք ցանկից կամ մուտքագրեք երկիրը ձեռքով:", signIn: "Մուտք գործեք", signingIn: "Մուտք գործել...", signUp: "Գրանցվեք", signingUp: "Գրանցվում է...",
  postRegisterHint: "Էլփոստի հաստատումից հետո կարող եք լրացնել ձեր պրոֆիլը և ավելացնել ընկերության հղումը: Վճարովի գործողությունները միացված են առանձին:",
  checkEmailHint: "Մենք ուղարկել ենք հաստատման հղում: Էլփոստը հաստատելուց հետո դուք մուտք կգործեք առանց վճարման:",
  resendVerification: "Նորից էլփոստ ուղարկեք", resendVerificationDone: "Հաստատման նամակը կրկին ուղարկվել է:", resendVerificationFailed: "Չհաջողվեց նորից ուղարկել էլ",
  sendReset: "Վերականգնել գաղտնաբառը", sendingReset: "Ուղարկում...", mapLinkAddressError: "Հասցեի դաշտը չպետք է պարունակի քարտեզի հղում", mapLinkCityError: "Քաղաքի դաշտը չպետք է պարունակի քարտեզի հղում",
  journeyResultTitle: "Ձեր ընտրած ուղղությունը պահպանված է", journeyResultText: "Գրանցվելուց հետո կբացվի համապատասխան LocalOS բաժինը։",
};
const kk: LoginCopy = {
  accountCreated: "Тіркелгі мен бизнес құрылды",
  emailDeliveryFailed: "Тіркелгі құрылды, бірақ растау хаты жіберілмеді. Қайта жіберіп көріңіз.",
  journeyUnavailableHint: "Жеке сілтеме енді қолжетімсіз. Онсыз тіркелуге болады: енгізілген деректер сақталады, ал сілтемедегі ұсыныс көшірілмейді.",
  continueWithoutJourney: "Жеке сілтемесіз жалғастыру",
  loginTitle: "Жүйеге кіру", registerTitle: "Тіркеу", resetTitle: "Құпия сөзді қалпына келтіру", journeyTitle: "Бірінші әрекетті орындаңыз", loginSubtitle: "Сіздің бизнесіңіз үшін жаңа клиенттер",
  loginTab: "Жүйеге кіру", registerTab: "Тіркеу", resetTab: "Қалпына келтіру", loginError: "Жүйеге кіру қатесі:", registerError: "Тіркеу қатесі:", registrationFailed: "Тіркеу қатесі",
  registerRequired: "Электрондық пошта мен құпия сөз қажет", businessRequired: "Кәсіпорын атауы, мекенжайы және қаласы қажет", consentRequired: "Жеке деректерді өңдеуге келісім қажет",
  consentText: "Мен жеке деректерді өңдеуге келісемін және қызмет көрсету саясатын қабылдаймын", policyLabel: "Жеке деректерді өңдеу саясаты",
  registerSuccess: "Тіркелу аяқталуға жақын. Поштаңызды тексеріп, электрондық поштаңызды растаңыз.", registerPending: "Бизнес құрылды және модерацияны күтуде. Электрондық поштаңызды электрондық пошта арқылы растау ғана қалады.",
  resetSent: "Құпия сөзді қалпына келтіру нұсқаулары электрондық пошта арқылы жіберілді. Поштаңызды тексеріңіз!", resetError: "Құпия сөзді қалпына келтіру қатесі:", resetFailed: "Құпия сөзді қалпына келтіру қатесі",
  email: 'Email', password: "Құпия сөз", personalData: "Жеке ақпарат", businessData: "Іскерлік деректер", name: "Аты", phone: "Телефон", businessName: "Кәсіпорын атауы *",
  address: "Мекенжай *", addressPlaceholder: "Мысалы: Невский даңғылы, 10", city: "Қала *", country: "Ел", countryPlaceholder: "Ел атауын теруді бастаңыз",
  countryHint: "Тізімнен таңдауға немесе елді қолмен енгізуге болады.", signIn: "Жүйеге кіру", signingIn: "Жүйеге кіру...", signUp: "Тіркелу", signingUp: "Тіркелу...",
  postRegisterHint: "Электрондық поштаңызды растағаннан кейін тіркелгіңіз ашылады: профиліңізді толтырып, компанияға сілтеме қоса аласыз. Ақылы әрекеттер бөлек қосылады.",
  checkEmailHint: "Біз растау сілтемесі бар электрондық хат жібердік. Электрондық поштаңызды растағаннан кейін сіз автоматты түрде төлемсіз тіркелгіңізге кіресіз.",
  resendVerification: "Хатты қайта жіберіңіз", resendVerificationDone: "Растау электрондық поштасы қайта жіберілді.", resendVerificationFailed: "Электрондық поштаны қайта жіберу мүмкін болмады",
  sendReset: "Құпия сөзді қалпына келтіру", sendingReset: "Жіберілуде...", mapLinkAddressError: "«Мекенжай» өрісінде картаға сілтеме болмауы керек", mapLinkCityError: "«Қала» өрісінде картаға сілтеме болмауы керек",
  journeyResultTitle: "Таңдалған бағыт сақталады", journeyResultText: "Тіркелгеннен кейін қажетті LocalOS бөлімі ашылады.",
};

const es: LoginCopy = {
  accountCreated: "Cuenta y negocio creados",
  emailDeliveryFailed: "Tu cuenta se ha creado, pero no se ha enviado el email de confirmación. Intenta enviarlo de nuevo.",
  journeyUnavailableHint: "Este enlace personal ya no está disponible. Puedes registrarte sin él: se conservarán tus datos, pero no se transferirá la oferta del enlace.",
  continueWithoutJourney: "Continuar sin el enlace personal",
  loginTitle: 'Iniciar sesión', registerTitle: 'Crea tu cuenta', resetTitle: 'Recupera tu contraseña', journeyTitle: 'Completa el primer paso', loginSubtitle: 'Más clientes para tu negocio',
  loginTab: 'Acceso', registerTab: 'Registro', resetTab: 'Recuperar', loginError: 'Error al iniciar sesión: ', registerError: 'Error al registrarse: ', registrationFailed: 'No se pudo completar el registro',
  registerRequired: 'El email y la contraseña son obligatorios', businessRequired: 'El nombre del negocio, la dirección y la ciudad son obligatorios', consentRequired: 'Debes aceptar el tratamiento de datos personales',
  consentText: 'Acepto el tratamiento de mis datos personales y la política del servicio', policyLabel: 'Política de tratamiento de datos personales',
  registerSuccess: 'El registro está casi terminado. Revisa tu email y confírmalo.', registerPending: 'El negocio está pendiente de moderación. Confirma tu email para continuar.',
  resetSent: 'Te hemos enviado por email las instrucciones para recuperar la contraseña.', resetError: 'Error al recuperar la contraseña: ', resetFailed: 'No se pudo recuperar la contraseña',
  email: 'Email', password: 'Contraseña', personalData: 'Datos personales', businessData: 'Datos del negocio', name: 'Nombre', phone: 'Teléfono', businessName: 'Nombre del negocio *',
  address: 'Dirección *', addressPlaceholder: 'Ejemplo: Gran Vía, 10', city: 'Ciudad *', country: 'País', countryPlaceholder: 'Empieza a escribir un país',
  countryHint: 'Elige un país de la lista o escríbelo.', signIn: 'Entrar', signingIn: 'Entrando...', signUp: 'Registrarse', signingUp: 'Registrando...',
  postRegisterHint: 'Después de confirmar el email podrás completar el perfil y añadir el enlace de tu negocio. Las funciones de pago se activan por separado.',
  checkEmailHint: 'Te hemos enviado un enlace de confirmación. Después de confirmar el email entrarás automáticamente en el panel.',
  resendVerification: 'Volver a enviar el email', resendVerificationDone: 'El email de confirmación se ha enviado de nuevo.', resendVerificationFailed: 'No se pudo volver a enviar el email',
  sendReset: 'Recuperar contraseña', sendingReset: 'Enviando...', mapLinkAddressError: 'El campo «Dirección» no debe contener un enlace a un mapa', mapLinkCityError: 'El campo «Ciudad» no debe contener un enlace a un mapa',
  journeyResultTitle: 'Hemos guardado la dirección elegida', journeyResultText: 'Después del registro se abrirá la sección correspondiente de LocalOS.',
};

const fr: LoginCopy = {
  loginTitle: "Connexion",
  registerTitle: "Créer un compte",
  resetTitle: "Réinitialiser le mot de passe",
  journeyTitle: "Terminez la première étape",
  loginSubtitle: "Attirez de nouveaux clients",
  loginTab: "Connexion",
  registerTab: "Inscription",
  resetTab: "Mot de passe oublié",
  loginError: "Échec de la connexion : ",
  registerError: "Échec de l’inscription : ",
  registrationFailed: "Impossible de terminer l’inscription",
  registerRequired: "L’adresse e-mail et le mot de passe sont obligatoires",
  businessRequired: "Le nom, l’adresse et la ville de l’entreprise sont obligatoires",
  consentRequired: "Vous devez accepter le traitement de vos données personnelles",
  consentText: "J’accepte le traitement de mes données personnelles et la politique du service",
  policyLabel: "Politique de traitement des données personnelles",
  registerSuccess: "Votre inscription est presque terminée. Confirmez votre adresse e-mail.",
  registerPending: "Votre entreprise est en cours de validation. Confirmez votre adresse e-mail pour continuer.",
  resetSent: "Les instructions de réinitialisation vous ont été envoyées par e-mail.",
  resetError: "Échec de la réinitialisation : ",
  resetFailed: "Impossible de réinitialiser le mot de passe",
  email: "Adresse e-mail",
  password: "Mot de passe",
  personalData: "Informations personnelles",
  businessData: "Informations sur l’entreprise",
  name: "Nom",
  phone: "Téléphone",
  businessName: "Nom de l’entreprise *",
  address: "Adresse *",
  addressPlaceholder: "Ex. : 10 rue de Rivoli",
  city: "Ville *",
  country: "Pays",
  countryPlaceholder: "Saisissez le nom d’un pays",
  countryHint: "Choisissez un pays dans la liste ou saisissez son nom.",
  signIn: "Se connecter",
  signingIn: "Connexion en cours…",
  signUp: "Créer mon compte",
  signingUp: "Inscription en cours…",
  postRegisterHint: "Après avoir confirmé votre adresse, vous pourrez compléter votre profil et ajouter un lien vers votre entreprise. Les fonctionnalités payantes s’activent séparément.",
  checkEmailHint: "Nous vous avons envoyé un lien de confirmation. Une fois votre adresse confirmée, vous serez connecté automatiquement.",
  accountCreated: "Votre compte et votre entreprise ont été créés",
  emailDeliveryFailed: "Votre compte a été créé, mais l’e-mail de confirmation n’a pas pu être envoyé. Demandez un nouvel envoi.",
  journeyUnavailableHint: "Votre lien personnel n’est plus disponible. Vous pouvez continuer l’inscription avec les informations déjà saisies.",
  continueWithoutJourney: "Continuer sans le lien personnel",
  resendVerification: "Renvoyer l’e-mail",
  resendVerificationDone: "L’e-mail de confirmation a été renvoyé.",
  resendVerificationFailed: "Impossible de renvoyer l’e-mail",
  sendReset: "Envoyer le lien de réinitialisation",
  sendingReset: "Envoi en cours…",
  mapLinkAddressError: "Saisissez une adresse plutôt qu’un lien vers une carte.",
  mapLinkCityError: "Saisissez le nom de la ville plutôt qu’un lien vers une carte.",
  journeyResultTitle: "Votre choix a été enregistré",
  journeyResultText: "Après l’inscription, la rubrique correspondante s’ouvrira dans LocalOS.",
};

const de: LoginCopy = {
  loginTitle: "Anmelden",
  registerTitle: "Konto erstellen",
  resetTitle: "Passwort zurücksetzen",
  journeyTitle: "Schließen Sie den ersten Schritt ab",
  loginSubtitle: "Gewinnen Sie neue Kunden für Ihr Unternehmen",
  loginTab: "Anmelden",
  registerTab: "Registrieren",
  resetTab: "Passwort vergessen",
  loginError: "Anmeldung fehlgeschlagen: ",
  registerError: "Registrierung fehlgeschlagen: ",
  registrationFailed: "Die Registrierung konnte nicht abgeschlossen werden",
  registerRequired: "E-Mail-Adresse und Passwort sind erforderlich",
  businessRequired: "Name, Adresse und Ort des Unternehmens sind erforderlich",
  consentRequired: "Bitte stimmen Sie der Verarbeitung Ihrer personenbezogenen Daten zu",
  consentText: "Ich stimme der Verarbeitung meiner personenbezogenen Daten und den Datenschutzbestimmungen des Dienstes zu",
  policyLabel: "Datenschutzbestimmungen",
  registerSuccess: "Die Registrierung ist fast abgeschlossen. Bestätigen Sie Ihre E-Mail-Adresse.",
  registerPending: "Ihr Unternehmen wird geprüft. Bestätigen Sie Ihre E-Mail-Adresse, um fortzufahren.",
  resetSent: "Sie haben eine E-Mail mit Anweisungen zum Zurücksetzen Ihres Passworts erhalten.",
  resetError: "Passwort konnte nicht zurückgesetzt werden: ",
  resetFailed: "Das Passwort konnte nicht zurückgesetzt werden",
  email: "E-Mail-Adresse",
  password: "Passwort",
  personalData: "Persönliche Daten",
  businessData: "Unternehmensdaten",
  name: "Name",
  phone: "Telefon",
  businessName: "Unternehmensname *",
  address: "Adresse *",
  addressPlaceholder: "Beispiel: Hauptstraße 10",
  city: "Ort *",
  country: "Land",
  countryPlaceholder: "Geben Sie ein Land ein",
  countryHint: "Wählen Sie ein Land aus der Liste oder geben Sie es selbst ein.",
  signIn: "Anmelden",
  signingIn: "Anmeldung läuft…",
  signUp: "Konto erstellen",
  signingUp: "Registrierung läuft…",
  postRegisterHint: "Nach der Bestätigung Ihrer E-Mail-Adresse können Sie Ihr Profil vervollständigen und einen Link zu Ihrem Unternehmen hinzufügen. Kostenpflichtige Funktionen werden separat aktiviert.",
  checkEmailHint: "Wir haben Ihnen einen Bestätigungslink geschickt. Nach der Bestätigung werden Sie automatisch angemeldet.",
  accountCreated: "Konto und Unternehmen wurden angelegt",
  emailDeliveryFailed: "Ihr Konto wurde angelegt, aber die Bestätigungs-E-Mail konnte nicht gesendet werden. Fordern Sie sie erneut an.",
  journeyUnavailableHint: "Ihr persönlicher Link ist nicht mehr verfügbar. Sie können die Registrierung mit den bereits eingegebenen Daten fortsetzen.",
  continueWithoutJourney: "Ohne persönlichen Link fortfahren",
  resendVerification: "E-Mail erneut senden",
  resendVerificationDone: "Die Bestätigungs-E-Mail wurde erneut gesendet.",
  resendVerificationFailed: "Die E-Mail konnte nicht erneut gesendet werden",
  sendReset: "Link zum Zurücksetzen senden",
  sendingReset: "Wird gesendet…",
  mapLinkAddressError: "Geben Sie eine Adresse statt eines Kartenlinks ein.",
  mapLinkCityError: "Geben Sie einen Ort statt eines Kartenlinks ein.",
  journeyResultTitle: "Ihre Auswahl wurde gespeichert",
  journeyResultText: "Nach der Registrierung öffnet sich der passende Bereich in LocalOS.",
};

const tr: LoginCopy = {
  loginTitle: "Giriş yap",
  registerTitle: "Hesap oluştur",
  resetTitle: "Şifreni sıfırla",
  journeyTitle: "İlk adımı tamamla",
  loginSubtitle: "İşletmene yeni müşteriler kazandır",
  loginTab: "Giriş",
  registerTab: "Kayıt",
  resetTab: "Şifremi unuttum",
  loginError: "Giriş yapılamadı: ",
  registerError: "Kayıt hatası: ",
  registrationFailed: "Kayıt tamamlanamadı",
  registerRequired: "E-posta adresi ve şifre zorunludur",
  businessRequired: "İşletme adı, adres ve şehir zorunludur",
  consentRequired: "Kişisel verilerinin işlenmesine onay vermen gerekiyor",
  consentText: "Kişisel verilerimin işlenmesini ve hizmetin gizlilik politikasını kabul ediyorum",
  policyLabel: "Kişisel verilerin işlenmesi politikası",
  registerSuccess: "Kayıt neredeyse tamamlandı. E-posta adresini doğrula.",
  registerPending: "İşletmen inceleme bekliyor. Devam etmek için e-posta adresini doğrula.",
  resetSent: "Şifre sıfırlama adımlarını e-postayla gönderdik.",
  resetError: "Şifre sıfırlama hatası: ",
  resetFailed: "Şifre sıfırlanamadı",
  email: "E-posta adresi",
  password: "Şifre",
  personalData: "Kişisel bilgiler",
  businessData: "İşletme bilgileri",
  name: "Ad",
  phone: "Telefon",
  businessName: "İşletme adı *",
  address: "Adres *",
  addressPlaceholder: "Örnek: İstiklal Caddesi No: 10",
  city: "Şehir *",
  country: "Ülke",
  countryPlaceholder: "Ülke adını yazmaya başla",
  countryHint: "Listeden bir ülke seç veya adını yaz.",
  signIn: "Giriş yap",
  signingIn: "Giriş yapılıyor…",
  signUp: "Hesap oluştur",
  signingUp: "Hesap oluşturuluyor…",
  postRegisterHint: "E-postanı doğruladıktan sonra profilini tamamlayabilir ve işletme bağlantını ekleyebilirsin. Ücretli özellikler ayrıca etkinleştirilir.",
  checkEmailHint: "Doğrulama bağlantısını gönderdik. E-postanı doğruladıktan sonra hesabına otomatik olarak giriş yapacaksın.",
  accountCreated: "Hesabın ve işletmen oluşturuldu",
  emailDeliveryFailed: "Hesabın oluşturuldu ancak doğrulama e-postası gönderilemedi. Yeniden gönderilmesini iste.",
  journeyUnavailableHint: "Kişisel bağlantın artık kullanılamıyor. Girdiğin bilgilerle kayda devam edebilirsin.",
  continueWithoutJourney: "Kişisel bağlantı olmadan devam et",
  resendVerification: "E-postayı yeniden gönder",
  resendVerificationDone: "Doğrulama e-postası yeniden gönderildi.",
  resendVerificationFailed: "E-posta yeniden gönderilemedi",
  sendReset: "Sıfırlama bağlantısını gönder",
  sendingReset: "Gönderiliyor…",
  mapLinkAddressError: "Harita bağlantısı yerine adresi yaz.",
  mapLinkCityError: "Harita bağlantısı yerine şehir adını yaz.",
  journeyResultTitle: "Seçimin kaydedildi",
  journeyResultText: "Kayıttan sonra LocalOS’ta ilgili bölüm açılacak.",
};

const el: LoginCopy = {
  loginTitle: "Σύνδεση",
  registerTitle: "Δημιουργία λογαριασμού",
  resetTitle: "Επαναφορά κωδικού πρόσβασης",
  journeyTitle: "Ολοκληρώστε το πρώτο βήμα",
  loginSubtitle: "Προσελκύστε νέους πελάτες στην επιχείρησή σας",
  loginTab: "Σύνδεση",
  registerTab: "Εγγραφή",
  resetTab: "Ξέχασα τον κωδικό",
  loginError: "Η σύνδεση απέτυχε: ",
  registerError: "Η εγγραφή απέτυχε: ",
  registrationFailed: "Δεν ήταν δυνατή η ολοκλήρωση της εγγραφής",
  registerRequired: "Συμπληρώστε το email και τον κωδικό πρόσβασης",
  businessRequired: "Συμπληρώστε το όνομα, τη διεύθυνση και την πόλη της επιχείρησης",
  consentRequired: "Χρειάζεται να συναινέσετε στην επεξεργασία των προσωπικών σας δεδομένων",
  consentText: "Συναινώ στην επεξεργασία των προσωπικών μου δεδομένων και αποδέχομαι την πολιτική της υπηρεσίας",
  policyLabel: "Πολιτική επεξεργασίας προσωπικών δεδομένων",
  registerSuccess: "Η εγγραφή σχεδόν ολοκληρώθηκε. Επιβεβαιώστε το email σας.",
  registerPending: "Η επιχείρησή σας είναι υπό έλεγχο. Επιβεβαιώστε το email σας για να συνεχίσετε.",
  resetSent: "Στείλαμε οδηγίες επαναφοράς κωδικού στο email σας.",
  resetError: "Σφάλμα επαναφοράς κωδικού: ",
  resetFailed: "Δεν ήταν δυνατή η επαναφορά του κωδικού",
  email: "Διεύθυνση email",
  password: "Κωδικός πρόσβασης",
  personalData: "Προσωπικά στοιχεία",
  businessData: "Στοιχεία επιχείρησης",
  name: "Όνομα",
  phone: "Τηλέφωνο",
  businessName: "Όνομα επιχείρησης *",
  address: "Διεύθυνση *",
  addressPlaceholder: "Π.χ. Ερμού 10",
  city: "Πόλη *",
  country: "Χώρα",
  countryPlaceholder: "Πληκτρολογήστε το όνομα της χώρας",
  countryHint: "Επιλέξτε χώρα από τη λίστα ή πληκτρολογήστε το όνομά της.",
  signIn: "Σύνδεση",
  signingIn: "Γίνεται σύνδεση…",
  signUp: "Δημιουργία λογαριασμού",
  signingUp: "Δημιουργείται λογαριασμός…",
  postRegisterHint: "Αφού επιβεβαιώσετε το email σας, μπορείτε να συμπληρώσετε το προφίλ σας και να προσθέσετε σύνδεσμο προς την επιχείρησή σας. Οι λειτουργίες με χρέωση ενεργοποιούνται ξεχωριστά.",
  checkEmailHint: "Σας στείλαμε σύνδεσμο επιβεβαίωσης. Μόλις επιβεβαιώσετε το email σας, θα συνδεθείτε αυτόματα.",
  accountCreated: "Ο λογαριασμός και η επιχείρησή σας δημιουργήθηκαν",
  emailDeliveryFailed: "Ο λογαριασμός δημιουργήθηκε, αλλά το email επιβεβαίωσης δεν στάλθηκε. Ζητήστε να σταλεί ξανά.",
  journeyUnavailableHint: "Ο προσωπικός σύνδεσμος δεν είναι πλέον διαθέσιμος. Μπορείτε να συνεχίσετε την εγγραφή με τα στοιχεία που έχετε ήδη συμπληρώσει.",
  continueWithoutJourney: "Συνέχεια χωρίς τον προσωπικό σύνδεσμο",
  resendVerification: "Αποστολή email ξανά",
  resendVerificationDone: "Το email επιβεβαίωσης στάλθηκε ξανά.",
  resendVerificationFailed: "Δεν ήταν δυνατή η εκ νέου αποστολή του email",
  sendReset: "Αποστολή συνδέσμου επαναφοράς",
  sendingReset: "Γίνεται αποστολή…",
  mapLinkAddressError: "Γράψτε τη διεύθυνση αντί για σύνδεσμο χάρτη.",
  mapLinkCityError: "Γράψτε το όνομα της πόλης αντί για σύνδεσμο χάρτη.",
  journeyResultTitle: "Η επιλογή σας αποθηκεύτηκε",
  journeyResultText: "Μετά την εγγραφή θα ανοίξει η αντίστοιχη ενότητα στο LocalOS.",
};

const ar: LoginCopy = {
  loginTitle: "تسجيل الدخول",
  registerTitle: "إنشاء حساب",
  resetTitle: "إعادة تعيين كلمة المرور",
  journeyTitle: "أكمل الخطوة الأولى",
  loginSubtitle: "اجذب عملاء جدد إلى نشاطك التجاري",
  loginTab: "الدخول",
  registerTab: "التسجيل",
  resetTab: "نسيت كلمة المرور",
  loginError: "تعذّر تسجيل الدخول: ",
  registerError: "تعذّر التسجيل: ",
  registrationFailed: "لم يكتمل التسجيل",
  registerRequired: "أدخل بريدك الإلكتروني وكلمة المرور",
  businessRequired: "أدخل اسم النشاط التجاري وعنوانه ومدينته",
  consentRequired: "يلزم موافقتك على معالجة بياناتك الشخصية",
  consentText: "أوافق على معالجة بياناتي الشخصية وعلى سياسة الخدمة",
  policyLabel: "سياسة معالجة البيانات الشخصية",
  registerSuccess: "أوشك التسجيل على الاكتمال. أكّد بريدك الإلكتروني.",
  registerPending: "نشاطك التجاري قيد المراجعة. أكّد بريدك الإلكتروني للمتابعة.",
  resetSent: "أرسلنا تعليمات إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.",
  resetError: "خطأ في إعادة تعيين كلمة المرور: ",
  resetFailed: "تعذّرت إعادة تعيين كلمة المرور",
  email: "البريد الإلكتروني",
  password: "كلمة المرور",
  personalData: "البيانات الشخصية",
  businessData: "بيانات النشاط التجاري",
  name: "الاسم",
  phone: "رقم الهاتف",
  businessName: "اسم النشاط التجاري *",
  address: "العنوان *",
  addressPlaceholder: "مثال: ١٠ شارع النيل",
  city: "المدينة *",
  country: "البلد",
  countryPlaceholder: "اكتب اسم البلد",
  countryHint: "اختر بلدًا من القائمة أو اكتب اسمه.",
  signIn: "تسجيل الدخول",
  signingIn: "جارٍ تسجيل الدخول…",
  signUp: "إنشاء حساب",
  signingUp: "جارٍ إنشاء الحساب…",
  postRegisterHint: "بعد تأكيد بريدك الإلكتروني، يمكنك إكمال ملفك وإضافة رابط نشاطك التجاري. تُفعّل المزايا المدفوعة بشكل منفصل.",
  checkEmailHint: "أرسلنا إليك رابط التأكيد. بعد تأكيد بريدك الإلكتروني، ستسجّل الدخول تلقائيًا.",
  accountCreated: "تم إنشاء حسابك ونشاطك التجاري",
  emailDeliveryFailed: "تم إنشاء حسابك، لكن تعذّر إرسال رسالة التأكيد. اطلب إرسالها من جديد.",
  journeyUnavailableHint: "لم يعد رابطك الشخصي متاحًا. يمكنك متابعة التسجيل بالبيانات التي أدخلتها.",
  continueWithoutJourney: "متابعة التسجيل من دون الرابط الشخصي",
  resendVerification: "إعادة إرسال رسالة التأكيد",
  resendVerificationDone: "أُعيد إرسال رسالة التأكيد.",
  resendVerificationFailed: "تعذّرت إعادة إرسال رسالة التأكيد",
  sendReset: "إرسال رابط إعادة التعيين",
  sendingReset: "جارٍ الإرسال…",
  mapLinkAddressError: "اكتب العنوان بدلًا من رابط الخريطة.",
  mapLinkCityError: "اكتب اسم المدينة بدلًا من رابط الخريطة.",
  journeyResultTitle: "تم حفظ اختيارك",
  journeyResultText: "بعد التسجيل، سيفتح القسم المناسب في LocalOS.",
};

export const loginCopyFor = (language: Language): LoginCopy => {
  if (language === 'fr') return fr;
  if (language === 'de') return de;
  if (language === 'tr') return tr;
  if (language === 'el') return el;
  if (language === 'ar') return ar;
  if (language === 'hy') return hy;
  if (language === 'kk') return kk;
  if (language === 'ru') return ru;
  if (language === 'es') return es;
  return en;
};

export const countryOptionsFor = (language: Language): string[] => {
  if (language === 'es') return ['Rusia', 'España', 'Estados Unidos', 'Ucrania', 'Kazajistán', 'Bielorrusia', 'Alemania', 'Francia', 'Italia', 'Turquía', 'Emiratos Árabes Unidos', 'Israel', 'Polonia', 'Chequia', 'Letonia', 'Lituania', 'Estonia', 'Canadá', 'Reino Unido', 'Australia', 'Suiza', 'Serbia', 'Georgia', 'Armenia', 'Kirguistán', 'Uzbekistán', 'Tayikistán', 'Azerbaiyán'];
  if (language === 'ru') return ['Россия', 'США', 'Украина', 'Казахстан', 'Беларусь', 'Германия', 'Франция', 'Испания', 'Италия', 'Турция', 'ОАЭ', 'Израиль', 'Польша', 'Чехия', 'Латвия', 'Литва', 'Эстония', 'Канада', 'Великобритания', 'Австралия', 'Швейцария', 'Сербия', 'Грузия', 'Армения', 'Кыргызстан', 'Узбекистан', 'Таджикистан', 'Азербайджан'];
  return ['Russia', 'United States', 'Ukraine', 'Kazakhstan', 'Belarus', 'Germany', 'France', 'Spain', 'Italy', 'Türkiye', 'United Arab Emirates', 'Israel', 'Poland', 'Czechia', 'Latvia', 'Lithuania', 'Estonia', 'Canada', 'United Kingdom', 'Australia', 'Switzerland', 'Serbia', 'Georgia', 'Armenia', 'Kyrgyzstan', 'Uzbekistan', 'Tajikistan', 'Azerbaijan'];
};
