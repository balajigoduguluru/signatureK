import { enCopy } from "../../i18n/en";

export type Locale = "en" | "hi" | "fr";

export interface TranslationDictionary {
  nav: {
    home: string;
    aboutUs: string;
    albums: string;
    gallery: string;
    services: string;
    pricing: string;
    blog: string;
    testimonials: string;
    contact: string;
    getStarted: string;
  };
  preferences: {
    currency: string;
    units: string;
    language: string;
    inches: string;
    centimeters: string;
  };
  pricing: {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    formatSize: string;
    designTier: string;
    collection: string;
    finishMaterial: string;
    spreadsSheets: string;
    estimatedInvestment: string;
    perSheet: string;
    taxDisclaimer: string;
    requestQuote: string;
    rateUnavailable: string;
    loadingCatalogue: string;
    updatingCatalogue: string;
    heading: string;
  };
  orders: {
    myOrders: string;
    myOrdersSubtitle: string;
    newOrder: string;
    newOrderSubtitle: string;
    orderHistory: string;
    designTier: string;
    printCollection: string;
    finish: string;
    size: string;
    sheets: string;
    revisions: string;
    status: string;
    placedOn: string;
    viewDetails: string;
    placeOrder: string;
    placingOrder: string;
    photos: string;
    openDrive: string;
    notes: string;
    requestRevision: string;
    submitRevision: string;
    submitting: string;
    backToOrders: string;
    orderDetails: string;
    commandCenter: string;
    commandCenterSubtitle: string;
    recentOrders: string;
    allOrders: string;
    ordersPipeline: string;
    ordersPipelineSubtitle: string;
    estimatedValue: string;
  };
  offline: {
    banner: string;
    reconnected: string;
  };
}

export const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  en: enCopy as TranslationDictionary,
  hi: {
    nav: {
      home: "होम",
      aboutUs: "हमारे बारे में",
      albums: "एल्बम",
      gallery: "गैलरी",
      services: "सेवाएं",
      pricing: "मूल्य निर्धारण",
      blog: "ब्लॉग",
      testimonials: "समीक्षाएं",
      contact: "संपर्क",
      getStarted: "शुरू करें",
    },
    preferences: {
      currency: "मुद्रा",
      units: "आकार इकाई",
      language: "भाषा",
      inches: "इंच (in)",
      centimeters: "सेंटीमीटर (cm)",
    },
    pricing: {
      eyebrow: "निवेश",
      titleLine1: "पारदर्शी",
      titleLine2: "मूल्य निर्धारण।",
      subtitle:
        "अपनी मास्टरपीस एल्बम को कस्टमाइज़ करें। अपने कस्टम हेयरलूम एल्बम के अनुमानित मूल्य के लिए आकार, सामग्री और विवरण चुनें।",
      formatSize: "फ़ॉर्मेट आकार",
      designTier: "एल्बम डिज़ाइन श्रेणी",
      collection: "कलेक्शन",
      finishMaterial: "फ़िनिश / सामग्री",
      spreadsSheets: "स्प्रेड्स (शीट्स)",
      estimatedInvestment: "अनुमानित निवेश",
      perSheet: "शीट",
      taxDisclaimer:
        "*चेकआउट पर कर और शिपिंग की गणना की जाती है। स्टूडियो पार्टनर्स के लिए थोक छूट उपलब्ध है।",
      requestQuote: "आधिकारिक कोटेशन मांगें",
      rateUnavailable: "इस संयोजन के लिए दर उपलब्ध नहीं है। कृपया आधिकारिक कोटेशन का अनुरोध करें।",
      loadingCatalogue: "मूल्य सूची लोड हो रही है...",
      updatingCatalogue:
        "हम अपनी मूल्य सूची अपडेट कर रहे हैं। कृपया थोड़ी देर बाद देखें या आधिकारिक कोटेशन मांगें।",
      heading: "मूल्य निर्धारण",
    },
    orders: {
      myOrders: "मेरे ऑर्डर",
      myOrdersSubtitle: "नया एल्बम ऑर्डर दें या मौजूदा ऑर्डर की प्रगति ट्रैक करें।",
      newOrder: "नया ऑर्डर",
      newOrderSubtitle: "शुरू करने के लिए अपने एल्बम विवरण और फ़ोटो का Google Drive फ़ोल्डर साझा करें।",
      orderHistory: "ऑर्डर इतिहास",
      designTier: "डिज़ाइन श्रेणी",
      printCollection: "प्रिंट कलेक्शन",
      finish: "फ़िनिश",
      size: "आकार",
      sheets: "शीट्स",
      revisions: "संशोधन",
      status: "स्थिति",
      placedOn: "ऑर्डर तिथि",
      viewDetails: "विवरण देखें",
      placeOrder: "ऑर्डर दें",
      placingOrder: "ऑर्डर दर्ज हो रहा है…",
      photos: "फ़ोटो",
      openDrive: "Google Drive फ़ोल्डर खोलें",
      notes: "नोट्स",
      requestRevision: "संशोधन का अनुरोध करें",
      submitRevision: "संशोधन भेजें",
      submitting: "भेजा जा रहा है…",
      backToOrders: "ऑर्डर पर वापस जाएं",
      orderDetails: "ऑर्डर विवरण",
      commandCenter: "कमांड सेंटर",
      commandCenterSubtitle: "सिस्टम अवलोकन और ऑर्डर पाइपलाइन प्रबंधन।",
      recentOrders: "हाल के ऑर्डर",
      allOrders: "सभी ऑर्डर",
      ordersPipeline: "ऑर्डर पाइपलाइन",
      ordersPipelineSubtitle: "हाई-परफॉरमेंस वर्चुअलाइज्ड टेबल के साथ सभी क्लाइंट एल्बम ऑर्डर प्रबंधित करें।",
      estimatedValue: "अनुमानित मूल्य",
    },
    offline: {
      banner: "ऑफ़लाइन मोड — कैश्ड पोर्टफ़ोलियो और अंतिम सहेजी गई ऑर्डर स्थिति दिखाई जा रही है।",
      reconnected: "ऑनलाइन वापस — नवीनतम अपडेट सिंक हो रहे हैं।",
    },
  },
  fr: {
    nav: {
      home: "accueil",
      aboutUs: "à propos",
      albums: "albums",
      gallery: "galerie",
      services: "services",
      pricing: "tarifs",
      blog: "journal",
      testimonials: "témoignages",
      contact: "contact",
      getStarted: "commencer",
    },
    preferences: {
      currency: "Devise",
      units: "Unité",
      language: "Langue",
      inches: "Pouces (in)",
      centimeters: "Centimètres (cm)",
    },
    pricing: {
      eyebrow: "Investissement",
      titleLine1: "Tarification",
      titleLine2: "Transparente.",
      subtitle:
        "Configurez votre chef-d'œuvre. Sélectionnez vos dimensions, matériaux et finitions pour estimer votre album sur mesure.",
      formatSize: "Format",
      designTier: "Gamme de Design",
      collection: "Collection",
      finishMaterial: "Finition / Matière",
      spreadsSheets: "Planches (Feuilles)",
      estimatedInvestment: "Estimation",
      perSheet: "f.",
      taxDisclaimer:
        "*Taxes et livraison calculées lors de la commande. Tarifs dégressifs pour les studios partenaires.",
      requestQuote: "Demander un Devis Officiel",
      rateUnavailable: "Tarif indisponible pour cette combinaison. Veuillez demander un devis.",
      loadingCatalogue: "Chargement du catalogue tarifaire...",
      updatingCatalogue:
        "Nous mettons à jour notre catalogue. Veuillez réessayer ou demander un devis officiel.",
      heading: "Tarification",
    },
    orders: {
      myOrders: "Mes Commandes",
      myOrdersSubtitle: "Passez une nouvelle commande ou suivez l'avancement de vos albums.",
      newOrder: "Nouvelle Commande",
      newOrderSubtitle:
        "Indiquez vos spécifications et le dossier Google Drive de vos photos pour démarrer.",
      orderHistory: "Historique des commandes",
      designTier: "Gamme de design",
      printCollection: "Collection d'impression",
      finish: "Finition",
      size: "Format",
      sheets: "Feuilles",
      revisions: "Révisions",
      status: "Statut",
      placedOn: "Commandé le",
      viewDetails: "Voir les détails",
      placeOrder: "Passer commande",
      placingOrder: "Envoi en cours…",
      photos: "Photos",
      openDrive: "Ouvrir le dossier Google Drive",
      notes: "Notes",
      requestRevision: "Demander une révision",
      submitRevision: "Envoyer la révision",
      submitting: "Envoi…",
      backToOrders: "Retour aux commandes",
      orderDetails: "Détails de la commande",
      commandCenter: "Centre de Contrôle",
      commandCenterSubtitle: "Vue d'ensemble et gestion du pipeline des commandes.",
      recentOrders: "Commandes Récentes",
      allOrders: "Toutes les Commandes",
      ordersPipeline: "Pipeline des Commandes",
      ordersPipelineSubtitle: "Suivez toutes les commandes clients avec des tableaux virtualisés.",
      estimatedValue: "Valeur Estimée",
    },
    offline: {
      banner: "Mode hors ligne — Images en cache et derniers statuts connus affichés.",
      reconnected: "De retour en ligne — Synchronisation en cours.",
    },
  },
};
