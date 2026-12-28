/* Données de la carte — modèle réutilisable.
   Pour un autre restaurant : remplacer cet objet (identité, couleurs, onglets, plats).
   Le fichier index.html lit window.MENU_DATA s'il est chargé avant le rendu,
   sinon il utilise la copie intégrée dans la page. */
window.MENU_DATA = {
  brand: {
    name: "Ô Juste",
    kicker: "Bistrot comptoir · 17 cours Mirabeau",
    heroLabel: "Notre carte",
    edition: "Carte de novembre 2026",
    intro: "Une carte courte qui change avec le marché. La plupart des plats se commandent en deux formats, selon votre appétit : une petite assiette ou une grande.",
    address: "17 cours Mirabeau, 11100 Narbonne",
    phone: "06 72 79 39 94",
    phoneHref: "tel:+33672793994",
    site: "https://ojuste.com/carte/",
    logo: "logo.png",
    logoNight: "logo-nuit.png"
  },
  theme: {
    pierre: "#f2eadb",
    pierreFoncee: "#e9dfcb",
    encre: "#16140f",
    ebene: "#0e0d0b",
    or: "#846415",
    laiton: "#cda653",
    fougere: "#2c4a33",
    velours: "#143327"
  },
  priceLegend: "petite assiette · grande assiette",
  tabs: [
    {
      id: "vert",
      showFormatLegend: true,
      label: "Ô Vert",
      title: "Ô Vert",
      subtitle: "À table, en deux formats",
      items: [
        { name: "Stracciatella", price: "14", desc: "butternut et figues rôties au miel, grenade, huile romarin et origan. Petite assiette.", allergens: "fruits à coque, Gluten, lait" }
      ]
    },
    {
      id: "terre",
      showFormatLegend: true,
      label: "Ô Terre",
      title: "Ô Terre",
      subtitle: "Aveyron, Aubrac",
      items: [
        { name: "Travers de cochon du Mont Lagast", price: "15 · 27", desc: "tombée de jeunes pousses d’épinard, cacahuètes", allergens: "fruits à coque, lait" },
        { name: "Vitello tonnato", price: "16 · 25", desc: "veau de l’Aveyron, roquette, parmesan, radis, tomate, amandes", allergens: "Gluten, lait" },
        { name: "Ris de veau", price: "18 · 29", desc: "légumes racines, fruits d’automne rôtis, jus de veau crémé moutardé", allergens: "fruits à coque, Gluten" },
        { name: "Œuf parfait Bleu-Blanc-Cœur", price: "13 · 24", desc: "champignons, raviole ouverte, foies de volaille, velouté au porto, noisettes", allergens: "Gluten, fruits à coque, lait" },
        { name: "Mi-cuit de foie gras", price: "18", desc: "tatin de coing, brioche toastée. Petite assiette.", allergens: "fruits à coque, Gluten, lait" }
      ]
    },
    {
      id: "mer",
      showFormatLegend: true,
      label: "Ô Mer",
      title: "Ô Mer",
      subtitle: "Selon arrivage",
      items: [
        { name: "Mi-cuit de thon", price: "16 · 26", desc: "wok de légumes au sésame, sauce satay, cacahuètes", allergens: "fruits à coque" },
        { name: "Noix de Saint-Jacques", price: "18 · 29", desc: "cérisotto, vieux Rodez, noisettes, émulsion Noilly Prat", allergens: "Gluten, fruits à coque" },
        { name: "Ceviche de sébaste", price: "15 · 26", desc: "tartare de crabe, agrumes, grenade, avocat, réduction agrumes, amandes", allergens: "fruits à coque" }
      ]
    },
    {
      id: "garnitures",
      label: "Garnitures",
      title: "Ô Garnitures",
      subtitle: "Pour accompagner",
      items: [
        { name: "Poêlée de pommes de terre grenailles", price: "6", allergens: "lait" },
        { name: "Légumes du moment", price: "8" },
        { name: "Salade croquante", price: "6" }
      ]
    },
    {
      id: "desserts",
      label: "Desserts",
      title: "Ô Dessert",
      subtitle: "Pour finir",
      items: [
        { name: "Assiette de fromages aveyronnais", price: "11", desc: "chutney", allergens: "Gluten, lait" },
        { name: "Brioche perdue", price: "9", desc: "caramel, amandes, glace vanille. Aussi en version tout chocolat : pépites de chocolat, glace chocolat.", allergens: "Gluten, fruits à coque, lait" },
        { name: "Agrumes en fraîcheur", price: "10", desc: "légères épices, meringue italienne", allergens: "fruits à coque, lait, Gluten" },
        { name: "Narbo-Brest", price: "10", desc: "chou craquelin, noisettes caramélisées, crème pralinée", allergens: "Gluten, lait, fruits à coque" },
        { name: "Colonel", price: "9", desc: "sorbet citron arrosé de vodka Zubrowka" },
        { name: "Café gourmand", price: "12", desc: "trois mignardises", allergens: "Gluten, fruits à coque, lait" },
        { name: "Rhum Zacapa 23 ans gourmand", price: "18", desc: "trois mignardises", allergens: "Gluten, fruits à coque, lait" },
        { name: "Glaces et sorbets artisanaux, deux boules", price: "6", desc: "vanille, chocolat, café, menthe-chocolat, rhum-raisin, praliné noisette, pistache bulgare, citron, framboise, fraise, mangue, coco", allergens: "Gluten, fruits à coque, lait" }
      ]
    },
    {
      id: "grignotes",
      label: "Grignotes",
      title: "Les grignotes",
      subtitle: "À l’apéritif",
      items: [
        { name: "Saucisse sèche de coche fumée, aveyronnaise", price: "6,50 · 10", desc: "80 g ou 150 g" },
        { name: "Jambon ibérique Cebo de Campo, Guijuelo, 36 mois", price: "12 · 20", desc: "50 g ou 100 g" },
        { name: "Sélection de fromages aveyronnais", price: "6 · 11", desc: "50 g ou 100 g. Caussenard, tomme de brebis de la famille Vernières ; Encalat, brebis ; Grizou de Marcillac, vache frottée au vin rouge ; Tome de Soulage, chèvre." },
        { name: "La planche", price: "24", desc: "jambon, saucisse, duo de fromages", allergens: "Gluten, lait" }
      ]
    },
    {
      id: "enfants",
      label: "Enfants",
      title: "Pour vos enfants",
      subtitle: "Jusqu’à 8 ans",
      items: [
        { name: "Suggestion du chef et dessert au choix", price: "14" }
      ]
    },
    {
      id: "cocktails",
      label: "Cocktails",
      title: "Cocktails",
      subtitle: "Au comptoir",
      items: [
        { name: "Pear Velvet", price: "10", desc: "poire confite aux épices, whisky, amaretto" },
        { name: "Espresso Martini", price: "10", desc: "Kahlúa, vodka, café, vanille" },
        { name: "Pardi, maison Antech", price: "10", desc: "quinquina, crémant de Limoux, spritz français" },
        { name: "Hugo", price: "9", desc: "liqueur de fleur de sureau, eau gazeuse, prosecco" },
        { name: "White Bramble", price: "10", desc: "gin, mûre, vermouth blanc, citron" },
        { name: "Spritz", price: "9", desc: "Aperol, eau gazeuse, prosecco" },
        { name: "Caipirinha", price: "10", desc: "citron vert, cachaça, sucre" },
        { name: "Pimm’s n° 1", price: "10", desc: "liqueur de plantes, limonade, fruits frais" },
        { name: "Basil d’Ernesto", price: "10", desc: "bergamote, gin, basilic, citron" },
        { name: "Chambord", price: "10", desc: "liqueur de framboise, vodka, jus d’ananas" },
        { name: "Spicy Mango", price: "10", desc: "tequila, mangue, ananas, hibiscus, piment" },
        { name: "Mojito", price: "10", desc: "rhum, menthe fraîche, citron, eau gazeuse" },
        { name: "Chartreuse Sour", price: "10", desc: "chartreuse verte, vodka, citron" }
      ]
    },
    {
      id: "sans-alcool",
      label: "Sans alcool",
      title: "Sans alcool",
      subtitle: "Au comptoir",
      items: [
        { name: "Thé glacé aux fruits rouges", price: "4,50" },
        { name: "Limonade", price: "4,50", desc: "sucre, citron, eau gazeuse" },
        { name: "Citronnade", price: "4,50", desc: "citron, concombre, eau gazeuse" },
        { name: "Soft Berry", price: "7", desc: "fraise, ginger beer, citron vert" },
        { name: "Virgin Mojito", price: "6", desc: "menthe fraîche, citron, eau gazeuse" },
        { name: "Virgin Moscow Mule", price: "7", desc: "gingembre, citron" },
        { name: "Downtown Verveine", price: "6", desc: "verveine, noisette, gingembre" },
        { name: "No Gin Tonic JNPR", price: "7", desc: "tonic, genièvre" },
        { name: "No Spritz SPRZ", price: "7", desc: "eau gazeuse, orange" },
        { name: "Golden Hour", price: "8", desc: "jus d’abricot, mangue, passion, citron" },
        { name: "Jus frais pressé, orange ou citron", price: "5,50" },
        { name: "Jus de pomme, pomme-framboise ou tomate", price: "4,80", desc: "Sibio, Pyrénées-Orientales" },
        { name: "Badoit rouge, 33 cl", price: "3,20" },
        { name: "Fuze Tea, Coca-Cola, Coca-Cola zéro, 33 cl", price: "3,50" },
        { name: "Schweppes agrumes ou tonic, 25 cl", price: "3,50" },
        { name: "Fever-Tree tonic water, 20 cl", price: "4,50" }
      ]
    },
    {
      id: "aperitifs",
      label: "Apéritifs",
      title: "Apéritifs",
      subtitle: "Locaux et classiques",
      sections: [
        {
          title: "Apéritifs locaux",
          items: [
            { name: "Maury Alcôve, vin doux naturel, Clos des Vins d’Amour", price: "8" },
            { name: "Maccabeu, D. Bertrand-Bergé, vin doux naturel", price: "7" },
            { name: "Muscat de Saint-Jean-de-Minervois, Clos du Gravillas", price: "7" },
            { name: "Pastis, Maison Cabanel, Carcassonne", price: "3,80" },
            { name: "Vermouth rouge ou blanc, Kina Karo, A. Carrelas", price: "4,50" }
          ]
        },
        {
          title: "Apéritifs",
          items: [
            { name: "Martini rouge ou blanc, Suze, muscat de Rivesaltes", price: "3,20" },
            { name: "Pastis 51 ou Ricard", price: "3,20" },
            { name: "Campari", price: "3,50" },
            { name: "Kir", price: "5", desc: "crème de cassis, mûre ou pêche, vin blanc sec" },
            { name: "Kir pétillant", price: "10", desc: "cassis, mûre ou pêche, crémant F. Antech" }
          ]
        }
      ]
    },
    {
      id: "bieres",
      label: "Bières & cidre",
      title: "Bières et cidre",
      subtitle: "Au comptoir",
      items: [
        { name: "Pression blonde Estrella Damm, 25 cl", price: "4" },
        { name: "Pression Blanche de Bruxelles, 25 cl", price: "4,50" },
        { name: "Alaryk, Béziers, blonde ou ambrée, 33 cl", price: "6" },
        { name: "Gorge Fraîche, Béziers, blonde, blanche ou IPA, 33 cl", price: "5,50" },
        { name: "Bière sans alcool 1664, 33 cl", price: "4,50" },
        { name: "Cidre de Normandie, 33 cl", price: "5,50" }
      ]
    },
    {
      id: "spiritueux",
      label: "Spiritueux",
      title: "Spiritueux",
      subtitle: "Gins, rhums, whiskies, liqueurs et digestifs",
      sections: [
        {
          title: "Gins",
          note: "4 cl",
          items: [
            { name: "Tanqueray, Angleterre", price: "5,50" },
            { name: "Avis de Tempête, Bretagne", price: "7" },
            { name: "Hendrick’s, Écosse", price: "9" },
            { name: "Le Gin, Christian Drouin, France", price: "7" },
            { name: "Résidence, France", price: "7,50" },
            { name: "YuGin, France", price: "6,50" },
            { name: "Brockmans, Angleterre", price: "7" }
          ]
        },
        {
          title: "Rhums et vodka",
          note: "4 cl",
          items: [
            { name: "Sailor Jerry, Écosse", price: "6" },
            { name: "Diplomático, Venezuela", price: "7" },
            { name: "Zacapa 23 ans, Guatemala", price: "13" },
            { name: "Planteray XO, Barbade", price: "10" },
            { name: "Botran n° 15, Guatemala", price: "7" },
            { name: "Zubrowka Biala", price: "5,50" }
          ]
        },
        {
          title: "Whiskies et bourbon",
          note: "4 cl",
          items: [
            { name: "Togouchi Premium, Japon", price: "6,50" },
            { name: "Bushmills, Irlande", price: "6,50" },
            { name: "Bellevoye finition sauternes, France", price: "6,50" },
            { name: "Glenmorangie 10 ans, Écosse", price: "8" },
            { name: "Jack Daniel’s, États-Unis", price: "5,50" }
          ]
        },
        {
          title: "Liqueurs",
          note: "4 cl",
          items: [
            { name: "Baileys", price: "6" },
            { name: "Amaretto", price: "6,50" },
            { name: "Hedonist, cognac et liqueur de gingembre", price: "8" },
            { name: "Noces Royales, cognac et liqueur de poire", price: "9" },
            { name: "Chartreuse verte ou jaune", price: "9" },
            { name: "Maison Cabanel, menthe, citron ou mandarine", price: "5,50" },
            { name: "Douceur Bohème, liqueur de gin", price: "6" }
          ]
        },
        {
          title: "Digestifs",
          note: "4 cl",
          items: [
            { name: "Cognac Planat VSOP bio", price: "7" },
            { name: "Cognac Martell VSOP", price: "11" },
            { name: "Calvados Château du Breuil, Pays d’Auge", price: "6" },
            { name: "Calvados Coquerel VS", price: "6" },
            { name: "Armagnac Résistance, Domaine de Laballe", price: "7,50" },
            { name: "Bas-armagnac Exode XIV, Domaine de Laballe", price: "8,50" },
            { name: "Vieille prune, Gayral", price: "8,50" },
            { name: "Poire williams, Massenez", price: "6" }
          ]
        }
      ]
    }
  ],
  notes: {
    table: "Prix en euros. Deux prix : petite assiette · grande assiette. Viandes d’Aveyron et d’Aubrac, France. Toute allergie s’annonce à la commande : un plat commandé sans allergie signalée reste facturé.",
    bar: "Prix en euros."
  }
};
