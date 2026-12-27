export type PhoneButton = 'share' | 'viewMore' | 'addToHome' | 'add' | 'install' | 'installAndShortcut';

type ButtonNames = Partial<Record<PhoneButton, string>>;

export interface PhoneButtonName {
  text: string;
  language: string;
}

const FALLBACK_LANGUAGE = 'en';
const SPANISH_OUTSIDE_SPAIN = /^es-(?!ES\b)/;

const APPLE_BUTTONS: Record<string, ButtonNames> = {
  en: { share: 'Share', viewMore: 'View More', addToHome: 'Add to Home Screen', add: 'Add' },
  cs: { share: 'Sdílet', viewMore: 'Zobrazit více', addToHome: 'Přidat na plochu', add: 'Přidat' },
  da: { share: 'Del', viewMore: 'Vis mere', addToHome: 'Føj til hjemmeskærm', add: 'Tilføj' },
  de: { share: 'Teilen', viewMore: 'Mehr anzeigen', addToHome: 'Zum Home-Bildschirm', add: 'Hinzufügen' },
  el: { share: 'Κοινή χρήση', viewMore: 'Προβολή περισσότερων', addToHome: 'Προσθήκη στην οθόνη Αφετηρίας', add: 'Προσθήκη' },
  es: { share: 'Compartir', viewMore: 'Ver más', addToHome: 'Añadir a pantalla de inicio', add: 'Añadir' },
  fr: { share: 'Partager', viewMore: 'Afficher plus', addToHome: 'Sur l’écran d’accueil', add: 'Ajouter' },
  hr: { share: 'Dijeli', addToHome: 'Dodaj na početni zaslon', add: 'Dodaj' },
  it: { share: 'Condividi', viewMore: 'Mostra altro', addToHome: 'Aggiungi alla schermata Home', add: 'Aggiungi' },
  nb: { share: 'Del', viewMore: 'Vis mer', addToHome: 'Legg til på Hjem-skjerm', add: 'Legg til' },
  nl: { share: 'Deel', viewMore: 'Bekijk meer', addToHome: 'Zet op beginscherm', add: 'Voeg toe' },
  'pt-BR': { share: 'Compartilhar', viewMore: 'Ver mais', addToHome: 'Adicionar à Tela de Início', add: 'Adicionar' },
  ru: { share: 'Поделиться', viewMore: 'Показать еще', addToHome: 'На экран «Домой»', add: 'Добавить' },
  sv: { share: 'Dela', viewMore: 'Visa mer', addToHome: 'Lägg till på hemskärmen', add: 'Lägg till' },
  tr: { share: 'Paylaş', viewMore: 'Daha Fazla Gör', addToHome: 'Ana Ekrana Ekle', add: 'Ekle' },
};

const ANDROID_BUTTONS: Record<string, ButtonNames> = {
  en: { installAndShortcut: 'Install and create shortcut', addToHome: 'Add to Home screen', install: 'Install', add: 'Add' },
  bg: { installAndShortcut: 'Инсталиране и създаване на пряк път', addToHome: 'Добавяне към началния екран', install: 'Инсталиране', add: 'Добавяне' },
  bs: { installAndShortcut: 'Instaliraj i kreiraj prečicu', addToHome: 'Dodaj na početni ekran', install: 'Instaliraj', add: 'Dodaj' },
  cs: { installAndShortcut: 'Nainstalovat a vytvořit zástupce', addToHome: 'Přidat na plochu', install: 'Instalovat', add: 'Přidat' },
  da: { installAndShortcut: 'Installer og opret genvej', addToHome: 'Føj til startskærm', install: 'Installer', add: 'Tilføj' },
  de: { installAndShortcut: 'Installieren und Verknüpfung erstellen', addToHome: 'Zum Startbildschirm hinzufügen', install: 'Installieren', add: 'Hinzufügen' },
  el: { installAndShortcut: 'Εγκατάσταση και δημιουργία συντόμευσης', addToHome: 'Προσθήκη στην αρχική οθόνη', install: 'Εγκατάσταση', add: 'Προσθήκη' },
  es: { installAndShortcut: 'Instalar y crear acceso directo', addToHome: 'Añadir a pantalla de inicio', install: 'Instalar', add: 'Añadir' },
  'es-419': { installAndShortcut: 'Instalar y crear acceso directo', addToHome: 'Agregar a la pantalla principal', install: 'Instalar', add: 'Agregar' },
  fr: { installAndShortcut: 'Installer et créer un raccourci', addToHome: 'Ajouter à l’écran d’accueil', install: 'Installer', add: 'Ajouter' },
  hr: { installAndShortcut: 'Instaliraj i izradi prečac', addToHome: 'Dodaj na početni zaslon', install: 'Instaliraj', add: 'Dodajte' },
  hu: { installAndShortcut: 'Telepítés és parancsikon', addToHome: 'Kezdőképernyőre', install: 'Telepítés', add: 'Hozzáadás' },
  it: { installAndShortcut: 'Installa e crea scorciatoia', addToHome: 'Aggiungi a schermata Home', install: 'Installa', add: 'Aggiungi' },
  mk: { installAndShortcut: 'Инсталирајте и создајте кратенка', addToHome: 'Додај на почетниот екран', install: 'Инсталирај', add: 'Додај' },
  nb: { installAndShortcut: 'Installer og lag en snarvei', addToHome: 'Legg til på startsiden', install: 'Installer', add: 'Legg til' },
  nl: { installAndShortcut: 'Installeren en snelkoppeling maken', addToHome: 'Toevoegen aan startscherm', install: 'Installeren', add: 'Toevoegen' },
  pl: { installAndShortcut: 'Zainstaluj i utwórz skrót', addToHome: 'Dodaj do ekranu głównego', install: 'Zainstaluj', add: 'Dodaj' },
  'pt-BR': { installAndShortcut: 'Instalar e criar atalho', addToHome: 'Adicionar à tela inicial', install: 'Instalar', add: 'Adicionar' },
  'pt-PT': { installAndShortcut: 'Instale e crie um atalho', addToHome: 'Adicionar ao ecrã principal', install: 'Instalar', add: 'Adicionar' },
  ro: { installAndShortcut: 'Instalează și creează o comandă rapidă', addToHome: 'Adaugă pe ecran pornire', install: 'Instalează', add: 'Adaugă' },
  ru: { installAndShortcut: 'Установить и создать ярлык', addToHome: 'Добавить на гл. экран', install: 'Установить', add: 'Добавить' },
  sk: { installAndShortcut: 'Inštalácia a vytvorenie odkazu', addToHome: 'Pridať na plochu', install: 'Inštalovať', add: 'Pridať' },
  sl: { installAndShortcut: 'Namesti in ustvari bližnjico', addToHome: 'Dodajanje na začetni zaslon', install: 'Namesti', add: 'Dodaj' },
  sq: { installAndShortcut: 'Instalo e krijo shkurtoren', addToHome: 'Shtoje te ekrani "Faqja kryesore"', install: 'Instalo', add: 'Shtoje' },
  sr: { installAndShortcut: 'Инсталирај и направи пречицу', addToHome: 'Додај на почетни екран', install: 'Инсталирај', add: 'Додај' },
  'sr-Latn': { installAndShortcut: 'Instaliraj i napravi prečicu', addToHome: 'Dodaj na početni ekran', install: 'Instaliraj', add: 'Dodaj' },
  sv: { installAndShortcut: 'Installera och skapa genväg', addToHome: 'Lägg till på startskärmen', install: 'Installera', add: 'Lägg till' },
  tr: { installAndShortcut: 'Yükle ve kısayol oluştur', addToHome: 'Ana ekrana ekle', install: 'Yükle', add: 'Ekle' },
  uk: { installAndShortcut: 'Установити й створити ярлик', addToHome: 'Додати на головний екран', install: 'Установити', add: 'Додати' },
};

/** Lists the names under which a language may be found, from the most exact to the most general. */
function lookupOrder(language: string): string[] {
  const parts = language.split('-');
  const general = parts.map((_, index) => parts.slice(0, parts.length - index).join('-'));
  const regional = SPANISH_OUTSIDE_SPAIN.test(language) ? ['es-419'] : [];
  return [...regional, ...general.map((tag) => (tag === 'no' ? 'nb' : tag)), FALLBACK_LANGUAGE];
}

/** Returns what the phone itself calls a button, in its own language, or in English when that is not known. */
export function getPhoneButtonName(button: PhoneButton, isApple: boolean): PhoneButtonName {
  const names = isApple ? APPLE_BUTTONS : ANDROID_BUTTONS;
  const language = lookupOrder(navigator.language).find((tag) => names[tag]?.[button]) ?? FALLBACK_LANGUAGE;
  return { language, text: names[language][button] ?? '' };
}
