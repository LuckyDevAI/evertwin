const ids = ['countdown','watchlist','gratitude','bills','places','plants','books','team','menu','checklists'];
const titles: Record<string,string[]> = {
 it:['Conto alla rovescia','Cinema e serie TV','Diario della gratitudine','Spese e abbonamenti','Luoghi del cuore','Cura delle piante','Biblioteca personale','Squadra del cuore','Menu settimanale','Checklist da non dimenticare'],
 en:['Event countdown','Cinema and TV series','Gratitude journal','Bills and subscriptions','Favorite places','Plant care','Personal library','Favorite team','Weekly menu','Reusable checklists'],
 es:['Cuenta atrás','Cine y series','Diario de gratitud','Gastos y suscripciones','Lugares favoritos','Cuidado de plantas','Biblioteca personal','Equipo favorito','Menú semanal','Listas reutilizables'],
 fr:['Compte à rebours','Cinéma et séries','Journal de gratitude','Dépenses et abonnements','Lieux favoris','Entretien des plantes','Bibliothèque personnelle','Équipe favorite','Menu hebdomadaire','Listes réutilisables'],
 de:['Countdown','Filme und Serien','Dankbarkeitstagebuch','Ausgaben und Abonnements','Lieblingsorte','Pflanzenpflege','Persönliche Bibliothek','Lieblingsteam','Wochenmenü','Wiederverwendbare Checklisten'],
 pt:['Contagem regressiva','Cinema e séries','Diário de gratidão','Despesas e assinaturas','Lugares favoritos','Cuidados com plantas','Biblioteca pessoal','Equipa favorita','Menu semanal','Listas reutilizáveis'],
 nl:['Aftellen','Films en series','Dankbaarheidsdagboek','Uitgaven en abonnementen','Favoriete plekken','Plantenverzorging','Persoonlijke bibliotheek','Favoriete team','Weekmenu','Herbruikbare checklists'],
 pl:['Odliczanie','Filmy i seriale','Dziennik wdzięczności','Wydatki i subskrypcje','Ulubione miejsca','Pielęgnacja roślin','Biblioteka osobista','Ulubiona drużyna','Menu tygodniowe','Listy wielokrotnego użytku'],
 sv:['Nedräkning','Film och serier','Tacksamhetsdagbok','Utgifter och abonnemang','Favoritplatser','Växtvård','Personligt bibliotek','Favoritlag','Veckomeny','Återanvändbara checklistor'],
 da:['Nedtælling','Film og serier','Taknemmelighedsdagbog','Udgifter og abonnementer','Favoritsteder','Plantepleje','Personligt bibliotek','Favorithold','Ugemenu','Genanvendelige tjeklister'],
 no:['Nedtelling','Film og serier','Takknemlighetsdagbok','Utgifter og abonnementer','Favorittsteder','Plantestell','Personlig bibliotek','Favorittlag','Ukemeny','Gjenbrukbare sjekklister'],
 fi:['Lähtölaskenta','Elokuvat ja sarjat','Kiitollisuuspäiväkirja','Kulut ja tilaukset','Suosikkipaikat','Kasvien hoito','Oma kirjasto','Suosikkijoukkue','Viikon ruokalista','Uudelleenkäytettävät listat']
};
export const personalTranslations=Object.fromEntries(Object.entries(titles).map(([lang,labels])=>[lang,Object.fromEntries(ids.map((id,i)=>[`personal.${id}`,labels[i]]))]));

const hubTitles: Record<string, string> = { it: "Personale", en: "Personal", es: "Personal", fr: "Personnel", de: "Persönlich", pt: "Pessoal", nl: "Persoonlijk", pl: "Osobiste", sv: "Personligt", da: "Personligt", no: "Personlig", fi: "Henkilökohtainen" };
for (const [language, dictionary] of Object.entries(personalTranslations)) dictionary["tab.personal"] = hubTitles[language] || "Personal";
const restaurantTitles: Record<string,string> = {it:'Ristoranti',en:'Restaurants',es:'Restaurantes',fr:'Restaurants',de:'Restaurants',pt:'Restaurantes',nl:'Restaurants',pl:'Restauracje',sv:'Restauranger',da:'Restauranter',no:'Restauranter',fi:'Ravintolat'};
for (const [language,dictionary] of Object.entries(personalTranslations)) dictionary['personal.restaurants']=restaurantTitles[language]||'Restaurants';
