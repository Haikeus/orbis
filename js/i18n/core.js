'use strict';
/* ============================================================================
   i18n.js — локализация (RU/UK/EN/FR) + процедурная музыка для «ЕВРОПА: ФРОНТ».
   Подключать ПОСЛЕ game.js (инлайн следующим <script>), один раз:
   здесь объявлены const I18N и функции t/setLang/applyI18n/openSettingsPanel.

   Честный охват: переводится ОСНОВНОЙ интерфейс (меню, кнопки, панели-ярлыки,
   настройки, бой). Длинные тексты панелей, журнал, названия стран/городов и
   динамические сообщения game.js остаются на русском, пока их код не начнёт
   вызывать t('key') или ставить data-i18n="key" на элементы.

   Музыка: window.MusicEngine — полностью отдельный от musicOn/toggleMusic
   в game.js (их не трогает и не переопределяет). Если включить обе — будут
   играть обе; родителю стоит перевесить #btnMusic на MusicEngine.toggle().
   ========================================================================== */
"use strict";

/* --- таблица строк: [key, RU, UK, EN, FR]. Один источник => паритет ключей. */
const MF_I18N_TABLE = [
  /* игра / меню */
  ["doc_title","ЕВРОПА: ФРОНТ — карта, города и пошаговые бои","ЄВРОПА: ФРОНТ — карта, міста та покрокові бої","EUROPE: FRONT — map, cities and turn-based battles","EUROPE : FRONT — carte, villes et batailles au tour par tour"],
  ["game_title","⚔️ ЕВРОПА: ФРОНТ","⚔️ ЄВРОПА: ФРОНТ","⚔️ EUROPE: FRONT","⚔️ EUROPE : FRONT"],
  ["game_title_short","ЕВРОПА: ФРОНТ","ЄВРОПА: ФРОНТ","EUROPE: FRONT","EUROPE : FRONT"],
  ["game_subtitle","Настоящая карта Европы: 46 стран, 650 областей, 1453 города, посёлка и села.<br>Фронт движется волнами, а за каждый город и село — пошаговый бой на гексах, как в «Героях» и «Битве за Веснот».","Справжня карта Європи: 46 країн, 650 областей, 1453 міста, селища й села.<br>Фронт рухається хвилями, а за кожне місто й село — покроковий бій на гексах, як у «Героях» і «Битві за Веснот».","A real map of Europe: 46 countries, 650 regions, 1,453 cities, towns and villages.<br>The front moves in waves, and every city and village is a turn-based hex battle, like in Heroes and The Battle for Wesnoth.","Une vraie carte de l'Europe : 46 pays, 650 régions, 1 453 villes, bourgs et villages.<br>Le front avance par vagues, et chaque ville et village se dispute en bataille hexagonale au tour par tour, comme dans Heroes et The Battle for Wesnoth."],
  ["menu","Меню","Меню","Menu","Menu"],
  ["menu_btn","☰ Меню","☰ Меню","☰ Menu","☰ Menu"],
  ["start","Старт","Старт","Start","Démarrer"],
  ["start_game","⚔️ Начать игру","⚔️ Почати гру","⚔️ Start game","⚔️ Commencer la partie"],
  ["new_game","Новая игра","Нова гра","New game","Nouvelle partie"],
  ["continue_game","▶ Продолжить сохранённую игру","▶ Продовжити збережену гру","▶ Continue saved game","▶ Continuer la partie sauvegardée"],
  ["save","Сохранить","Зберегти","Save","Sauvegarder"],
  ["saved","💾 Сохранено.","💾 Збережено.","💾 Saved.","💾 Sauvegardé."],
  ["settings","Настройки","Налаштування","Settings","Paramètres"],
  ["language","Язык","Мова","Language","Langue"],
  ["close","Закрыть","Закрити","Close","Fermer"],
  ["close_btn","✖ Закрыть","✖ Закрити","✖ Close","✖ Fermer"],
  ["back","Назад","Назад","Back","Retour"],
  ["cancel","Отмена","Скасувати","Cancel","Annuler"],
  ["confirm","Подтвердить","Підтвердити","Confirm","Confirmer"],
  ["yes","Да","Так","Yes","Oui"],
  ["no","Нет","Ні","No","Non"],
  ["on","вкл","увімк.","on","activé"],
  ["off","выкл","вимк.","off","désactivé"],
  ["help","Помощь","Допомога","Help","Aide"],
  ["loading","Загрузка…","Завантаження…","Loading…","Chargement…"],
  /* режимы и старт */
  ["solo","👤 Один против ИИ","👤 Один проти ШІ","👤 Solo vs AI","👤 Solo contre l'IA"],
  ["hotseat","👥 Вдвоём на одном устройстве","👥 Удвох на одному пристрої","👥 Two players, one device","👥 À deux sur le même appareil"],
  ["online","🌐 Игра по сети","🌐 Гра мережею","🌐 Online game","🌐 Partie en ligne"],
  ["create_room","🏠 Создать комнату","🏠 Створити кімнату","🏠 Create room","🏠 Créer un salon"],
  ["join_room","Войти по коду","Увійти за кодом","Join by code","Rejoindre avec un code"],
  ["room_code","Код комнаты","Код кімнати","Room code","Code du salon"],
  ["room_code_placeholder","КОД КОМНАТЫ","КОД КІМНАТИ","ROOM CODE","CODE DU SALON"],
  ["your_name_label","Твоё имя:","Твоє ім'я :","Your name:","Ton nom :"],
  ["start_online","⚔️ Начать сетевую игру (хозяин)","⚔️ Почати мережеву гру (господар)","⚔️ Start online game (host)","⚔️ Lancer la partie en ligne (hôte)"],
  ["player","Игрок","Гравець","Player","Joueur"],
  ["player_n","Игрок {n}","Гравець {n}","Player {n}","Joueur {n}"],
  ["host","Хозяин","Господар","Host","Hôte"],
  ["choose_country","Выбери страну","Обери країну","Choose a country","Choisis un pays"],
  ["scenario","Сценарий","Сценарій","Scenario","Scénario"],
  ["scenario_label","Сценарий:","Сценарій:","Scenario:","Scénario :"],
  ["scenario_2026","2026 — современная Европа","2026 — сучасна Європа","2026 — modern Europe","2026 — Europe moderne"],
  ["scenario_1939","1939 — накануне Второй мировой","1939 — напередодні Другої світової","1939 — on the eve of WWII","1939 — à la veille de la Seconde Guerre mondiale"],
  ["scenario_1914","1914 — Первая мировая","1914 — Перша світова","1914 — First World War","1914 — Première Guerre mondiale"],
  ["difficulty","Сложность","Складність","Difficulty","Difficulté"],
  ["difficulty_label","Сложность:","Складність:","Difficulty:","Difficulté :"],
  ["diff_easy","Лёгкая","Легка","Easy","Facile"],
  ["diff_normal","Нормальная","Нормальна","Normal","Normale"],
  ["diff_hard","Тяжёлая","Важка","Hard","Difficile"],
  ["nukes","Ядерное оружие","Ядерна зброя","Nuclear weapons","Armes nucléaires"],
  ["nukes_label","☢️ ядерное оружие","☢️ ядерна зброя","☢️ nuclear weapons","☢️ armes nucléaires"],
  ["hotseat_hint","Нажимай на страны по очереди: первая — Игрок 1, вторая — Игрок 2 и т.д. Потом «Начать». Ходы по очереди на одном устройстве, бои между людьми — тоже по очереди.","Натискай на країни по черзі: перша — Гравець 1, друга — Гравець 2 тощо. Потім «Почати». Ходи по черзі на одному пристрої, бої між людьми — теж по черзі.","Tap countries in turn: the first is Player 1, the second Player 2, and so on. Then press Start. Turns alternate on one device, and battles between people do too.","Touche les pays à tour de rôle : le premier est le Joueur 1, le deuxième le Joueur 2, etc. Puis « Commencer ». Les tours alternent sur le même appareil, les batailles entre joueurs aussi."],
  ["online_hint","Сеть работает через публичный MQTT-брокер, свой сервер не нужен. Нужен интернет. Хозяин комнаты создаёт её и говорит код друзьям; каждый выбирает страну, хозяин жмёт «Начать сетевую игру». Остальными странами играет ИИ. Если брокер недоступен — игра честно скажет об этом, тогда выручит режим «Вдвоём на одном устройстве».","Мережа працює через публічний MQTT-брокер, свій сервер не потрібен. Потрібен інтернет. Господар створює кімнату й каже код друзям; кожен обирає країну, господар тисне «Почати мережеву гру». Іншими країнами грає ШІ. Якщо брокер недоступний — гра чесно скаже про це, тоді виручить режим «Удвох на одному пристрої».","Online play uses a public MQTT broker, no server of your own needed. Internet is required. The host creates a room and tells friends the code; everyone picks a country, the host presses Start online game. The AI plays the other countries. If the broker is down the game will say so honestly — then two-players-one-device mode will save the day.","Le jeu en ligne passe par un broker MQTT public, aucun serveur personnel requis. Internet est nécessaire. L'hôte crée un salon et donne le code à ses amis ; chacun choisit un pays, l'hôte lance la partie en ligne. L'IA joue les autres pays. Si le broker est indisponible, le jeu le dira franchement — le mode à deux sur le même appareil prendra le relais."],
  ["goal","Цель","Мета","Goal","Objectif"],
  ["goal_text","Цель: занять 35% всех населённых пунктов Европы или 15 столиц. Карта областей — Natural Earth, населённые пункты — GeoNames (CC BY).","Мета: зайняти 35% усіх населених пунктів Європи або 15 столиць. Карта областей — Natural Earth, населені пункти — GeoNames (CC BY).","Goal: take 35% of all settlements in Europe or 15 capitals. Region map — Natural Earth, settlements — GeoNames (CC BY).","Objectif : prendre 35 % de toutes les localités d'Europe ou 15 capitales. Carte des régions — Natural Earth, localités — GeoNames (CC BY)."],
  ["world","Мир","Світ","World","Monde"],
  ["europe","Европа","Європа","Europe","Europe"],
  ["world_map","Карта мира","Карта світу","World map","Carte du monde"],
  ["europe_map","Карта Европы","Карта Європи","Map of Europe","Carte de l'Europe"],
  /* ход / карта */
  ["end_turn","Конец хода","Кінець ходу","End turn","Fin du tour"],
  ["end_turn_btn","Конец хода ▶","Кінець ходу ▶","End turn ▶","Fin du tour ▶"],
  ["your_turn","Твой ход","Твій хід","Your turn","À toi de jouer"],
  ["enemy_turn","Ход противника","Хід суперника","Enemy turn","Tour de l'ennemi"],
  ["turn_n","Ход {n}","Хід {n}","Turn {n}","Tour {n}"],
  ["wait","Подожди…","Зачекай…","Wait…","Patiente…"],
  ["select_place","Выбери город, село или область на карте","Обери місто, село або область на карті","Select a city, village or region on the map","Choisis une ville, un village ou une région sur la carte"],
  ["select_place_hint","Колесо мыши или щипок — масштаб. На приближении видны сёла и посёлки. Свой населённый пункт с гарнизоном можно отправить в наступление волной на вражеский — там начнётся пошаговый бой на гексах.","Колісце миші або щипок — масштаб. На наближенні видно села й селища. Свій населений пункт із гарнізоном можна відправити в наступ хвилею на ворожий — там почнеться покроковий бій на гексах.","Mouse wheel or pinch to zoom. Villages and towns appear when zoomed in. Send your garrisoned settlement in a wave offensive against an enemy one — a turn-based hex battle will begin there.","Molette ou pincement pour zoomer. Les villages et bourgs apparaissent en zoomant. Envoie ta localité avec garnison en offensive par vagues contre une localité ennemie — une bataille hexagonale au tour par tour y commencera."],
  ["front_reports","📜 Сводки фронта","📜 Зведення фронту","📜 Front reports","📜 Rapports du front"],
  ["capital","Столица","Столиця","Capital","Capitale"],
  ["city","Город","Місто","City","Ville"],
  ["village","Село","Село","Village","Village"],
  ["population","Население","Населення","Population","Population"],
  ["garrison","Гарнизон","Гарнізон","Garrison","Garnison"],
  ["fortification","Укрепления","Укріплення","Fortifications","Fortifications"],
  ["build","Строить","Будувати","Build","Construire"],
  ["upgrade","Улучшить","Покращити","Upgrade","Améliorer"],
  /* ресурсы */
  ["money","Деньги","Гроші","Money","Argent"],
  ["food","Еда","Їжа","Food","Nourriture"],
  ["steel","Сталь","Сталь","Steel","Acier"],
  ["oil","Нефть","Нафта","Oil","Pétrole"],
  ["manpower","Резервы людей","Резерви людей","Manpower reserves","Réserves humaines"],
  ["divisions","Дивизии","Дивізії","Divisions","Divisions"],
  ["resources","Ресурсы","Ресурси","Resources","Ressources"],
  ["income","Доход","Дохід","Income","Revenus"],
  ["expenses","Расходы","Витрати","Expenses","Dépenses"],
  ["budget","Бюджет","Бюджет","Budget","Budget"],
  ["taxes","Налоги","Податки","Taxes","Impôts"],
  /* панели */
  ["diplomacy","Дипломатия","Дипломатія","Diplomacy","Diplomatie"],
  ["diplomacy_trade","🤝 Дипломатия и торговля","🤝 Дипломатія і торгівля","🤝 Diplomacy and trade","🤝 Diplomatie et commerce"],
  ["countries_btn","🤝 Страны…","🤝 Країни…","🤝 Countries…","🤝 Pays…"],
  ["trade","Торговля","Торгівля","Trade","Commerce"],
  ["trade_btn","💱 Торговля…","💱 Торгівля…","💱 Trade…","💱 Commerce…"],
  ["market","Рынок","Ринок","Market","Marché"],
  ["fleet","Флот","Флот","Fleet","Flotte"],
  ["fleet_btn","⚓ Флот…","⚓ Флот…","⚓ Fleet…","⚓ Flotte…"],
  ["generals","Генералы","Генерали","Generals","Généraux"],
  ["generals_btn","🎖 Генералы…","🎖 Генерали…","🎖 Generals…","🎖 Généraux…"],
  ["spies","Шпионы","Шпигуни","Spies","Espions"],
  ["spies_btn","🕵️ Шпионы…","🕵️ Шпигуни…","🕵️ Spies…","🕵️ Espions…"],
  ["missions","Миссии","Місії","Missions","Missions"],
  ["missions_btn","🎯 Миссии…","🎯 Місії…","🎯 Missions…","🎯 Missions…"],
  ["missions_records","🎯 Миссии и рекорды","🎯 Місії та рекорди","🎯 Missions and records","🎯 Missions et records"],
  ["strategy","Стратегия","Стратегія","Strategy","Stratégie"],
  ["strategy_btn","☢️ Стратегия…","☢️ Стратегія…","☢️ Strategy…","☢️ Stratégie…"],
  ["strategic_weapons","☢️ Стратегическое оружие","☢️ Стратегічна зброя","☢️ Strategic weapons","☢️ Armes stratégiques"],
  ["blocs","Блоки","Блоки","Blocs","Blocs"],
  ["economy","Экономика","Економіка","Economy","Économie"],
  ["society","Общество","Суспільство","Society","Société"],
  ["drones","Дроны","Дрони","Drones","Drones"],
  ["drone_strike","Удар дронов","Удар дронів","Drone strike","Frappe de drones"],
  ["air_force","Авиация","Авіація","Air force","Aviation"],
  ["space","Космос","Космос","Space","Espace"],
  ["magic","Магия","Магія","Magic","Magie"],
  ["companies","Компании","Компанії","Companies","Entreprises"],
  ["housing","Жильё","Житло","Housing","Logement"],
  ["satellites","Спутники","Супутники","Satellites","Satellites"],
  ["launch_satellite","Запустить спутник","Запустити супутник","Launch satellite","Lancer un satellite"],
  ["bioweapons","Биооружие","Біозброя","Bioweapons","Armes biologiques"],
  ["weather","Погода","Погода","Weather","Météo"],
  ["research","Исследования","Дослідження","Research","Recherche"],
  ["production","Производство","Виробництво","Production","Production"],
  ["army","Армия","Армія","Army","Armée"],
  ["happiness","Счастье","Щастя","Happiness","Bonheur"],
  ["stability","Стабильность","Стабільність","Stability","Stabilité"],
  /* дипломатия / торговля */
  ["declare_war","Объявить войну","Оголосити війну","Declare war","Déclarer la guerre"],
  ["make_peace","Заключить мир","Укласти мир","Make peace","Faire la paix"],
  ["alliance","Союз","Союз","Alliance","Alliance"],
  ["trade_pact","Торговый пакт","Торговий пакт","Trade pact","Pacte commercial"],
  ["embargo","Эмбарго","Ембарго","Embargo","Embargo"],
  ["relations","Отношения","Відносини","Relations","Relations"],
  ["at_war","Война","Війна","At war","En guerre"],
  ["ally","Союзник","Союзник","Ally","Allié"],
  ["neutral","Нейтралитет","Нейтралітет","Neutral","Neutre"],
  ["buy","Купить","Купити","Buy","Acheter"],
  ["sell","Продать","Продати","Sell","Vendre"],
  ["price","Цена","Ціна","Price","Prix"],
  ["caravan","Караван","Караван","Caravan","Caravane"],
  ["trade_route","Торговый маршрут","Торговий маршрут","Trade route","Route commerciale"],
  /* флот */
  ["build_ship","Построить корабль","Побудувати корабель","Build ship","Construire un navire"],
  ["transport","Транспорт","Транспорт","Transport","Transport"],
  ["destroyer","Эсминец","Есмінець","Destroyer","Destroyer"],
  ["cruiser","Крейсер","Крейсер","Cruiser","Croiseur"],
  ["submarine","Подлодка","Підводний човен","Submarine","Sous-marin"],
  ["landing","Десант","Десант","Landing","Débarquement"],
  ["blockade","Блокада","Блокада","Blockade","Blocus"],
  ["bombard","Обстрел","Обстріл","Bombardment","Bombardement"],
  /* шпионы */
  ["recon","Разведка","Розвідка","Recon","Reconnaissance"],
  ["steal","Украсть","Вкрасти","Steal","Voler"],
  ["sabotage","Диверсия","Диверсія","Sabotage","Sabotage"],
  /* бой */
  ["battle","Бой","Бій","Battle","Bataille"],
  ["naval_battle","Морской бой","Морський бій","Naval battle","Bataille navale"],
  ["retreat","Отступить","Відступити","Retreat","Battre en retraite"],
  ["retreat_btn","🏳 Отступить","🏳 Відступити","🏳 Retreat","🏳 Battre en retraite"],
  ["auto_battle","🤖 Автобой","🤖 Автобій","🤖 Auto-battle","🤖 Bataille auto"],
  ["air_strike","Авиаудар","Авіаудар","Air strike","Frappe aérienne"],
  ["air_strike_btn","✈️ Авиаудар","✈️ Авіаудар","✈️ Air strike","✈️ Frappe aérienne"],
  ["air_strike_title","Один авиаудар за бой","Один авіаудар за бій","One air strike per battle","Une frappe aérienne par bataille"],
  ["choose_target_btn","✈️ Выбери цель…","✈️ Обери ціль…","✈️ Choose a target…","✈️ Choisis une cible…"],
  ["attack","Атака","Атака","Attack","Attaquer"],
  ["defend","Оборона","Оборона","Defend","Défendre"],
  ["move","Движение","Рух","Move","Déplacer"],
  ["victory","Победа!","Перемога!","Victory!","Victoire !"],
  ["defeat","Поражение","Поразка","Defeat","Défaite"],
  ["battle_hint","Выбери свой отряд, затем гекс для движения или врага для удара. Городской гекс даёт сильную защиту. Захвати населённый пункт или разбей всех защитников.","Обери свій загін, потім гекс для руху або ворога для удару. Міський гекс дає сильний захист. Захопи населений пункт або розбий усіх захисників.","Select your unit, then a hex to move or an enemy to strike. A city hex gives strong defence. Capture the settlement or defeat all its defenders.","Sélectionne ton unité, puis un hexagone pour avancer ou un ennemi à frapper. Un hexagone de ville donne une forte défense. Prends la localité ou bats tous ses défenseurs."],
  /* сезоны / погода */
  ["winter","Зима","Зима","Winter","Hiver"],
  ["spring","Весна","Весна","Spring","Printemps"],
  ["summer","Лето","Літо","Summer","Été"],
  ["autumn","Осень","Осінь","Autumn","Automne"],
  ["rain","Дождь","Дощ","Rain","Pluie"],
  ["fog","Туман","Туман","Fog","Brouillard"],
  ["snow","Снег","Сніг","Snow","Neige"],
  /* звук / настройки */
  ["music","Музыка","Музика","Music","Musique"],
  ["music_on","🎵 Музыка: вкл","🎵 Музика: увімк.","🎵 Music: on","🎵 Musique : activée"],
  ["music_off","🎵 Музыка: выкл","🎵 Музика: вимк.","🎵 Music: off","🎵 Musique : désactivée"],
  ["sfx","Звуковые эффекты","Звукові ефекти","Sound effects","Effets sonores"],
  ["sfx_title","Звук боя","Звук бою","Battle sound","Son de bataille"],
  ["sfx_btn_on","🔊 Звук","🔊 Звук","🔊 Sound","🔊 Son"],
  ["sfx_btn_off","🔇 Звук","🔇 Звук","🔇 Sound","🔇 Son"],
  ["sfx_on","🔊 Эффекты: вкл","🔊 Ефекти: увімк.","🔊 Effects: on","🔊 Effets : activés"],
  ["sfx_off","🔇 Эффекты: выкл","🔇 Ефекти: вимк.","🔇 Effects: off","🔇 Effets : désactivés"],
  ["volume","Громкость","Гучність","Volume","Volume"],
  ["music_theme","Тема музыки","Тема музики","Music theme","Thème musical"],
  ["theme_menu","Меню","Меню","Menu","Menu"],
  ["theme_map","Карта","Карта","Map","Carte"],
  ["theme_battle","Бой","Бій","Battle","Bataille"],
  ["settings_note","Переводится основной интерфейс: меню, кнопки и названия панелей. Журнал, названия стран и городов остаются как есть.","Перекладається основний інтерфейс: меню, кнопки й назви панелей. Журнал, назви країн і міст лишаються як є.","The core interface is translated: menus, buttons and panel names. The log, country and city names stay as they are.","L'interface principale est traduite : menus, boutons et noms des panneaux. Le journal, les noms de pays et de villes restent tels quels."],
  ["music_note","Музыка процедурная, играет только после нажатия. Тема меняется кнопками ниже.","Музика процедурна, грає лише після натискання. Тема змінюється кнопками нижче.","Music is procedural and only plays after a tap. Switch its theme with the buttons below.","La musique est procédurale et ne joue qu'après un toucher. Change de thème avec les boutons ci-dessous."]
];

const MF_LANGS = ["ru", "uk", "en", "fr"];
const I18N = { ru: {}, uk: {}, en: {}, fr: {} };
for (const mfRow of MF_I18N_TABLE) {
  for (let mfI = 0; mfI < 4; mfI++) I18N[MF_LANGS[mfI]][mfRow[0]] = mfRow[mfI + 1];
}

function mfStoreGet(mfK) { try { return localStorage.getItem(mfK); } catch (e) { return null; } }
function mfStoreSet(mfK, mfV) { try { localStorage.setItem(mfK, mfV); } catch (e) {} }

let mfLang = mfStoreGet("mf_lang");
if (!MF_LANGS.includes(mfLang)) mfLang = "en"; /* первый запуск — английский, выбор языка сверху */

function getLang() { return mfLang; }

/* t('turn_n', {n: 5}) -> "Ход 5". Фолбэк: текущий язык -> RU -> сам ключ. */
function t(mfKey, mfVars) {
  let mfS = (I18N[mfLang] && I18N[mfLang][mfKey]) || I18N.ru[mfKey] || mfKey;
  if (mfVars) for (const mfK in mfVars) mfS = mfS.split("{" + mfK + "}").join(String(mfVars[mfK]));
  return mfS;
}

function setLang(mfNext) {
  if (!MF_LANGS.includes(mfNext)) return mfLang;
  mfLang = mfNext;
  mfStoreSet("mf_lang", mfLang);
  try { document.documentElement.lang = mfLang; } catch (e) {}
  applyI18n();
  try { window.dispatchEvent(new CustomEvent("mf:langchange", { detail: { lang: mfLang } })); } catch (e) {}
  return mfLang;
}

/* Обратный словарь «известная строка на любом языке -> ключ» для безопасного
   перевода существующих кнопок по точному тексту. Неоднозначные строки
   (один текст = разные переводы) и шаблоны с {n} пропускаются. */
let mfReverseCache = null;
function mfReverse() {
  if (mfReverseCache) return mfReverseCache;
  const mfMap = {}, mfBad = {};
  for (const mfKey in I18N.ru) {
    for (const mfL of MF_LANGS) {
      const mfV = I18N[mfL][mfKey];
      if (!mfV || mfV.includes("{") || mfV.includes("<br>")) continue;
      if (mfMap[mfV] && mfMap[mfV] !== mfKey &&
          I18N[mfLang][mfMap[mfV]] !== I18N[mfLang][mfKey]) mfBad[mfV] = 1;
      else if (!mfMap[mfV]) mfMap[mfV] = mfKey;
    }
  }
  for (const mfV in mfBad) delete mfMap[mfV];
  mfReverseCache = mfMap;
  return mfMap;
}
function mfKnownVariant(mfKey, mfText) {
  return MF_LANGS.some(mfL => I18N[mfL][mfKey] === mfText);
}
function mfSetText(mfEl, mfText) {
  if (mfEl && mfEl.textContent !== mfText) { mfEl.textContent = mfText; return 1; }
  return 0;
}

/* Известные ID из template.html -> ключи. Текст меняем, только если текущий
   текст — известный вариант этого ключа на каком-то языке: динамические
   подписи (состояние музыки, «выбери цель» и т.п.) не затираются. */
const MF_ID_KEYS = {
  btnMenu: "menu_btn", btnEnd: "end_turn_btn", btnDiplo: "countries_btn",
  btnMarket: "trade_btn", btnFleet: "fleet_btn", btnGenerals: "generals_btn",
  btnSpy: "spies_btn", btnMissions: "missions_btn", btnStrategy: "strategy_btn",
  btnStart: "start_game", btnContinue: "continue_game",
  btnCreateRoom: "create_room", btnJoinRoom: "join_room", btnStartNet: "start_online",
  btnAutoBattle: "auto_battle", btnAutoNaval: "auto_battle",
  btnRetreat: "retreat_btn", btnEndBattleTurn: "end_turn_btn",
  btnEndNavalTurn: "end_turn_btn", panelClose: "close_btn",
  battleTitle: "battle", navalTitle: "naval_battle", tbCountry: "game_title_short"
};
const MF_SKIP_SEL = "#logBox,#battleLog,#countryGrid,#netCountryGrid,#mapG,#labelG,#settleG,#stackG";

function applyI18n(mfRoot) {
  if (typeof document === "undefined") return 0;
  const mfDoc = mfRoot || document;
  let mfN = 0;
  try {
    mfReverseCache = null; /* неоднозначность зависит от текущего языка */
    const mfRev = mfReverse();
    const mfQ = mfSel => { try { return mfDoc.querySelectorAll(mfSel); } catch (e) { return []; } };

    /* 1) явная разметка для нового кода */
    mfQ("[data-i18n]").forEach(mfEl => {
      const mfK = mfEl.getAttribute("data-i18n");
      if (I18N.ru[mfK]) mfN += mfSetText(mfEl, t(mfK));
    });
    mfQ("[data-i18n-html]").forEach(mfEl => {
      const mfK = mfEl.getAttribute("data-i18n-html");
      if (I18N.ru[mfK] && mfEl.innerHTML !== t(mfK)) { mfEl.innerHTML = t(mfK); mfN++; }
    });
    mfQ("[data-i18n-title]").forEach(mfEl => {
      const mfK = mfEl.getAttribute("data-i18n-title");
      if (I18N.ru[mfK] && mfEl.title !== t(mfK)) { mfEl.title = t(mfK); mfN++; }
    });
    mfQ("[data-i18n-placeholder]").forEach(mfEl => {
      const mfK = mfEl.getAttribute("data-i18n-placeholder");
      if (I18N.ru[mfK] && mfEl.placeholder !== t(mfK)) { mfEl.placeholder = t(mfK); mfN++; }
    });

    /* 2) известные ID и вкладки режимов */
    if (mfDoc === document) {
      for (const mfId in MF_ID_KEYS) {
        const mfEl = document.getElementById(mfId);
        if (mfEl && mfKnownVariant(MF_ID_KEYS[mfId], (mfEl.textContent || "").trim()))
          mfN += mfSetText(mfEl, t(MF_ID_KEYS[mfId]));
      }
      mfQ("#modeTabs button[data-mode]").forEach(mfEl => {
        const mfK = mfEl.getAttribute("data-mode"); /* solo|hotseat|online = ключи */
        if (I18N.ru[mfK] && mfKnownVariant(mfK, (mfEl.textContent || "").trim()))
          mfN += mfSetText(mfEl, t(mfK));
      });
      const mfOpt = (mfId, mfByVal) => {
        const mfSel = document.getElementById(mfId);
        if (!mfSel) return;
        mfSel.querySelectorAll("option").forEach(mfO => {
          const mfK = mfByVal[mfO.value];
          if (mfK && mfKnownVariant(mfK, (mfO.textContent || "").trim()))
            mfN += mfSetText(mfO, t(mfK));
        });
      };
      mfOpt("scenarioSel", { "2026": "scenario_2026", "1939": "scenario_1939", "1914": "scenario_1914" });
      mfOpt("diffSel", { "0": "diff_easy", "1": "diff_normal", "2": "diff_hard" });
      const mfRoom = document.getElementById("roomCodeIn");
      if (mfRoom && mfKnownVariant("room_code_placeholder", mfRoom.placeholder || "")) {
        mfRoom.placeholder = t("room_code_placeholder"); mfN++;
      }
      /* подзаголовок с <br> и подпись чекбокса ядерного оружия — особые случаи */
      const mfSub = document.querySelector("#startOverlay .sub");
      if (mfSub && (mfSub.dataset.mfKey === "game_subtitle" ||
          MF_LANGS.some(mfL => mfSub.innerHTML === I18N[mfL].game_subtitle))) {
        mfSub.dataset.mfKey = "game_subtitle";
        if (mfSub.innerHTML !== t("game_subtitle")) { mfSub.innerHTML = t("game_subtitle"); mfN++; }
      }
      const mfNukes = document.getElementById("nukesChk");
      if (mfNukes && mfNukes.parentNode) {
        mfNukes.parentNode.childNodes.forEach(mfNode => {
          if (mfNode.nodeType === 3 && mfKnownVariant("nukes_label", mfNode.textContent.trim())) {
            mfNode.textContent = " " + t("nukes_label"); mfN++;
          }
        });
      }
      if (document.title !== t("doc_title") && mfKnownVariant("doc_title", document.title)) {
        document.title = t("doc_title"); mfN++;
      }
      try { document.documentElement.lang = mfLang; } catch (e) {}
    }

    /* 3) точный текст листовых элементов + title-атрибуты (без журнала/карты) */
    mfQ("button,span,label,h1,h2,h3,b,option,div.small,p.small").forEach(mfEl => {
      if (mfEl.children && mfEl.children.length) return;
      try { if (mfEl.closest && mfEl.closest(MF_SKIP_SEL)) return; } catch (e) {}
      const mfText = (mfEl.textContent || "").trim();
      const mfK = mfRev[mfText];
      if (mfK) mfN += mfSetText(mfEl, t(mfK));
    });
    mfQ("[title]").forEach(mfEl => {
      const mfK = mfRev[(mfEl.title || "").trim()];
      if (mfK && mfEl.title !== t(mfK)) { mfEl.title = t(mfK); mfN++; }
    });
  } catch (e) { /* перевод никогда не должен ломать игру */ }
  return mfN;
}

