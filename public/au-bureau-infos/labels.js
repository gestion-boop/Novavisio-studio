(() => {
  const keys = 'title intro book directions about story hours everyDay services together parking parkingDetail cards cardsDetail kids kidsDetail veggie veggieDetail cinema cinemaDetail takeaway takeawayDetail point loyalty find address phone booking notice beers salads butcher'.split(' ');
  const dictionary = {
    en: [
      'A brasserie inspired by London pubs','Lunch, drinks, dinner or a night out: since 1989, Au Bureau has welcomed guests with generous burgers, draught beers and brasserie favourites.','Book a table','Directions','Our pub','Dark wood, leather booths and a pub bar: Au Bureau Narbonne brings the feel of an English pub to the CGR cinema. Enjoy more than 15 draught beers, house cocktails, regional burgers and pub classics with friends or family.','Opening hours','Open seven days a week','Services','Everything for a good time','Parking','Available to restaurant guests','Bank cards','Card payments accepted','Kids’ menu','The P’tit Boss menu for under-10s','Vegetarian options','Vegetarian dishes on the menu','CGR cinema','Perfect before or after a film','Dine in or take away','Order online at aubureau.fr','€1 = 1 point','The Au Bureau loyalty programme: redeem your points for discounts.','Find us','Address','Phone','Reservations','Drink responsibly · NovaTour immersive tour','Draught beers','Salads','Butcher’s selection'
    ],
    es: [
      'Una brasserie inspirada en los pubs de Londres','Almuerzos, aperitivos, cenas y veladas: desde 1989, Au Bureau ofrece hamburguesas generosas, cerveza de barril y clásicos de brasserie.','Reservar mesa','Cómo llegar','Nuestro pub','Madera oscura, cuero y una barra de pub: Au Bureau Narbonne recrea el ambiente de un pub inglés en el cine CGR. Más de 15 cervezas de barril, cócteles de la casa, hamburguesas regionales y platos de pub para compartir con amigos o en familia.','Horario','Abierto todos los días','Servicios','Todo para pasar un buen rato','Aparcamiento','Disponible para clientes del restaurante','Tarjetas bancarias','Se aceptan pagos con tarjeta','Menú infantil','Menú P’tit Boss para menores de 10 años','Opciones vegetarianas','Platos vegetarianos en la carta','Cine CGR','Ideal antes o después de la película','En el local o para llevar','Pedidos en aubureau.fr','1 € = 1 punto','Programa de fidelidad Au Bureau: cambia tus puntos por descuentos.','Dónde estamos','Dirección','Teléfono','Reservas','Consume alcohol con moderación · Visita inmersiva NovaTour','Cervezas de barril','Ensaladas','Selección de carnes'
    ],
    de: [
      'Eine Brasserie nach dem Vorbild Londoner Pubs','Ob Mittagessen, Aperitif, Abendessen oder ein Abend mit Freunden: Seit 1989 serviert Au Bureau saftige Burger, Fassbier und Brasserie-Klassiker.','Tisch reservieren','Anfahrt','Unser Pub','Dunkles Holz, Ledersitze und eine Pub-Theke: Au Bureau Narbonne bringt englisches Pub-Flair ins CGR-Kino. Mehr als 15 Fassbiere, hausgemachte Cocktails, regionale Burger und Pub-Gerichte laden zum Genießen mit Freunden oder Familie ein.','Öffnungszeiten','Sieben Tage die Woche geöffnet','Angebot','Alles für eine schöne Zeit','Parkplätze','Für Gäste des Restaurants','Kartenzahlung','Kartenzahlung möglich','Kindermenü','P’tit-Boss-Menü für Kinder unter 10 Jahren','Vegetarische Auswahl','Vegetarische Gerichte auf der Karte','CGR-Kino','Ideal vor oder nach dem Film','Vor Ort oder zum Mitnehmen','Online bestellen auf aubureau.fr','1 € = 1 Punkt','Das Treueprogramm von Au Bureau: Punkte gegen Rabatte eintauschen.','So finden Sie uns','Adresse','Telefon','Reservierung','Alkohol in Maßen genießen · Virtueller Rundgang von NovaTour','Fassbiere','Salate','Fleischauswahl'
    ],
    nl: [
      'Een brasserie geïnspireerd op Londense pubs','Lunch, borrel, diner of een avond uit: sinds 1989 verwelkomt Au Bureau gasten met royale burgers, tapbier en brasserieklassiekers.','Reserveer een tafel','Route','Onze pub','Donker hout, leren banken en een pubbar: Au Bureau Narbonne brengt de sfeer van een Engelse pub naar de CGR-bioscoop. Geniet met vrienden of familie van meer dan 15 tapbieren, huiscocktails, regionale burgers en pubgerechten.','Openingstijden','Zeven dagen per week open','Voorzieningen','Alles voor een fijne tijd','Parkeren','Beschikbaar voor restaurantgasten','Betaalkaarten','Betalen met kaart mogelijk','Kindermenu','Het P’tit Boss-menu voor kinderen jonger dan 10 jaar','Vegetarische opties','Vegetarische gerechten op de kaart','CGR-bioscoop','Ideaal voor of na de film','Hier eten of afhalen','Online bestellen via aubureau.fr','€ 1 = 1 punt','Het spaarprogramma van Au Bureau: wissel punten in voor korting.','Zo vind je ons','Adres','Telefoon','Reserveringen','Drink met mate · Virtuele rondleiding van NovaTour','Tapbieren','Salades','Vleesselectie'
    ],
    it: [
      'Una brasserie ispirata ai pub londinesi','Pranzi, aperitivi, cene e serate: dal 1989 Au Bureau accoglie gli ospiti con hamburger generosi, birre alla spina e classici da brasserie.','Prenota un tavolo','Indicazioni','Il nostro pub','Legno scuro, divanetti in pelle e il bancone del pub: Au Bureau Narbonne ricrea l’atmosfera di un pub inglese nel cinema CGR. Più di 15 birre alla spina, cocktail della casa, hamburger regionali e piatti da pub da gustare con gli amici o in famiglia.','Orari','Aperto tutti i giorni','Servizi','Tutto per trascorrere un bel momento','Parcheggio','A disposizione dei clienti del ristorante','Carte di pagamento','Pagamento con carta accettato','Menù bambini','Menù P’tit Boss per bambini sotto i 10 anni','Opzioni vegetariane','Piatti vegetariani in menù','Cinema CGR','Ideale prima o dopo il film','Al locale o da asporto','Ordina online su aubureau.fr','1 € = 1 punto','Il programma fedeltà Au Bureau: scambia i tuoi punti con buoni sconto.','Come trovarci','Indirizzo','Telefono','Prenotazioni','Bevi con moderazione · Visita immersiva NovaTour','Birre alla spina','Insalate','Selezione di carni'
    ],
  };
  const timeLabels = {
    fr:['aujourd’hui','Ouvert · jusqu’à {time}','Fermé · ouvre à {time}','Fermé · ouvre demain à {time}'],
    en:['today','Open · until {time}','Closed · opens at {time}','Closed · opens tomorrow at {time}'],
    es:['hoy','Abierto · hasta las {time}','Cerrado · abre a las {time}','Cerrado · abre mañana a las {time}'],
    de:['heute','Geöffnet · bis {time}','Geschlossen · öffnet um {time}','Geschlossen · öffnet morgen um {time}'],
    nl:['vandaag','Open · tot {time}','Gesloten · opent om {time}','Gesloten · opent morgen om {time}'],
    it:['oggi','Aperto · fino alle {time}','Chiuso · apre alle {time}','Chiuso · apre domani alle {time}'],
  };
  const preferred = (new URLSearchParams(location.search).get('lang') || 'fr').toLowerCase().split('-')[0];
  const lang = Object.hasOwn(timeLabels, preferred) ? preferred : 'fr';
  document.documentElement.lang = lang;
  const labels = dictionary[lang];
  if (labels) {
    document.querySelectorAll('[data-i18n]').forEach(node => {
      const value = labels[keys.indexOf(node.dataset.i18n)];
      if (value) node.textContent = value;
    });
    document.querySelectorAll('[data-alt]').forEach(node => {
      const value = labels[keys.indexOf(node.dataset.alt)];
      if (value) node.alt = value;
    });
    document.title = 'Au Bureau Narbonne – ' + labels[keys.indexOf('services')];
  }
  const timeFormatter = new Intl.DateTimeFormat(lang, {timeZone:'UTC',hour:'numeric',minute:'2-digit'});
  const dayFormatter = new Intl.DateTimeFormat(lang, {timeZone:'UTC',weekday:'long'});
  const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'});
  const dayOrder = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const fmt = minutes => timeFormatter.format(new Date(Date.UTC(2020,0,1,0,minutes)));
  const opening = 630;
  const closing = i => i===5||i===6 ? 1380 : 1320;
  function refresh(){
    const now = Object.fromEntries(clock.formatToParts(new Date()).map(({type,value})=>[type,value]));
    const day = dayOrder.indexOf(now.weekday);
    const minute = Number(now.hour)*60 + Number(now.minute);
    const [today,openUntil,opensAt,opensTomorrow] = timeLabels[lang];
    document.getElementById('hours').innerHTML = [1,2,3,4,5,6,0].map(i=>{
      const active=i===day;
      const name=dayFormatter.format(new Date(Date.UTC(2020,0,5+i)));
      return '<div class="d'+(active?' today':'')+'"><b>'+name+(active?' <small>· '+today+'</small>':'')+'</b><span>'+fmt(opening)+' – '+fmt(closing(i))+'</span></div>';
    }).join('');
    const open=minute>=opening&&minute<closing(day);
    const status=document.getElementById('st');
    status.classList.toggle('open',open);
    const template=open?openUntil:minute<opening?opensAt:opensTomorrow;
    status.querySelector('span').textContent=template.replace('{time}',fmt(open?closing(day):opening));
  }
  refresh();
  setInterval(refresh,60000);
})();
