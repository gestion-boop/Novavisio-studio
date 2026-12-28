/*
 * info-data.js — données du point « Informations » (modèle NovaVisio Studio / NovaTour)
 * Pour un autre client : dupliquer le dossier, modifier uniquement ce fichier
 * (et remplacer les images dans assets/). La page index.html se construit à partir de ces données.
 * Si info-data.js n'est pas servi, index.html utilise sa copie intégrée (const EMBEDDED).
 */
window.INFO_DATA = {
  "brand": {
    "name": "Ô Juste",
    "pageTitle": "Informations – Ô Juste, Narbonne",
    "metaDescription": "Informations pratiques d’Ô Juste, bistrot comptoir au pied des Halles de Narbonne : horaires, adresse, contact, réservation, accès.",
    "welcome": "Bienvenue à",
    "kicker": "Bistrot comptoir · 17 cours Mirabeau · Narbonne",
    "title": "Informations",
    "tagline": "Bistrot comptoir au pied des Halles de Narbonne",
    "logoLight": "assets/logo.png",
    "logoDark": "assets/logo-nuit.png",
    "hero": "assets/salle.webp",
    "heroMobile": "assets/salle-mobile.webp",
    "heroAlt": "La salle et le comptoir d’Ô Juste",
    "signatureLabel": "Visite immersive",
    "signatureName": "NovaTour"
  },

  "colors": {
    "pierre": "#f2eadb",
    "encre": "#16140f",
    "ebene": "#0e0d0b",
    "cognac": "#995828",
    "or": "#846415",
    "laiton": "#cda653",
    "fougere": "#2c4a33",
    "velours": "#143327"
  },

  "presentation": {
    "title": "La maison",
    "paragraphs": [
      "Nous sommes Julie et Stevan, et Ô Juste est notre bistrot comptoir, au pied des Halles de Narbonne. La carte est courte et change souvent : produits du marché, viandes de l’Aveyron et de l’Aubrac, poissons selon arrivage, fromages aveyronnais.",
      "Nous cuisinons les produits de saison de producteurs de la région. Avec notre équipe, en salle comme en cuisine, nous vous accueillons pour un déjeuner entre collègues, un dîner en famille ou une soirée entre amis."
    ],
    "facts": [
      { "value": "23", "label": "personnes en salle et en cuisine" },
      { "value": "2", "label": "maisons sur le cours Mirabeau" },
      { "value": "4,8 / 5", "label": "sur 1 010 avis Google" }
    ]
  },

  "hours": {
    "title": "Horaires",
    "timezone": "Europe/Paris",
    "showStatus": true,
    "rows": [
      { "label": "Lundi", "days": [1], "slots": [["12:00", "14:00"]], "text": "12 h à 14 h" },
      { "label": "Mardi, mercredi", "days": [2, 3], "slots": [], "text": "fermé" },
      { "label": "Jeudi au samedi", "days": [4, 5, 6], "slots": [["12:00", "14:00"], ["19:00", "21:30"]], "text": "12 h à 14 h · 19 h à 21 h 30" },
      { "label": "Dimanche", "days": [0], "slots": [["12:00", "14:00"], ["19:00", "21:00"]], "text": "12 h à 14 h · 19 h à 21 h" }
    ],
    "closures": [
      { "from": "2026-12-22", "to": "2027-01-06", "text": "Fermé du 22 décembre au 6 janvier inclus" }
    ],
    "note": ""
  },

  "contact": {
    "title": "Nous trouver",
    "address": "17 cours Mirabeau, 11100 Narbonne",
    "phone": "06 72 79 39 94",
    "phoneIntl": "+33672793994",
    "email": "contact@ojuste.com",
    "reservation": "Réservation par téléphone, SMS ou WhatsApp au 06 72 79 39 94, ou par e-mail.",
    "actions": [
      { "type": "tel", "label": "Appeler", "href": "tel:+33672793994", "primary": true },
      { "type": "sms", "label": "SMS", "href": "sms:+33672793994" },
      { "type": "whatsapp", "label": "WhatsApp", "href": "https://wa.me/33672793994" },
      { "type": "mail", "label": "E-mail", "href": "mailto:contact@ojuste.com" },
      { "type": "map", "label": "Itinéraire", "href": "https://maps.google.com/maps?cid=16195394563250334587" }
    ],
    "links": [
      { "type": "menu", "label": "La carte", "href": "https://ojuste.com/carte/" },
      { "type": "web", "label": "ojuste.com", "href": "https://ojuste.com/" },
      { "type": "instagram", "label": "Instagram", "href": "https://www.instagram.com/ojuste_narbonne/" },
      { "type": "facebook", "label": "Facebook", "href": "https://www.facebook.com/restaurant.ojuste.narbonne" }
    ]
  },

  "services": {
    "title": "À table et autour",
    "items": [
      { "icon": "leaf", "title": "Cuisine locale et raisonnée", "text": "Une carte courte qui change avec le marché, chaque plat en deux formats." },
      { "icon": "glass", "title": "Bar à cocktails", "text": "" },
      { "icon": "bag", "title": "Plats à emporter", "text": "Tous les plats de la carte d’Ô Juste se commandent aussi à emporter, au 06 72 79 39 94. Retrait au 17 cours Mirabeau." },
      { "icon": "card", "title": "Paiement", "text": "Carte bancaire, espèces, carte titre-restaurant (pas de titres papier)." }
    ]
  },

  "rooms": {
    "title": "Salons privés",
    "subtitle": "Salons privés · repas et cocktails",
    "intro": "Trois salons privés de 12 à 20 convives. Repas assis ou cocktail dînatoire. Formule sans boissons dès 36 €, entrée, plat et dessert dès 38 €, boissons sur mesure.",
    "items": [
      { "name": "Le salon", "capacity": "12", "text": "Jusqu’à douze convives, porte fermée, au rez-de-chaussée.", "image": "assets/salon-prive.webp" },
      { "name": "Le caveau", "capacity": "16", "text": "Jusqu’à seize convives autour d’une grande table.", "image": "assets/caveau.webp" },
      { "name": "Le lounge", "capacity": "20", "text": "Jusqu’à vingt personnes. Au-delà de 25, le sous-sol entier se privatise.", "image": "assets/lounge.webp" }
    ],
    "cta": { "label": "Demander une date", "href": "https://ojuste.com/traiteur-salons-prives/" }
  },

  "access": {
    "title": "Accès",
    "items": [
      { "icon": "walk", "title": "À pied", "text": "Cours Mirabeau, à deux pas des Halles, en plein centre-ville." },
      { "icon": "car", "title": "En voiture", "text": "Parking souterrain Indigo Les Halles, 1 cours Mirabeau, face aux Halles. Deux places de dépose devant le restaurant." },
      { "icon": "access", "title": "Personnes à mobilité réduite", "text": "Les places de dépose devant le restaurant permettent de descendre de voiture au plus près de l’entrée." }
    ]
  },

  "sister": {
    "title": "Deux portes plus loin",
    "name": "Ô Giusto",
    "text": "Notre restaurant italien du midi, 21 cours Mirabeau. Pâtes fraîches préparées chaque jour sur place.",
    "hours": "Du lundi au vendredi, 12 h à 15 h",
    "phone": "06 59 08 92 43",
    "href": "tel:+33659089243"
  },

  "footer": {
    "text": "Bistrot comptoir, cuisine locale et raisonnée, au pied des Halles de Narbonne. Une maison tenue par Julie et Stevan."
  }
};
