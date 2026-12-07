/**
 * Textes de l'interface en français et en anglais (mode « Contrôle britannique »).
 * Le dictionnaire anglais doit avoir exactement les mêmes clés : TypeScript le vérifie.
 */

import type { Lang } from "@/lib/crossing";

const fr = {
  // Barre de navigation et menu
  "nav.label": "Navigation principale",
  "nav.spots": "Spots",
  "nav.session": "Session",
  "nav.history": "Historique",
  "nav.profile": "Profil",
  "nav.menu": "Menu",
  "nav.menuOpen": "Ouvrir le menu",
  "menu.event": "Évènement",
  "menu.eventHint": "Traversée sous la Manche",
  "menu.cyber": "CyberDéfis",
  "menu.cyberHint": "Escape game cyber",
  "menu.shop": "Boutique",
  "menu.shopHint": "Équipement surf Decathlon",
  "menu.admin": "Surfrider",
  "menu.adminHint": "Tableau de bord",
  "menu.tunnel": "Mode tunnel",
  "menu.tunnelHint": "Interface sombre",
  "menu.aquatic": "Monde aquatique",
  "menu.aquaticHint": "Fond bleu et poissons",
  "menu.language": "Langue",

  // Bandeau d'état
  "status.offline": "Hors connexion",
  "status.tunnel": "Mode tunnel",
  "status.aquatic": "Monde aquatique",
  "status.english": "English",

  // Messages des évènements
  "event.remous.title": "Remous",
  "event.remous.desc": "La navette tangue : une houle traverse l'écran et tout tremble.",
  "event.remous.toast": "🌊 Remous ! Accroche-toi, ça secoue un peu.",
  "event.tunnel.title": "Passage dans le tunnel",
  "event.tunnel.desc": "L'interface passe en mode sombre pour reposer les yeux.",
  "event.tunnel.toast": "🚇 Entrée dans le tunnel : mode sombre activé.",
  "event.tunnel.toastDesc":
    "Le réseau peut couper : tes spots et ton historique restent consultables.",
  "event.tunnelOff.toast": "☀️ Sortie du tunnel : retour au mode clair.",
  "event.aquatic-world.title": "Monde aquatique",
  "event.aquatic-world.desc": "On passe sous la mer : fond bleu et poissons qui se baladent.",
  "event.aquatic-world.toast":
    "🐠 Monde aquatique : tu es sous la Manche, les poissons t'accompagnent.",
  "event.aquaticOff.toast": "🫧 Retour à la surface : les poissons repartent.",
  "event.uk-control.title": "Contrôle britannique",
  "event.uk-control.desc": "Welcome to the UK : l'interface passe en anglais.",
  "event.uk-control.toast": "🇬🇧 Contrôle britannique : l'application passe en anglais.",
  "event.france-return.title": "Retour côté français",
  "event.france-return.desc": "Bienvenue en France : retour au français et à la lumière.",
  "event.france-return.toast": "🇫🇷 Retour côté français : l'application repasse en français.",
  "event.family-break.title": "Pause en famille",
  "event.family-break.desc": "Un memory bilingue de 16 cartes, jouable sans réseau.",
  "event.family-break.toast": "👨‍👩‍👧 Pause en famille : un memory vous attend, même sans réseau.",
  "event.trigger": "Déclencher",
  "event.play": "Jouer",

  // Réseau
  "network.lost": "📴 Connexion perdue",
  "network.lostDesc":
    "Écume continue hors connexion : spots, historique et jeu restent disponibles.",
  "network.back": "📶 Connexion retrouvée",
  "network.backDesc": "Les données se mettent à jour.",
  "network.offlineAction": "Action impossible hors connexion : réessaie à la sortie du tunnel.",

  // Écume
  "foam.toast": "🫧 Tu as secoué l'écume !",

  // Page Évènement
  "eventPage.kicker": "Défi Getlink Eurotunnel",
  "eventPage.title": "Traversée sous la Manche",
  "eventPage.intro":
    "35 minutes sous la mer, réseau instable : Écume s'adapte à chaque étape du voyage.",
  "eventPage.statusTitle": "État de l'application",
  "eventPage.network": "Réseau",
  "eventPage.online": "En ligne",
  "eventPage.offline": "Hors connexion",
  "eventPage.theme": "Affichage",
  "eventPage.light": "Clair",
  "eventPage.dark": "Tunnel (sombre)",
  "eventPage.lang": "Langue",
  "eventPage.offlineReady": "Prêt hors connexion",
  "eventPage.offlineReadyYes": "Oui, pages en cache",
  "eventPage.offlineReadyNo": "Ouvre l'app en ligne une fois",
  "eventPage.demo": "Lancer la traversée",
  "eventPage.demoRunning": "Traversée en cours… étape {step}/{total}",
  "eventPage.demoStop": "Arrêter",
  "eventPage.timeline": "Les étapes du voyage",
  "eventPage.shakeTitle": "Secoue ton téléphone",
  "eventPage.shakeDesc": "Une vague d'écume remonte sur l'écran à chaque secousse.",
  "eventPage.shakeEnable": "Activer les secousses",
  "eventPage.shakeOn": "Secousses activées",
  "eventPage.shakeTest": "Tester l'écume",
  "eventPage.shakeUnavailable": "Pas d'accéléromètre ici : utilise le bouton pour voir l'écume.",
  "eventPage.reset": "Revenir à l'état normal",
  "eventPage.step": "Étape {n}/{total}",

  // Memory
  "memory.kicker": "Pause en famille",
  "memory.title": "Memory des mers",
  "memory.intro": "Retrouve chaque mot français et sa traduction anglaise.",
  "memory.offline": "Fonctionne sans réseau",
  "memory.moves": "Coups",
  "memory.pairs": "Paires",
  "memory.time": "Temps",
  "memory.best": "Record",
  "memory.restart": "Nouvelle partie",
  "memory.back": "Retour à la traversée",
  "memory.won": "Bravo, toutes les paires sont trouvées !",
  "memory.wonDetail": "{moves} coups en {time}.",
  "memory.newBest": "Nouveau record !",
  "memory.card": "Carte {n}",
  "memory.hidden": "face cachée",
  "memory.family": "Famille",
  "memory.family.animals": "Animaux aquatiques",
  "memory.family.sports": "Sports nautiques",

  // Page Spots
  "spots.subtitle": "Les conditions en ce moment.",
  "spots.empty": "Aucun spot pour l'instant.",
  "spots.favorite": "Favori",
  "spots.swell": "Houle",
  "spots.wind": "Vent",
  "spots.loading": "Chargement des conditions…",
  "spots.conditionsError": "Conditions indisponibles pour le moment.",
  "spots.errorTitle": "Spots indisponibles",
  "spots.errorDesc": "Impossible de charger la liste des spots pour le moment.",
  "common.retry": "Réessayer",
} as const;

export type I18nKey = keyof typeof fr;

const en: Record<I18nKey, string> = {
  "nav.label": "Main navigation",
  "nav.spots": "Spots",
  "nav.session": "Session",
  "nav.history": "History",
  "nav.profile": "Profile",
  "nav.menu": "Menu",
  "nav.menuOpen": "Open the menu",
  "menu.event": "Event",
  "menu.eventHint": "Channel crossing",
  "menu.cyber": "CyberChallenges",
  "menu.cyberHint": "Cyber escape game",
  "menu.shop": "Shop",
  "menu.shopHint": "Decathlon surf gear",
  "menu.admin": "Surfrider",
  "menu.adminHint": "Dashboard",
  "menu.tunnel": "Tunnel mode",
  "menu.tunnelHint": "Dark interface",
  "menu.aquatic": "Underwater world",
  "menu.aquaticHint": "Blue background and fish",
  "menu.language": "Language",

  "status.offline": "Offline",
  "status.tunnel": "Tunnel mode",
  "status.aquatic": "Underwater world",
  "status.english": "English",

  "event.remous.title": "Rough ride",
  "event.remous.desc": "The shuttle sways: a swell rolls across the screen and everything shakes.",
  "event.remous.toast": "🌊 Rough ride! Hold on, it's a bit bumpy.",
  "event.tunnel.title": "Entering the tunnel",
  "event.tunnel.desc": "The interface switches to dark mode to rest your eyes.",
  "event.tunnel.toast": "🚇 Entering the tunnel: dark mode on.",
  "event.tunnel.toastDesc": "The network may drop: your spots and history stay available.",
  "event.tunnelOff.toast": "☀️ Out of the tunnel: light mode is back.",
  "event.aquatic-world.title": "Underwater world",
  "event.aquatic-world.desc": "We're under the sea: blue background and fish swimming around.",
  "event.aquatic-world.toast":
    "🐠 Underwater world: you're under the Channel, the fish are keeping you company.",
  "event.aquaticOff.toast": "🫧 Back to the surface: the fish swim away.",
  "event.uk-control.title": "UK border control",
  "event.uk-control.desc": "Welcome to the UK: the interface switches to English.",
  "event.uk-control.toast": "🇬🇧 UK border control: the app now speaks English.",
  "event.france-return.title": "Back in France",
  "event.france-return.desc": "Bienvenue en France: back to French and to daylight.",
  "event.france-return.toast": "🇫🇷 Back in France: the app speaks French again.",
  "event.family-break.title": "Family break",
  "event.family-break.desc": "A 16-card bilingual memory game, playable offline.",
  "event.family-break.toast": "👨‍👩‍👧 Family break: a memory game awaits, even offline.",
  "event.trigger": "Trigger",
  "event.play": "Play",

  "network.lost": "📴 Connection lost",
  "network.lostDesc": "Écume keeps working offline: spots, history and the game stay available.",
  "network.back": "📶 Back online",
  "network.backDesc": "Your data is refreshing.",
  "network.offlineAction": "Not possible offline: try again once out of the tunnel.",

  "foam.toast": "🫧 You shook up the foam!",

  "eventPage.kicker": "Getlink Eurotunnel challenge",
  "eventPage.title": "Under the Channel",
  "eventPage.intro":
    "35 minutes under the sea with a shaky network: Écume adapts to every stage of the trip.",
  "eventPage.statusTitle": "App status",
  "eventPage.network": "Network",
  "eventPage.online": "Online",
  "eventPage.offline": "Offline",
  "eventPage.theme": "Display",
  "eventPage.light": "Light",
  "eventPage.dark": "Tunnel (dark)",
  "eventPage.lang": "Language",
  "eventPage.offlineReady": "Offline ready",
  "eventPage.offlineReadyYes": "Yes, pages cached",
  "eventPage.offlineReadyNo": "Open the app online once",
  "eventPage.demo": "Start the crossing",
  "eventPage.demoRunning": "Crossing in progress… step {step}/{total}",
  "eventPage.demoStop": "Stop",
  "eventPage.timeline": "Stages of the trip",
  "eventPage.shakeTitle": "Shake your phone",
  "eventPage.shakeDesc": "A wave of foam rises up the screen every time you shake.",
  "eventPage.shakeEnable": "Enable shaking",
  "eventPage.shakeOn": "Shaking enabled",
  "eventPage.shakeTest": "Try the foam",
  "eventPage.shakeUnavailable": "No motion sensor here: use the button to see the foam.",
  "eventPage.reset": "Back to normal",
  "eventPage.step": "Step {n}/{total}",

  "memory.kicker": "Family break",
  "memory.title": "Sea memory",
  "memory.intro": "Match each French word with its English translation.",
  "memory.offline": "Works offline",
  "memory.moves": "Moves",
  "memory.pairs": "Pairs",
  "memory.time": "Time",
  "memory.best": "Best",
  "memory.restart": "New game",
  "memory.back": "Back to the crossing",
  "memory.won": "Well done, you found every pair!",
  "memory.wonDetail": "{moves} moves in {time}.",
  "memory.newBest": "New record!",
  "memory.card": "Card {n}",
  "memory.hidden": "face down",
  "memory.family": "Family",
  "memory.family.animals": "Sea creatures",
  "memory.family.sports": "Water sports",

  "spots.subtitle": "Conditions right now.",
  "spots.empty": "No spots yet.",
  "spots.favorite": "Favourite",
  "spots.swell": "Swell",
  "spots.wind": "Wind",
  "spots.loading": "Loading conditions…",
  "spots.conditionsError": "Conditions unavailable right now.",
  "spots.errorTitle": "Spots unavailable",
  "spots.errorDesc": "We can't load the spot list right now.",
  "common.retry": "Try again",
};

const DICTIONARIES: Record<Lang, Record<I18nKey, string>> = { fr, en };

/** Texte traduit ; les `{nom}` sont remplacés par les valeurs données. */
export function translate(
  lang: Lang,
  key: I18nKey,
  vars?: Record<string, string | number>,
): string {
  const text = DICTIONARIES[lang][key] ?? fr[key];
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function dictionaryKeys(lang: Lang): string[] {
  return Object.keys(DICTIONARIES[lang]).sort();
}
