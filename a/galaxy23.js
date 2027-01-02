/* Eklektik World — Deep Space & Galaxies Multi-Scale Renderer (a/galaxy23.js)
 * Extends Space Mode zoom-out beyond the Solar System:
 *   1. Interstellar neighborhood (nearby stars, 4–65 ly)
 *   2. Milky Way galaxy (3D barred spiral + volumetric bulge + "You are here" Orion Arm marker)
 *   3. Local Group (LMC, SMC, Andromeda M31, Triangulum M33)
 *   4. Distant galaxies & Virgo Cluster (Centaurus A, M51, M104, M87 + 3D cosmic deep field)
 */
(() => {
window.__ewGalaxyData={"mw":{"name":["Млечный Путь","Чумацький Шлях","Milky Way"],"type":["Спиральная галактика с перемычкой","Спіральна галактика з перемичкою","Barred spiral galaxy"],"dist":["26 000 св. лет до центра","26 000 св. років до центру","26,000 ly to the centre"],"diam":["≈ 105 700 св. лет","≈ 105 700 св. років","≈ 105,700 ly"],"stars":["100–400 млрд","100–400 млрд","100–400 billion"],"mass":["≈ 1–1,5 трлн масс Солнца","≈ 1–1,5 трлн мас Сонця","≈ 1–1.5 trillion solar masses"],"facts":[["Галилео Галилей в 1610 году впервые разглядел в телескоп, что светлая полоса Млечного Пути состоит из множества отдельных звёзд.","Галілео Галілей у 1610 році вперше побачив у телескоп, що світла смуга Чумацького Шляху складається з безлічі окремих зір.","In 1610, Galileo Galilei first used a telescope to show that the Milky Way's band of light consists of countless individual stars."],["В центре находится сверхмассивная чёрная дыра Стрелец A* массой около 4 миллионов Солнц.","У центрі розташована надмасивна чорна діра Стрілець A* масою близько 4 мільйонів Сонць.","At its centre lies Sagittarius A*, a supermassive black hole with about 4 million times the Sun's mass."],["Солнце находится в рукаве Ориона и совершает один оборот вокруг центра примерно за 230 миллионов лет.","Сонце розташоване в рукаві Оріона й робить один оберт навколо центру приблизно за 230 мільйонів років.","The Sun lies in the Orion Arm and takes roughly 230 million years to orbit the centre."]],"vis":["Да, на тёмном небе, вдали от городской засветки.","Так, на темному небі, далеко від міського освітлення.","Yes, under dark skies away from city lights."]},"m31":{"name":["Галактика Андромеды (M31)","Галактика Андромеди (M31)","Andromeda Galaxy (M31)"],"type":["Спиральная галактика с перемычкой","Спіральна галактика з перемичкою","Barred spiral galaxy"],"dist":["2,54 млн св. лет","2,54 млн св. років","2.54 million ly"],"diam":["≈ 152 000 св. лет","≈ 152 000 св. років","≈ 152,000 ly"],"stars":["≈ 1 трлн","≈ 1 трлн","≈ 1 trillion"],"mass":["≈ 1 трлн масс Солнца","≈ 1 трлн мас Сонця","≈ 1 trillion solar masses"],"facts":[["Персидский астроном ас-Суфи описал её ещё в 964 году как небольшое облако.","Перський астроном ас-Суфі описав її ще у 964 році як невелику хмару.","The Persian astronomer al-Sufi described it in 964 as a small cloud."],["В 1920-х годах Эдвин Хаббл доказал, что Андромеда находится далеко за пределами Млечного Пути.","У 1920-х роках Едвін Габбл довів, що Андромеда розташована далеко за межами Чумацького Шляху.","In the 1920s, Edwin Hubble showed that Andromeda lies far beyond the Milky Way."],["Андромеда приближается к Млечному Пути со скоростью около 110 км/с.","Андромеда наближається до Чумацького Шляху зі швидкістю близько 110 км/с.","Andromeda is approaching the Milky Way at about 110 km/s."]],"vis":["Да, на тёмном небе в созвездии Андромеды.","Так, на темному небі в сузір'ї Андромеди.","Yes, under dark skies in the constellation Andromeda."]},"m33":{"name":["Галактика Треугольника (M33)","Галактика Трикутника (M33)","Triangulum Galaxy (M33)"],"type":["Спиральная галактика","Спіральна галактика","Spiral galaxy"],"dist":["2,73 млн св. лет","2,73 млн св. років","2.73 million ly"],"diam":["≈ 61 000 св. лет","≈ 61 000 св. років","≈ 61,000 ly"],"stars":["≈ 40 млрд","≈ 40 млрд","≈ 40 billion"],"mass":["≈ 50 млрд масс Солнца","≈ 50 млрд мас Сонця","≈ 50 billion solar masses"],"facts":[["Вероятно, её наблюдал Джованни Баттиста Годиерна до 1654 года; Шарль Мессье внёс её в каталог в 1764 году.","Ймовірно, її спостерігав Джованні Баттіста Годієрна до 1654 року; Шарль Мессьє заніс її до каталогу в 1764 році.","Giovanni Battista Hodierna probably observed it before 1654; Charles Messier catalogued it in 1764."],["Это третья по величине галактика Местной группы после Андромеды и Млечного Пути.","Це третя за розміром галактика Місцевої групи після Андромеди та Чумацького Шляху.","It is the third-largest galaxy in the Local Group, after Andromeda and the Milky Way."],["В одном из её рукавов находится NGC 604 — огромная область рождения молодых звёзд.","В одному з її рукавів розташована NGC 604 — величезна область народження молодих зір.","One of its arms contains NGC 604, a huge region where young stars are born."]],"vis":["Только на очень тёмном небе; лучше наблюдать в бинокль.","Лише на дуже темному небі; краще спостерігати в бінокль.","Only under very dark skies; binoculars make it easier to see."]},"lmc":{"name":["Большое Магелланово Облако","Велика Магелланова Хмара","Large Magellanic Cloud"],"type":["Карликовая спиральная галактика с перемычкой","Карликова спіральна галактика з перемичкою","Dwarf barred spiral galaxy"],"dist":["163 000 св. лет","163 000 св. років","163,000 ly"],"diam":["≈ 32 200 св. лет","≈ 32 200 св. років","≈ 32,200 ly"],"stars":["≈ 20–30 млрд","≈ 20–30 млрд","≈ 20–30 billion"],"mass":["≈ 100 млрд масс Солнца","≈ 100 млрд мас Сонця","≈ 100 billion solar masses"],"facts":[["Европейское название связано с кругосветной экспедицией Фернана Магеллана в начале XVI века.","Європейська назва пов'язана з навколосвітньою експедицією Фернана Магеллана на початку XVI століття.","Its European name comes from Ferdinand Magellan's expedition around the world in the early 16th century."],["Здесь находится туманность Тарантул — одна из самых активных областей звездообразования в Местной группе.","Тут розташована туманність Тарантул — одна з найактивніших областей зореутворення в Місцевій групі.","It contains the Tarantula Nebula, one of the most active star-forming regions in the Local Group."],["В 1987 году в этой галактике вспыхнула сверхновая SN 1987A, видимая невооружённым глазом.","У 1987 році в цій галактиці спалахнула наднова SN 1987A, видима неозброєним оком.","Supernova SN 1987A exploded here in 1987 and was visible to the naked eye."]],"vis":["Да, в Южном полушарии и низких северных широтах.","Так, у Південній півкулі та низьких північних широтах.","Yes, from the Southern Hemisphere and low northern latitudes."]},"smc":{"name":["Малое Магелланово Облако","Мала Магелланова Хмара","Small Magellanic Cloud"],"type":["Карликовая неправильная галактика","Карликова неправильна галактика","Dwarf irregular galaxy"],"dist":["200 000 св. лет","200 000 св. років","200,000 ly"],"diam":["≈ 18 900 св. лет","≈ 18 900 св. років","≈ 18,900 ly"],"stars":["Несколько сотен миллионов","Кілька сотень мільйонів","Several hundred million"],"mass":["≈ 7 млрд масс Солнца","≈ 7 млрд мас Сонця","≈ 7 billion solar masses"],"facts":[["Народы Южного полушария знали эту галактику задолго до экспедиции Магеллана.","Народи Південної півкулі знали цю галактику задовго до експедиції Магеллана.","Peoples of the Southern Hemisphere knew this galaxy long before Magellan's expedition."],["Тяготение Млечного Пути и Большого Магелланова Облака исказило её форму.","Гравітація Чумацького Шляху та Великої Магелланової Хмари спотворила її форму.","Gravity from the Milky Way and the Large Magellanic Cloud has distorted its shape."],["В её звёздах и газе меньше элементов тяжелее водорода и гелия, чем в Млечном Пути.","У її зорях і газі менше елементів, важчих за водень і гелій, ніж у Чумацькому Шляху.","Its stars and gas contain fewer elements heavier than hydrogen and helium than the Milky Way does."]],"vis":["Да, преимущественно из Южного полушария, в тёмные ночи.","Так, переважно з Південної півкулі, у темні ночі.","Yes, mainly from the Southern Hemisphere on dark nights."]},"m87":{"name":["M87 (Скопление Девы)","M87 (Скупчення Діви)","M87 (Virgo Cluster)"],"type":["Гигантская эллиптическая галактика","Гігантська еліптична галактика","Giant elliptical galaxy"],"dist":["54 млн св. лет","54 млн св. років","54 million ly"],"diam":["≈ 120 000 св. лет","≈ 120 000 св. років","≈ 120,000 ly"],"stars":["Несколько триллионов","Кілька трильйонів","Several trillion"],"mass":["≈ 2,4 трлн масс Солнца","≈ 2,4 трлн мас Сонця","≈ 2.4 trillion solar masses"],"facts":[["Шарль Мессье открыл её 18 марта 1781 года и записал в свой каталог как туманность.","Шарль Мессьє відкрив її 18 березня 1781 року й записав до свого каталогу як туманність.","Charles Messier discovered it on 18 March 1781 and recorded it in his catalogue as a nebula."],["В 2019 году учёные показали первое изображение тени чёрной дыры — именно той, что находится в центре M87.","У 2019 році вчені показали перше зображення тіні чорної діри — саме тієї, що розташована в центрі M87.","In 2019, scientists released the first image of a black hole's shadow, showing the one at the centre of M87."],["Из её ядра выходит струя плазмы длиной не менее 4 900 световых лет.","З її ядра виходить струмінь плазми завдовжки щонайменше 4 900 світлових років.","A plasma jet at least 4,900 light-years long extends from its core."]],"vis":["Нет; видна в бинокль или небольшой телескоп.","Ні; видно в бінокль або невеликий телескоп.","No; visible with binoculars or a small telescope."]},"m104":{"name":["Галактика Сомбреро (M104)","Галактика Сомбреро (M104)","Sombrero Galaxy (M104)"],"type":["Пекулярная спиральная галактика","Пекулярна спіральна галактика","Peculiar spiral galaxy"],"dist":["31 млн св. лет","31 млн св. років","31 million ly"],"diam":["≈ 100 000 св. лет","≈ 100 000 св. років","≈ 100,000 ly"],"stars":["Сотни миллиардов","Сотні мільярдів","Hundreds of billions"],"mass":["≈ 800 млрд масс Солнца","≈ 800 млрд мас Сонця","≈ 800 billion solar masses"],"facts":[["Пьер Мешен открыл её в 1781 году.","П'єр Мешен відкрив її у 1781 році.","Pierre Méchain discovered it in 1781."],["Выпуклый центр и тёмная полоса пыли делают её похожей на широкополюю шляпу.","Опуклий центр і темна смуга пилу роблять її схожою на широкополий капелюх.","Its bulging centre and dark dust lane give it the appearance of a wide-brimmed hat."],["Вокруг неё обращается около 2 000 шаровых звёздных скоплений.","Навколо неї обертається близько 2 000 кулястих скупчень.","About 2,000 globular clusters orbit around it."]],"vis":["Нет; видна в небольшой любительский телескоп.","Ні; видно в невеликий аматорський телескоп.","No; visible with a small amateur telescope."]},"m51":{"name":["Галактика Водоворот (M51)","Галактика Вир (M51)","Whirlpool Galaxy (M51)"],"type":["Спиральная галактика","Спіральна галактика","Spiral galaxy"],"dist":["31 млн св. лет","31 млн св. років","31 million ly"],"diam":["≈ 76 900 св. лет","≈ 76 900 св. років","≈ 76,900 ly"],"stars":["≈ 100 млрд","≈ 100 млрд","≈ 100 billion"],"mass":["≈ 160 млрд масс Солнца","≈ 160 млрд мас Сонця","≈ 160 billion solar masses"],"facts":[["Шарль Мессье открыл её в 1773 году.","Шарль Мессьє відкрив її у 1773 році.","Charles Messier discovered it in 1773."],["В 1845 году лорд Росс впервые различил её спиральную структуру — первый такой случай среди галактик.","У 1845 році лорд Росс уперше розгледів її спіральну структуру — перший такий випадок серед галактик.","In 1845, Lord Rosse first distinguished its spiral structure, the first time this structure was seen in a galaxy."],["Её чёткие спиральные рукава усиливаются гравитационным взаимодействием с соседней галактикой NGC 5195.","Її чіткі спіральні рукави посилюються гравітаційною взаємодією із сусідньою галактикою NGC 5195.","Its prominent spiral arms are enhanced by gravitational interaction with the neighbouring galaxy NGC 5195."]],"vis":["Нет; видна в бинокль на тёмном небе.","Ні; видно в бінокль на темному небі.","No; visible with binoculars under dark skies."]},"cena":{"name":["Центавр A","Центавр A","Centaurus A"],"type":["Пекулярная эллиптическая или линзовидная галактика","Пекулярна еліптична або лінзоподібна галактика","Peculiar elliptical or lenticular galaxy"],"dist":["12 млн св. лет","12 млн св. років","12 million ly"],"diam":["≈ 60 000 св. лет","≈ 60 000 св. років","≈ 60,000 ly"],"stars":["Сотни миллиардов","Сотні мільярдів","Hundreds of billions"],"mass":["≈ 1 трлн масс Солнца","≈ 1 трлн мас Сонця","≈ 1 trillion solar masses"],"facts":[["Шотландский астроном Джеймс Данлоп открыл её в 1826 году, наблюдая небо из Австралии.","Шотландський астроном Джеймс Данлоп відкрив її у 1826 році, спостерігаючи небо з Австралії.","Scottish astronomer James Dunlop discovered it in 1826 while observing from Australia."],["Это ближайшая к Земле радиогалактика; её центр пересекает широкая тёмная полоса пыли.","Це найближча до Землі радіогалактика; її центр перетинає широка темна смуга пилу.","It is the closest radio galaxy to Earth, and a broad dark dust band crosses its centre."],["Необычный облик, вероятно, возник после столкновения с меньшей галактикой.","Незвичайний вигляд, імовірно, виник після зіткнення з меншою галактикою.","Its unusual appearance probably resulted from a collision with a smaller galaxy."]],"vis":["Почти нет; в очень тёмную ночь на юге едва заметна, хорошо видна в бинокль.","Майже ні; дуже темної ночі на півдні ледь помітна, добре видно в бінокль.","Barely; only glimpsed under very dark southern skies, but easily seen with binoculars."]}};
Object.assign(window.__ewGalaxyData,{"star_acen":{"star":true,"name":["Альфа Центавра","Альфа Центавра","Alpha Centauri"],"type":["Жёлтая G2V + оранжевая K1V","Жовта G2V + помаранчева K1V","Yellow G2V + orange K1V"],"con":["Центавр","Центавр","Centaurus"],"dist":["4,37 св. года","4,37 св. року","4.37 ly"],"radius":["A 1,22 / B 0,864","A 1,22 / B 0,864","A 1.22 / B 0.864"],"mass":["A 1,08 / B 0,909","A 1,08 / B 0,909","A 1.08 / B 0.909"],"lum":["A 1,51 / B 0,498","A 1,51 / B 0,498","A 1.51 / B 0.498"],"temp":["A 5 748 · B 5 154 K","A 5 748 · B 5 154 K","A 5,748 · B 5,154 K"],"mag":["−0,27","−0,27","−0.27"],"planets":["Проксима Центавра b и d — у третьей звезды системы","Проксима Центавра b і d — біля третьої зорі системи","Proxima Centauri b and d, around the system’s third star"],"facts":[["Альфа Центавра A и B обращаются вокруг общего центра масс примерно за 80 лет.","Альфа Центавра A і B обертаються навколо спільного центру мас приблизно за 80 років.","Alpha Centauri A and B orbit their common centre of mass about every 80 years."],["Невооружённым глазом две главные звезды сливаются в одну. Вместе с Проксимой Центавра они образуют ближайшую к Солнцу звёздную систему.","Неозброєним оком дві головні зорі зливаються в одну. Разом із Проксимою Центавра вони утворюють найближчу до Сонця зоряну систему.","To the naked eye, the two main stars merge into one. Together with Proxima Centauri, they form the closest star system to the Sun."],["Звезду хорошо видно в Южном полушарии; из Украины она скрыта за горизонтом.","Зорю добре видно в Південній півкулі; з України вона схована за горизонтом.","The star is prominent in the Southern Hemisphere and remains below the horizon when viewed from Ukraine."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_prox":{"star":true,"name":["Проксима Центавра","Проксима Центавра","Proxima Centauri"],"type":["Красный карлик M5.5Ve","Червоний карлик M5.5Ve","Red dwarf M5.5Ve"],"con":["Центавр","Центавр","Centaurus"],"dist":["4,24 св. года","4,24 св. року","4.24 ly"],"radius":["0,162","0,162","0.162"],"mass":["0,122","0,122","0.122"],"lum":["0,00157","0,00157","0.00157"],"temp":["2 833 K","2 833 K","2,833 K"],"mag":["10,4–11,1","10,4–11,1","10.4–11.1"],"planets":["Проксима Центавра b и d","Проксима Центавра b і d","Proxima Centauri b and d"],"facts":[["Это ближайшая к Солнцу отдельная звезда. Она связана гравитацией с парой Альфа Центавра A и B.","Це найближча до Сонця окрема зоря. Вона гравітаційно пов’язана з парою Альфа Центавра A і B.","This is the closest individual star to the Sun. It is gravitationally bound to Alpha Centauri A and B."],["Проксима Центавра b находится в зоне обитаемости своей звезды и делает один оборот примерно за 11 земных суток.","Проксима Центавра b перебуває в зоні населеності своєї зорі й робить один оберт приблизно за 11 земних діб.","Proxima Centauri b lies in its star’s habitable zone and completes an orbit in about 11 Earth days."],["Красный карлик вспыхивает: во время вспышек он испускает мощное ультрафиолетовое и рентгеновское излучение.","Червоний карлик спалахує: під час спалахів він випромінює потужне ультрафіолетове й рентгенівське випромінювання.","This red dwarf produces flares that release intense ultraviolet and X-ray radiation."]],"vis":["Не видна невооружённым глазом.","Не видно неозброєним оком.","Not visible to the naked eye."]},"star_barn":{"star":true,"name":["Звезда Барнарда","Зоря Барнарда","Barnard’s Star"],"type":["Красный карлик M4V","Червоний карлик M4V","Red dwarf M4V"],"con":["Змееносец","Змієносець","Ophiuchus"],"dist":["5,96 св. года","5,96 св. року","5.96 ly"],"radius":["0,194","0,194","0.194"],"mass":["0,16","0,16","0.16"],"lum":["0,0034","0,0034","0.0034"],"temp":["3 339 K","3 339 K","3,339 K"],"mag":["9,51","9,51","9.51"],"planets":["4 небольшие планеты: b, c, d и e","4 невеликі планети: b, c, d та e","4 small planets: b, c, d and e"],"facts":[["У этой звезды самое быстрое собственное движение на небе: она смещается более чем на 10 угловых секунд за год.","Ця зоря має найшвидший власний рух на небі: вона зміщується більш ніж на 10 кутових секунд за рік.","This star has the fastest proper motion in the sky, shifting by more than 10 arcseconds per year."],["Её быстрое движение обнаружил американский астроном Эдвард Барнард в 1916 году, сравнивая фотографии неба.","Її швидкий рух виявив американський астроном Едвард Барнард у 1916 році, порівнюючи фотографії неба.","American astronomer Edward Barnard discovered its rapid motion in 1916 by comparing photographs of the sky."],["Четыре известные планеты очень близки к звезде, а их годы длятся всего от нескольких дней до недели.","Чотири відомі планети розташовані дуже близько до зорі, а їхні роки тривають лише від кількох днів до тижня.","Its four known planets orbit very close to the star, with years lasting only a few days to about a week."]],"vis":["Не видна невооружённым глазом.","Не видно неозброєним оком.","Not visible to the naked eye."]},"star_sirius":{"star":true,"name":["Сириус","Сіріус","Sirius"],"type":["Белая A1V + белый карлик DA2","Біла A1V + білий карлик DA2","White A1V + white dwarf DA2"],"con":["Большой Пёс","Великий Пес","Canis Major"],"dist":["8,6 св. года","8,6 св. року","8.6 ly"],"radius":["A 1,71 / B 0,0081","A 1,71 / B 0,0081","A 1.71 / B 0.0081"],"mass":["A 2,06 / B 1,02","A 2,06 / B 1,02","A 2.06 / B 1.02"],"lum":["A 24,7 / B 0,0245","A 24,7 / B 0,0245","A 24.7 / B 0.0245"],"temp":["A 9 845 · B 25 369 K","A 9 845 · B 25 369 K","A 9,845 · B 25,369 K"],"mag":["−1,46","−1,46","−1.46"],"planets":["Подтверждённых планет нет","Підтверджених планет немає","No confirmed planets"],"facts":[["Сириус — самая яркая звезда ночного неба. Её особенно хорошо видно зимними вечерами в Северном полушарии.","Сіріус — найяскравіша зоря нічного неба. Її особливо добре видно зимовими вечорами в Північній півкулі.","Sirius is the brightest star in the night sky. It is especially easy to see on winter evenings in the Northern Hemisphere."],["Сириус B — белый карлик размером примерно с Землю, хотя его масса немного больше массы Солнца.","Сіріус B — білий карлик розміром приблизно із Землю, хоча його маса трохи більша за масу Сонця.","Sirius B is a white dwarf about the size of Earth, although its mass is slightly greater than that of the Sun."],["В Древнем Египте первое появление Сириуса перед восходом Солнца связывали с приближением ежегодного разлива Нила.","У Стародавньому Єгипті першу появу Сіріуса перед сходом Сонця пов’язували з наближенням щорічного розливу Нілу.","In ancient Egypt, the first appearance of Sirius before sunrise was associated with the coming annual flooding of the Nile."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_epseri":{"star":true,"name":["Эпсилон Эридана","Епсилон Ерідана","Epsilon Eridani"],"type":["Оранжевый карлик K2V","Помаранчевий карлик K2V","Orange dwarf K2V"],"con":["Эридан","Ерідан","Eridanus"],"dist":["10,5 св. года","10,5 св. року","10.5 ly"],"radius":["0,742","0,742","0.742"],"mass":["0,82","0,82","0.82"],"lum":["0,326","0,326","0.326"],"temp":["5 085 K","5 085 K","5,085 K"],"mag":["3,74","3,74","3.74"],"planets":["Эпсилон Эридана b — газовая планета","Епсилон Ерідана b — газова планета","Epsilon Eridani b, a gas giant"],"facts":[["Это одна из ближайших одиночных звёзд, похожих на Солнце и видимых невооружённым глазом.","Це одна з найближчих одиночних зір, схожих на Сонце й видимих неозброєним оком.","It is one of the nearest single Sun-like stars visible to the naked eye."],["Звезда моложе Солнца и более активна: она быстрее вращается и обладает сильным магнитным полем.","Зоря молодша за Сонце й активніша: вона швидше обертається та має сильне магнітне поле.","The star is younger and more active than the Sun: it rotates faster and has a strong magnetic field."],["Эпсилон Эридана окружают пояса пыли и обломков, оставшиеся после формирования планетной системы.","Епсилон Ерідана оточують пояси пилу й уламків, що залишилися після формування планетної системи.","Epsilon Eridani is surrounded by belts of dust and debris left over from the formation of its planetary system."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_procyon":{"star":true,"name":["Процион","Проціон","Procyon"],"type":["Желтовато-белая F5 IV–V + белый карлик","Жовтувато-біла F5 IV–V + білий карлик","Yellow-white F5 IV–V + white dwarf"],"con":["Малый Пёс","Малий Пес","Canis Minor"],"dist":["11,5 св. года","11,5 св. року","11.5 ly"],"radius":["A 2,04 / B 0,0123","A 2,04 / B 0,0123","A 2.04 / B 0.0123"],"mass":["A 1,48 / B 0,592","A 1,48 / B 0,592","A 1.48 / B 0.592"],"lum":["A 7,05 / B 0,00049","A 7,05 / B 0,00049","A 7.05 / B 0.00049"],"temp":["A 6 582 · B 7 740 K","A 6 582 · B 7 740 K","A 6,582 · B 7,740 K"],"mag":["0,34","0,34","0.34"],"planets":["Подтверждённых планет нет","Підтверджених планет немає","No confirmed planets"],"facts":[["Название «Процион» происходит от греческого выражения «перед псом»: во многих местах эта звезда восходит раньше Сириуса.","Назва «Проціон» походить від грецького вислову «перед псом»: у багатьох місцях ця зоря сходить раніше за Сіріус.","The name Procyon comes from Greek for “before the dog”: in many places, this star rises before Sirius."],["Процион A и белый карлик Процион B обращаются друг вокруг друга примерно за 41 год.","Проціон A і білий карлик Проціон B обертаються один навколо одного приблизно за 41 рік.","Procyon A and the white dwarf Procyon B orbit each other about every 41 years."],["Вместе с Сириусом и Бетельгейзе Процион образует Зимний треугольник.","Разом із Сіріусом і Бетельгейзе Проціон утворює Зимовий трикутник.","Together with Sirius and Betelgeuse, Procyon forms the Winter Triangle."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_tauceti":{"star":true,"name":["Тау Кита","Тау Кита","Tau Ceti"],"type":["Жёлтый карлик G8V","Жовтий карлик G8V","Yellow dwarf G8V"],"con":["Кит","Кит","Cetus"],"dist":["11,9 св. года","11,9 св. року","11.9 ly"],"radius":["0,801","0,801","0.801"],"mass":["0,8","0,8","0.8"],"lum":["0,48","0,48","0.48"],"temp":["5 382 K","5 382 K","5,382 K"],"mag":["3,5","3,5","3.5"],"planets":["3 планеты: Тау Кита g, h и f","3 планети: Тау Кита g, h і f","3 planets: Tau Ceti g, h and f"],"facts":[["Тау Кита очень похожа на Солнце, но немного меньше, холоднее и спокойнее.","Тау Кита дуже схожа на Сонце, але трохи менша, холодніша й спокійніша.","Tau Ceti is very similar to the Sun, but slightly smaller, cooler and quieter."],["В 1960 году вокруг неё и Эпсилона Эридана искали радиосигналы в рамках проекта «Озма» — одного из первых экспериментов по поиску внеземных цивилизаций.","У 1960 році її та Епсилон Ерідана прослуховували в межах проєкту «Озма» — одного з перших експериментів із пошуку позаземних цивілізацій.","In 1960, Project Ozma listened to Tau Ceti and Epsilon Eridani in one of the first radio experiments searching for extraterrestrial civilizations."],["Вокруг звезды обнаружен обширный диск пыли, содержащий гораздо больше вещества, чем пояс Койпера Солнечной системы.","Навколо зорі виявлено великий диск пилу, що містить набагато більше речовини, ніж пояс Койпера Сонячної системи.","The star is surrounded by an extensive dust disc containing far more material than the Solar System’s Kuiper Belt."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_altair":{"star":true,"name":["Альтаир","Альтаїр","Altair"],"type":["Белая звезда A7V","Біла зоря A7V","White star A7V"],"con":["Орёл","Орел","Aquila"],"dist":["16,7 св. года","16,7 св. року","16.7 ly"],"radius":["1,57–2,01","1,57–2,01","1.57–2.01"],"mass":["1,86","1,86","1.86"],"lum":["10,6","10,6","10.6"],"temp":["6780–8621 K","6780–8621 K","6,780–8,621 K"],"mag":["0,76","0,76","0.76"],"planets":["Подтверждённых планет нет","Підтверджених планет немає","No confirmed planets"],"facts":[["Альтаир совершает оборот вокруг своей оси менее чем за 9 часов, поэтому заметно сплюснут у полюсов.","Альтаїр робить оберт навколо своєї осі менш ніж за 9 годин, тому помітно сплюснутий біля полюсів.","Altair rotates on its axis in less than 9 hours, which noticeably flattens it at the poles."],["Вместе с Вегой и Денебом Альтаир образует Летний треугольник.","Разом із Вегою та Денебом Альтаїр утворює Літній трикутник.","Together with Vega and Deneb, Altair forms the Summer Triangle."],["В 2007 году астрономы получили подробное изображение поверхности Альтаира с помощью интерферометра CHARA.","У 2007 році астрономи отримали детальне зображення поверхні Альтаїра за допомогою інтерферометра CHARA.","In 2007, astronomers obtained a detailed image of Altair’s surface using the CHARA interferometer."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_vega":{"star":true,"name":["Вега","Вега","Vega"],"type":["Бело-голубая звезда A0V","Біло-блакитна зоря A0V","Blue-white star A0V"],"con":["Лира","Ліра","Lyra"],"dist":["25,0 св. лет","25,0 св. років","25.0 ly"],"radius":["2,42–2,73","2,42–2,73","2.42–2.73"],"mass":["2,15","2,15","2.15"],"lum":["47,2","47,2","47.2"],"temp":["8910–10 070 K","8910–10 070 K","8,910–10,070 K"],"mag":["0,03","0,03","0.03"],"planets":["Подтверждённых планет нет","Підтверджених планет немає","No confirmed planets"],"facts":[["Вега была первой звездой после Солнца, которую сфотографировали: это произошло в 1850 году.","Вега стала першою зорею після Сонця, яку сфотографували: це сталося у 1850 році.","Vega was the first star other than the Sun to be photographed, in 1850."],["Из-за прецессии земной оси примерно через 12 000 лет Вега снова окажется вблизи северного полюса мира.","Через прецесію земної осі приблизно за 12 000 років Вега знову опиниться поблизу північного полюса світу.","Because of the precession of Earth’s axis, Vega will again lie near the north celestial pole in about 12,000 years."],["Вегу окружает пылевой диск. Долгое время она служила основным эталоном для измерения блеска других звёзд.","Вегу оточує пиловий диск. Довгий час вона була основним еталоном для вимірювання блиску інших зір.","Vega is surrounded by a dust disc. For a long time, it served as the main reference for measuring the brightness of other stars."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_fom":{"star":true,"name":["Фомальгаут","Фомальгаут","Fomalhaut"],"type":["Белая звезда A4V","Біла зоря A4V","White star A4V"],"con":["Южная Рыба","Південна Риба","Piscis Austrinus"],"dist":["25,1 св. года","25,1 св. року","25.1 ly"],"radius":["1,84","1,84","1.84"],"mass":["1,92","1,92","1.92"],"lum":["16,6","16,6","16.6"],"temp":["8 590 K","8 590 K","8,590 K"],"mag":["1,16","1,16","1.16"],"planets":["Подтверждённых планет нет","Підтверджених планет немає","No confirmed planets"],"facts":[["Название звезды означает «рот рыбы»: оно происходит из арабского языка.","Назва зорі означає «рот риби»: вона походить з арабської мови.","The star’s name comes from Arabic and means “mouth of the fish”."],["Вокруг Фомальгаута расположены несколько пылевых поясов, которые подробно рассмотрел телескоп «Джеймс Уэбб».","Навколо Фомальгаута розташовані кілька пилових поясів, які детально розглянув телескоп «Джеймс Вебб».","Fomalhaut is surrounded by several dust belts, which the James Webb Space Telescope examined in detail."],["Объект, который раньше считали планетой Фомальгаут b, оказался расширяющимся облаком пыли, вероятно возникшим при столкновении крупных тел.","Об’єкт, який раніше вважали планетою Фомальгаут b, виявився хмарою пилу, що розширюється; імовірно, вона виникла внаслідок зіткнення великих тіл.","The object once thought to be the planet Fomalhaut b turned out to be an expanding dust cloud, probably created by a collision between large bodies."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_arcturus":{"star":true,"name":["Арктур","Арктур","Arcturus"],"type":["Оранжевый гигант K1.5 III","Помаранчевий гігант K1.5 III","Orange giant K1.5 III"],"con":["Волопас","Волопас","Boötes"],"dist":["36,7 св. года","36,7 св. року","36.7 ly"],"radius":["25,4","25,4","25.4"],"mass":["1,08","1,08","1.08"],"lum":["170","170","170"],"temp":["4 286 K","4 286 K","4,286 K"],"mag":["−0,05","−0,05","−0.05"],"planets":["Подтверждённых планет нет","Підтверджених планет немає","No confirmed planets"],"facts":[["Арктур — самая яркая звезда северного небесного полушария.","Арктур — найяскравіша зоря північної небесної півкулі.","Arcturus is the brightest star in the northern celestial hemisphere."],["Название звезды означает «страж медведя». Её легко найти, продолжив дугу ручки ковша Большой Медведицы.","Назва зорі означає «сторож ведмедя». Її легко знайти, продовживши дугу руків’я ковша Великої Ведмедиці.","The star’s name means “guardian of the bear”. Follow the curve of the Big Dipper’s handle to find it."],["В 1933 году свет Арктура, собранный телескопами, использовали для включения освещения Всемирной выставки в Чикаго.","У 1933 році світло Арктура, зібране телескопами, використали для ввімкнення освітлення Всесвітньої виставки в Чикаго.","In 1933, light from Arcturus collected by telescopes was used to switch on the lights of the World’s Fair in Chicago."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_capella":{"star":true,"name":["Капелла","Капелла","Capella"],"type":["Жёлтые гиганты G8III + G0III","Жовті гіганти G8III + G0III","Yellow giants G8III + G0III"],"con":["Возничий","Візничий","Auriga"],"dist":["42,9 св. года","42,9 св. року","42.9 ly"],"radius":["Aa 11,98 / Ab 8,83","Aa 11,98 / Ab 8,83","Aa 11.98 / Ab 8.83"],"mass":["Aa 2,57 / Ab 2,48","Aa 2,57 / Ab 2,48","Aa 2.57 / Ab 2.48"],"lum":["Aa 78,7 / Ab 72,7","Aa 78,7 / Ab 72,7","Aa 78.7 / Ab 72.7"],"temp":["Aa 4 970 · Ab 5 730 K","Aa 4 970 · Ab 5 730 K","Aa 4,970 · Ab 5,730 K"],"mag":["0,08","0,08","0.08"],"planets":["Подтверждённых планет нет","Підтверджених планет немає","No confirmed planets"],"facts":[["Капелла кажется одиночной звездой, но на самом деле состоит из четырёх: двух жёлтых гигантов и двух красных карликов.","Капелла здається одиночною зорею, але насправді складається з чотирьох: двох жовтих гігантів і двох червоних карликів.","Capella looks like a single star, but it consists of four: two yellow giants and two red dwarfs."],["Две главные звезды обращаются вокруг общего центра масс за 104 дня.","Дві головні зорі обертаються навколо спільного центру мас за 104 дні.","The two main stars orbit their common centre of mass every 104 days."],["С латыни «Капелла» переводится как «козочка». В средних северных широтах её можно видеть почти круглый год.","З латинської «Капелла» перекладається як «кізочка». У середніх північних широтах її можна бачити майже цілий рік.","Capella is Latin for “little goat”. At mid-northern latitudes, it can be seen for most of the year."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_aldebaran":{"star":true,"name":["Альдебаран","Альдебаран","Aldebaran"],"type":["Оранжевый гигант K5 III","Помаранчевий гігант K5 III","Orange giant K5 III"],"con":["Телец","Телець","Taurus"],"dist":["65 св. лет","65 св. років","65 ly"],"radius":["45,1","45,1","45.1"],"mass":["1,03","1,03","1.03"],"lum":["439","439","439"],"temp":["3 900 K","3 900 K","3,900 K"],"mag":["0,86","0,86","0.86"],"planets":["Альдебаран b — газовый гигант; существование обсуждается","Альдебаран b — газовий гігант; існування обговорюється","Aldebaran b, a gas giant; its existence is debated"],"facts":[["Альдебаран называют «глазом Тельца». Иногда его закрывает Луна, проходя перед ним по небу.","Альдебаран називають «оком Тельця». Іноді його закриває Місяць, проходячи перед ним небом.","Aldebaran is known as the “eye of the Bull”. The Moon occasionally passes in front of it and hides it from view."],["Звезда видна на фоне скопления Гиады, но находится почти вдвое ближе к нам и не входит в это скопление.","Зорю видно на тлі скупчення Гіади, але вона розташована майже вдвічі ближче до нас і не належить до цього скупчення.","The star appears against the Hyades cluster, but it is roughly half as far from us and does not belong to the cluster."],["Космический аппарат «Пионер-10» движется в общем направлении Альдебарана.","Космічний апарат «Піонер-10» рухається в загальному напрямку Альдебарана.","The Pioneer 10 spacecraft is travelling in the general direction of Aldebaran."]],"vis":["Видна невооружённым глазом.","Видно неозброєним оком.","Visible to the naked eye."]},"star_sun":{"star":true,"name":["Солнечная система","Сонячна система","Solar System"],"type":["Солнце — жёлтый карлик G2V","Сонце — жовтий карлик G2V","Sun — yellow dwarf G2V"],"con":["Рукав Ориона, Млечный Путь","Рукав Оріона, Чумацький Шлях","Orion Arm, Milky Way"],"dist":["0 св. лет — наш дом","0 св. років — наш дім","0 ly — our home"],"radius":["1","1","1"],"mass":["1","1","1"],"lum":["1","1","1"],"temp":["5 772 K","5 772 K","5,772 K"],"mag":["−26,74","−26,74","−26.74"],"planets":["8 планет: от Меркурия до Нептуна","8 планет: від Меркурія до Нептуна","8 planets: Mercury to Neptune"],"facts":[["В Солнце сосредоточено более 99,8% всей массы Солнечной системы.","У Сонці зосереджено понад 99,8% усієї маси Сонячної системи.","The Sun contains more than 99.8% of the entire mass of the Solar System."],["Солнечный свет доходит до Земли примерно за 8 минут 20 секунд. Солнцу около 4,6 миллиарда лет.","Сонячне світло доходить до Землі приблизно за 8 хвилин 20 секунд. Сонцю близько 4,6 мільярда років.","Sunlight takes about 8 minutes and 20 seconds to reach Earth. The Sun is about 4.6 billion years old."],["Смотреть на Солнце без специального защитного фильтра нельзя даже непродолжительное время.","Дивитися на Сонце без спеціального захисного фільтра не можна навіть короткий час.","Never look directly at the Sun without a special protective filter, even briefly."]],"system":true,"vis":["Видна невооружённым глазом; нужен защитный фильтр.","Видно неозброєним оком; потрібен захисний фільтр.","Visible to the naked eye; a protective filter is required."]}});
  "use strict";

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const logSmooth = (x, a, b) => smoothstep(Math.log(a), Math.log(b), Math.log(Math.max(1e-6, x)));

  // Language helper matching app.js & sky23.js
  function getLang() {
    let l = "";
    try { l = window.__ewLang ? window.__ewLang() : (window.__lang || localStorage.getItem("ew_lang") || "ru"); } catch {}
    return l === "uk" || l === "en" ? l : "ru";
  }

  // Deterministic PRNG for reproducible 3D star & galaxy fields
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Convert Right Ascension (hours), Declination (deg), Distance (ly) to 3D Cartesian (ly)
  function radecToXYZ(raH, decDeg, dist) {
    const ra = (raH * 15) * Math.PI / 180;
    const dec = decDeg * Math.PI / 180;
    const cd = Math.cos(dec);
    return [dist * cd * Math.cos(ra), dist * Math.sin(dec), -dist * cd * Math.sin(ra)];
  }

  // Real nearby stars (accurate RA/Dec/ly + realistic spectral RGB colors)
  const NEARBY_STARS = [
    { id: "sun", pos: [0, 0, 0], ly: 0, sz: 18, col: [1.0, 0.90, 0.62], pri: 100,
      n: { ru: "Солнечная система", uk: "Сонячна система", en: "Solar System" },
      d: { ru: "0 св. лет", uk: "0 св. років", en: "0 ly" } },
    { id: "prox", pos: radecToXYZ(14.495, -62.68, 4.24), ly: 4.24, sz: 10, col: [1.0, 0.56, 0.36], pri: 85,
      n: { ru: "Проксима Центавра", uk: "Проксима Центавра", en: "Proxima Centauri" },
      d: { ru: "4,24 св. года", uk: "4,24 св. року", en: "4.24 ly" } },
    { id: "acen", pos: radecToXYZ(14.660, -60.83, 4.37), ly: 4.37, sz: 17, col: [1.0, 0.92, 0.72], pri: 95,
      n: { ru: "Альфа Центавра", uk: "Альфа Центавра", en: "Alpha Centauri" },
      d: { ru: "4,37 св. года", uk: "4,37 св. року", en: "4.37 ly" } },
    { id: "barn", pos: radecToXYZ(17.963, 4.69, 5.96), ly: 5.96, sz: 10, col: [1.0, 0.52, 0.34], pri: 78,
      n: { ru: "Звезда Барнарда", uk: "Зоря Барнарда", en: "Barnard's Star" },
      d: { ru: "5,96 св. года", uk: "5,96 св. року", en: "5.96 ly" } },
    { id: "sirius", pos: radecToXYZ(6.752, -16.72, 8.60), ly: 8.60, sz: 22, col: [0.78, 0.88, 1.0], pri: 96,
      n: { ru: "Сириус", uk: "Сіріус", en: "Sirius" },
      d: { ru: "8,6 св. года", uk: "8,6 св. року", en: "8.6 ly" } },
    { id: "epseri", pos: radecToXYZ(3.549, -9.46, 10.5), ly: 10.5, sz: 12, col: [1.0, 0.76, 0.50], pri: 68,
      n: { ru: "Эпсилон Эридана", uk: "Епсилон Ерідана", en: "Epsilon Eridani" },
      d: { ru: "10,5 св. года", uk: "10,5 св. року", en: "10.5 ly" } },
    { id: "procyon", pos: radecToXYZ(7.655, 5.22, 11.46), ly: 11.46, sz: 16, col: [0.98, 0.96, 0.88], pri: 82,
      n: { ru: "Процион", uk: "Проціон", en: "Procyon" },
      d: { ru: "11,5 св. года", uk: "11,5 св. року", en: "11.5 ly" } },
    { id: "tauceti", pos: radecToXYZ(1.735, -15.94, 11.9), ly: 11.9, sz: 12, col: [1.0, 0.88, 0.65], pri: 70,
      n: { ru: "Тау Кита", uk: "Тау Кита", en: "Tau Ceti" },
      d: { ru: "11,9 св. года", uk: "11,9 св. року", en: "11.9 ly" } },
    { id: "altair", pos: radecToXYZ(19.846, 8.87, 16.73), ly: 16.73, sz: 17, col: [0.85, 0.92, 1.0], pri: 84,
      n: { ru: "Альтаир", uk: "Альтаїр", en: "Altair" },
      d: { ru: "16,7 св. года", uk: "16,7 св. року", en: "16.7 ly" } },
    { id: "vega", pos: radecToXYZ(18.616, 38.78, 25.04), ly: 25.04, sz: 20, col: [0.76, 0.87, 1.0], pri: 90,
      n: { ru: "Вега", uk: "Вега", en: "Vega" },
      d: { ru: "25,0 св. лет", uk: "25,0 св. років", en: "25.0 ly" } },
    { id: "fom", pos: radecToXYZ(22.961, -29.62, 25.13), ly: 25.13, sz: 15, col: [0.84, 0.91, 1.0], pri: 65,
      n: { ru: "Фомальгаут", uk: "Фомальгаут", en: "Fomalhaut" },
      d: { ru: "25,1 св. года", uk: "25,1 св. року", en: "25.1 ly" } },
    { id: "arcturus", pos: radecToXYZ(14.261, 19.18, 36.7), ly: 36.7, sz: 21, col: [1.0, 0.72, 0.42], pri: 88,
      n: { ru: "Арктур", uk: "Арктур", en: "Arcturus" },
      d: { ru: "36,7 св. года", uk: "36,7 св. року", en: "36.7 ly" } },
    { id: "capella", pos: radecToXYZ(5.278, 45.99, 42.9), ly: 42.9, sz: 17, col: [1.0, 0.90, 0.62], pri: 75,
      n: { ru: "Капелла", uk: "Капелла", en: "Capella" },
      d: { ru: "42,9 св. года", uk: "42,9 св. року", en: "42.9 ly" } },
    { id: "aldebaran", pos: radecToXYZ(4.599, 16.51, 65.3), ly: 65.3, sz: 19, col: [1.0, 0.64, 0.36], pri: 76,
      n: { ru: "Альдебаран", uk: "Альдебаран", en: "Aldebaran" },
      d: { ru: "65 св. лет", uk: "65 св. років", en: "65 ly" } },
  ];

  // Unified Galactic & Extragalactic 3D catalog (coordinates in kly = 1,000 ly)
  // Milky Way center at [0, 0, 0], Sun in Orion Spur at [0, 0, 26] kly.
  const SUN_KLY = [0, 0, 26];
  const GALAXIES = [
    {
      id: "mw", tex: "mw", disk: true, pos: [0, 0, 0], rad: 56, pri: 100,
      minF: 120000, maxF: 16000000, tint: [1.0, 1.0, 1.0],
      n: { ru: "Млечный Путь", uk: "Чумацький Шлях", en: "Milky Way" },
      d: { ru: "Ø 105 700 св. лет", uk: "Ø 105 700 св. років", en: "Ø 105,700 ly" }
    },
    {
      id: "lmc", tex: "lmc", disk: false, pos: [-92, -110, 74], rad: 28, pri: 78,
      minF: 450000, maxF: 6500000, tint: [1.0, 0.98, 1.0],
      n: { ru: "Большое Магелланово Облако", uk: "Велика Магелланова Хмара", en: "Large Magellanic Cloud" },
      d: { ru: "163 000 св. лет", uk: "163 000 св. років", en: "163,000 ly" }
    },
    {
      id: "smc", tex: "smc", disk: false, pos: [-138, -142, 48], rad: 19, pri: 72,
      minF: 520000, maxF: 5500000, tint: [0.96, 0.98, 1.0],
      n: { ru: "Малое Магелланово Облако", uk: "Мала Магелланова Хмара", en: "Small Magellanic Cloud" },
      d: { ru: "200 000 св. лет", uk: "200 000 св. років", en: "200,000 ly" }
    },
    {
      id: "m31", tex: "m31", disk: false, pos: [1650, 700, -1780], rad: 220, pri: 98,
      minF: 1200000, maxF: 28000000, tint: [1.04, 1.0, 0.96],
      n: { ru: "Галактика Андромеды (M31)", uk: "Галактика Андромеди (M31)", en: "Andromeda Galaxy (M31)" },
      d: { ru: "2,54 млн св. лет", uk: "2,54 млн св. років", en: "2.54 Mly" }
    },
    {
      id: "m33", tex: "m33", disk: false, pos: [2180, 360, -1580], rad: 85, pri: 84,
      minF: 1600000, maxF: 15000000, tint: [0.95, 1.0, 1.04],
      n: { ru: "Галактика Треугольника (M33)", uk: "Галактика Трикутника (M33)", en: "Triangulum Galaxy (M33)" },
      d: { ru: "2,73 млн св. лет", uk: "2,73 млн св. років", en: "2.73 Mly" }
    },
    {
      id: "cena", tex: "m104", disk: false, pos: [-7800, 3400, 8400], rad: 950, pri: 76,
      minF: 5500000, maxF: 28000000, tint: [1.08, 0.94, 0.80],
      n: { ru: "Центавр A", uk: "Центавр A", en: "Centaurus A" },
      d: { ru: "12 млн св. лет", uk: "12 млн св. років", en: "12 Mly" }
    },
    {
      id: "m104", tex: "m104", disk: false, pos: [19500, -10500, 21500], rad: 1850, pri: 82,
      minF: 9000000, maxF: 28000000, tint: [1.04, 0.98, 0.92],
      n: { ru: "Галактика Сомбреро (M104)", uk: "Галактика Сомбреро (M104)", en: "Sombrero Galaxy (M104)" },
      d: { ru: "31 млн св. лет", uk: "31 млн св. років", en: "31 Mly" }
    },
    {
      id: "m51", tex: "mw", disk: false, pos: [-16500, 13500, -18000], rad: 1150, pri: 80,
      minF: 9000000, maxF: 28000000, tint: [0.88, 0.96, 1.12],
      n: { ru: "Галактика Водоворот (M51)", uk: "Галактика Вир (M51)", en: "Whirlpool Galaxy (M51)" },
      d: { ru: "31 млн св. лет", uk: "31 млн св. років", en: "31 Mly" }
    },
    {
      id: "m87", tex: "glow", disk: false, pos: [-18000, 15500, 22000], rad: 3800, pri: 94,
      minF: 10000000, maxF: 28000000, tint: [1.0, 0.88, 0.68],
      n: { ru: "Скопление Девы (M87)", uk: "Скупчення Діви (M87)", en: "Virgo Cluster (M87)" },
      d: { ru: "54 млн св. лет", uk: "54 млн св. років", en: "54 Mly" }
    },
  ];

  // Shaders
  const PREC = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    ""
  ].join("\n");

  // Photoreal star / distant galaxy point-sprite shader (airy core + soft exponential halo + subtle diffraction glint)
  const STAR_VS = [
    "attribute vec3 aPos;",
    "attribute vec3 aCol;",
    "attribute float aSz;",
    "uniform mat4 uVP;",
    "uniform float uDpr;",
    "uniform float uScale;",
    "uniform float uAlpha;",
    "varying vec3 vCol;",
    "varying float vSz;",
    "varying float vAl;",
    "void main() {",
    "  vec4 p = uVP * vec4(aPos, 1.0);",
    "  gl_Position = p;",
    "  float dist = max(0.05, p.w);",
    "  float ps = clamp(aSz * uScale * uDpr / dist, 1.2 * uDpr, 48.0 * uDpr);",
    "  gl_PointSize = ps;",
    "  vCol = aCol;",
    "  vSz = ps;",
    "  vAl = uAlpha;",
    "}"
  ].join("\n");

  const STAR_FS = PREC + [
    "varying vec3 vCol;",
    "varying float vSz;",
    "varying float vAl;",
    "void main() {",
    "  vec2 q = gl_PointCoord * 2.0 - 1.0;",
    "  float r2 = dot(q, q);",
    "  if (r2 > 1.0) discard;",
    "  float r = sqrt(r2);",
    "  float core = exp(-r2 * 18.0);",
    "  float halo = exp(-r * 3.8) * 0.55;",
    "  float glint = 0.0;",
    "  if (vSz > 12.0) {",
    "    float ax = exp(-abs(q.y) * 16.0) * exp(-abs(q.x) * 3.2);",
    "    float ay = exp(-abs(q.x) * 16.0) * exp(-abs(q.y) * 3.2);",
    "    glint = (ax + ay) * 0.24 * smoothstep(12.0, 26.0, vSz);",
    "  }",
    "  float lum = (core + halo + glint) * (1.0 - smoothstep(0.75, 1.0, r));",
    "  vec3 c = mix(vCol, vec3(1.0, 0.99, 0.97), clamp(core * 0.78, 0.0, 1.0));",
    "  gl_FragColor = vec4(c * lum * vAl, lum * vAl);",
    "}"
  ].join("\n");

  // Textured 3D quad / billboard shader for photoreal galaxies
  const QUAD_VS = [
    "attribute vec2 aUv;",
    "uniform mat4 uVP;",
    "uniform vec3 uCenter;",
    "uniform vec3 uRight;",
    "uniform vec3 uUp;",
    "uniform float uRad;",
    "varying vec2 vUv;",
    "void main() {",
    "  vec2 d = aUv * 2.0 - 1.0;",
    "  vec3 wp = uCenter + (uRight * d.x + uUp * d.y) * uRad;",
    "  gl_Position = uVP * vec4(wp, 1.0);",
    "  vUv = aUv;",
    "}"
  ].join("\n");

  const QUAD_FS = PREC + [
    "uniform sampler2D uTex;",
    "uniform vec3 uTint;",
    "uniform float uAlpha;",
    "uniform float uMode;",
    "varying vec2 vUv;",
    "void main() {",
    "  vec2 d = vUv * 2.0 - 1.0;",
    "  float r = length(d);",
    "  if (r > 1.0) discard;",
    "  if (uMode > 0.5) {",
    "    float core = exp(-r * r * 14.0);",
    "    float bulge = exp(-r * 3.4) * 0.65;",
    "    float outer = exp(-r * 1.9) * 0.22 * (1.0 - smoothstep(0.55, 1.0, r));",
    "    float lum = (core + bulge + outer) * uAlpha;",
    "    vec3 c = mix(uTint, vec3(1.0, 0.98, 0.93), clamp(core * 0.7, 0.0, 1.0));",
    "    gl_FragColor = vec4(c * lum, lum);",
    "    return;",
    "  }",
    "  vec3 tex = texture2D(uTex, vUv).rgb;",
    "  float edge = 1.0 - smoothstep(0.84, 1.0, r);",
    "  vec3 c = tex * uTint * edge * uAlpha;",
    "  gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));",
    "}"
  ].join("\n");

  // Matrix helpers (column-major Float32Array(16) matching app.js)
  function matMul(a, b) {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        o[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3];
      }
    }
    return o;
  }
  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov * 0.5);
    const o = new Float32Array(16);
    o[0] = f / Math.max(0.01, aspect);
    o[5] = f;
    o[10] = (far + near) / (near - far);
    o[11] = -1;
    o[14] = (2 * far * near) / (near - far);
    return o;
  }
  function lookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    const o = new Float32Array(16);
    o[0] = xx; o[4] = xy; o[8] = xz; o[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    o[1] = yx; o[5] = yy; o[9] = yz; o[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    o[2] = zx; o[6] = zy; o[10] = zz; o[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    o[15] = 1;
    return o;
  }
  function project(vp, p, W, H) {
    const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
    const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
    const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    if (w <= 1e-4) return null;
    const sx = (x / w * 0.5 + 0.5) * W;
    const sy = (1 - (y / w * 0.5 + 0.5)) * H;
    return [sx, sy, w];
  }

  function compileProg(gl, vsSrc, fsSrc) {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vsSrc], [gl.FRAGMENT_SHADER, fsSrc]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        try { console.warn("galaxy23 shader:", gl.getShaderInfoLog(sh)); } catch {}
        return null;
      }
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      try { console.warn("galaxy23 link:", gl.getProgramInfoLog(prog)); } catch {}
      return null;
    }
    return prog;
  }

  // Runtime state
  let glRef = null;
  let ready = false;
  let failed = false;
  let starProg = null, quadProg = null;
  let starLoc = {}, quadLoc = {};
  let quadBuf = null;
  let nearStarBuf = null, nearStarCount = 0;
  let mwHaloBuf = null, mwHaloCount = 0;
  let deepFieldBuf = null, deepFieldCount = 0;
  let bgSkyBuf = null, bgSkyCount = 0;
  const textures = {};
  let texRequested = false;

  // DOM overlay for labels + "You are here" marker
  let labRoot = null;
  const labMap = new Map();
  let sunMarkerEl = null;
  let galaxyHits = [];
  let starHits = [];
  let starTapF = 0;
  let lastLang = "";

  function loadTextures(gl) {
    if (texRequested) return;
    texRequested = true;
    const names = ["mw", "m31", "m33", "lmc", "smc", "m104"];
    for (const k of names) {
      const img = new Image();
      img.decoding = "async";
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (glRef !== gl) return;
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        textures[k] = tex;
        try { window.__spaceRedraw && window.__spaceRedraw(); } catch {}
      };
      img.src = "a/tx/gal/" + k + ".webp?v=t1207u";
    }
  }

  function buildPointBuffer(gl, arr) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    return buf;
  }

  function initGL(gl) {
    glRef = gl;
    starProg = compileProg(gl, STAR_VS, STAR_FS);
    quadProg = compileProg(gl, QUAD_VS, QUAD_FS);
    if (!starProg || !quadProg) { failed = true; return; }

    starLoc = {
      aPos: gl.getAttribLocation(starProg, "aPos"),
      aCol: gl.getAttribLocation(starProg, "aCol"),
      aSz: gl.getAttribLocation(starProg, "aSz"),
      uVP: gl.getUniformLocation(starProg, "uVP"),
      uDpr: gl.getUniformLocation(starProg, "uDpr"),
      uScale: gl.getUniformLocation(starProg, "uScale"),
      uAlpha: gl.getUniformLocation(starProg, "uAlpha"),
    };
    quadLoc = {
      aUv: gl.getAttribLocation(quadProg, "aUv"),
      uVP: gl.getUniformLocation(quadProg, "uVP"),
      uCenter: gl.getUniformLocation(quadProg, "uCenter"),
      uRight: gl.getUniformLocation(quadProg, "uRight"),
      uUp: gl.getUniformLocation(quadProg, "uUp"),
      uRad: gl.getUniformLocation(quadProg, "uRad"),
      uTex: gl.getUniformLocation(quadProg, "uTex"),
      uTint: gl.getUniformLocation(quadProg, "uTint"),
      uAlpha: gl.getUniformLocation(quadProg, "uAlpha"),
      uMode: gl.getUniformLocation(quadProg, "uMode"),
    };

    quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);

    // 1. Nearby stars buffer (pos in ly, rgb, size)
    const ns = [];
    for (const s of NEARBY_STARS) {
      ns.push(s.pos[0], s.pos[1], s.pos[2], s.col[0], s.col[1], s.col[2], s.sz);
    }
    const rnd1 = mulberry32(20270102);
    const specCols = [
      [0.74, 0.86, 1.0], [0.88, 0.93, 1.0], [1.0, 0.97, 0.90],
      [1.0, 0.88, 0.66], [1.0, 0.72, 0.46], [1.0, 0.56, 0.36]
    ];
    for (let i = 0; i < 420; i++) {
      const u = rnd1() * 2 - 1;
      const th = rnd1() * Math.PI * 2;
      const r = 6 + Math.pow(rnd1(), 0.55) * 145;
      const s = Math.sqrt(1 - u * u);
      const c = specCols[Math.floor(rnd1() * specCols.length)];
      const sz = 2.8 + Math.pow(rnd1(), 2.2) * 8.5;
      ns.push(r * s * Math.cos(th), r * u * 0.72, r * s * Math.sin(th), c[0], c[1], c[2], sz);
    }
    nearStarCount = ns.length / 7;
    nearStarBuf = buildPointBuffer(gl, ns);

    // 2. Milky Way 3D halo / globular cluster & spiral thickness specks (in kly)
    const mh = [];
    const rnd2 = mulberry32(991173);
    for (let i = 0; i < 280; i++) {
      const th = rnd2() * Math.PI * 2;
      const r = Math.pow(rnd2(), 0.75) * 52;
      const y = (rnd2() - 0.5) * 2 * (3.2 + 8.5 * Math.exp(-r / 16));
      const warm = Math.exp(-r / 22);
      const cr = 0.75 + 0.25 * warm;
      const cg = 0.82 + 0.12 * warm;
      const cb = 0.96 - 0.22 * warm;
      mh.push(r * Math.cos(th), y, r * Math.sin(th), cr, cg, cb, 3.0 + rnd2() * 5.0);
    }
    mwHaloCount = mh.length / 7;
    mwHaloBuf = buildPointBuffer(gl, mh);

    // 3. Distant galaxies & Virgo Cluster 3D deep field (in kly)
    const df = [];
    const rnd3 = mulberry32(441087);
    const galCols = [
      [1.0, 0.92, 0.78], [0.96, 0.94, 0.90], [0.80, 0.88, 1.0],
      [1.0, 0.82, 0.64], [0.88, 0.92, 1.0]
    ];
    // Dense Virgo Cluster swarm around M87 [-32000, 20000, 38000]
    for (let i = 0; i < 160; i++) {
      const u = rnd3() * 2 - 1, th = rnd3() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = Math.pow(rnd3(), 0.7) * 14000;
      const c = galCols[Math.floor(rnd3() * galCols.length)];
      df.push(-18000 + r * s * Math.cos(th), 15500 + r * u * 0.8, 22000 + r * s * Math.sin(th),
        c[0], c[1], c[2], 5.5 + Math.pow(rnd3(), 1.8) * 14.0);
    }
    // Local Group dwarf companions around Milky Way & Andromeda
    const dwarfs = [
      [1580, 740, -1730], [1710, 650, -1820], [1400, 520, -1550],
      [380, -240, 260], [-420, 190, -310], [820, 290, -910], [1120, -320, -1240]
    ];
    for (const p of dwarfs) {
      df.push(p[0], p[1], p[2], 0.95, 0.92, 0.85, 8.0);
    }
    // Cosmic web filaments & deep field galaxies (12 Mly to 180 Mly)
    const hubs = [
      [0, 0, 0], [-18000, 15500, 22000], [19500, -10500, 21500],
      [-18500, 14500, -20000], [42000, 18000, -36000], [-48000, -24000, 12000],
      [12000, 38000, 28000], [-14000, -36000, -32000]
    ];
    for (let i = 0; i < 820; i++) {
      let x, y, z;
      if (rnd3() < 0.65) {
        // Filament between two hubs
        const h1 = hubs[Math.floor(rnd3() * hubs.length)];
        const h2 = hubs[Math.floor(rnd3() * hubs.length)];
        const t = rnd3();
        const spread = 14000 + rnd3() * 18000;
        x = h1[0] + (h2[0] - h1[0]) * t + (rnd3() - 0.5) * spread;
        y = h1[1] + (h2[1] - h1[1]) * t + (rnd3() - 0.5) * spread;
        z = h1[2] + (h2[2] - h1[2]) * t + (rnd3() - 0.5) * spread;
      } else {
        // Broad deep-field sphere
        const u = rnd3() * 2 - 1, th = rnd3() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const r = 18000 + Math.pow(rnd3(), 0.65) * 145000;
        x = r * s * Math.cos(th); y = r * u; z = r * s * Math.sin(th);
      }
      if (Math.hypot(x, y, z) < 4200) continue;
      const c = galCols[Math.floor(rnd3() * galCols.length)];
      const sz = 4.0 + Math.pow(rnd3(), 2.2) * 14.5;
      df.push(x, y, z, c[0], c[1], c[2], sz);
    }
    deepFieldCount = df.length / 7;
    deepFieldBuf = buildPointBuffer(gl, df);

    // 4. Ultra-distant subtle cosmic background starfield (unit sphere r = 80)
    const bg = [];
    const rnd4 = mulberry32(771234);
    for (let i = 0; i < 650; i++) {
      const u = rnd4() * 2 - 1, th = rnd4() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const c = specCols[Math.floor(rnd4() * specCols.length)];
      const br = 0.25 + rnd4() * 0.45;
      bg.push(80 * s * Math.cos(th), 80 * u, 80 * s * Math.sin(th), c[0] * br, c[1] * br, c[2] * br, 1.4 + rnd4() * 1.8);
    }
    bgSkyCount = bg.length / 7;
    bgSkyBuf = buildPointBuffer(gl, bg);

    // Create DOM label container next to canvas
    if (!labRoot && gl.canvas && gl.canvas.parentElement) {
      if (!document.getElementById("gal23-css")) {
        const st = document.createElement("style");
        st.id = "gal23-css";
        st.textContent =
          ".gal23-labs{position:absolute;inset:0;z-index:3;pointer-events:none;overflow:hidden}" +
          ".gal23-lab{position:absolute;left:0;top:0;white-space:nowrap;text-align:center;opacity:0;will-change:transform,opacity;transition:none}" +
          ".gal23-n{font:italic 600 11.5px/13px 'Noto Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#e6efff;text-shadow:0 0 4px #000,0 1px 6px rgba(0,0,0,.95);letter-spacing:.01em}" +
          ".gal23-d{font:500 9.5px/11px 'Noto Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:rgba(182,204,238,.86);text-shadow:0 0 4px #000,0 1px 5px rgba(0,0,0,.95);margin-top:1px}" +
          ".gal23-here{position:absolute;left:0;top:0;width:0;height:0;z-index:2;opacity:0;will-change:transform,opacity;pointer-events:none}" +
          ".gal23-halo{position:absolute;left:0;top:0;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle,rgba(3,6,14,.68) 0%,rgba(3,6,14,.52) 30%,rgba(3,6,14,.24) 50%,rgba(3,6,14,0) 71%);transform:translate(-50%,-50%)}" +
          ".gal23-dot{position:absolute;left:0;top:0;box-sizing:border-box;width:10px;height:10px;border-radius:50%;background:radial-gradient(circle at 40% 34%,#fffef4 0%,#fff0b5 32%,#ffd15f 72%,#f8bb3e 100%);box-shadow:0 0 0 1.5px rgba(6,9,19,.9),0 0 6px 2px rgba(255,207,100,.8);transform:translate(-50%,-50%)}" +
          ".gal23-ring0{position:absolute;left:0;top:0;box-sizing:border-box;width:23px;height:23px;border-radius:50%;border:1.4px solid #ffe5a0;box-shadow:0 0 0 1px rgba(5,8,18,.72),inset 0 0 0 1px rgba(5,8,18,.65),0 0 4px rgba(255,207,100,.45);transform:translate(-50%,-50%)}" +
          ".gal23-ring{position:absolute;left:0;top:0;box-sizing:border-box;width:30px;height:30px;border-radius:50%;border:1.25px solid rgba(255,226,145,.95);box-shadow:0 0 0 1px rgba(5,8,18,.55),inset 0 0 0 .75px rgba(5,8,18,.45);transform:translate(-50%,-50%);animation:gal23p 2.8s ease-out infinite}" +
          ".gal23-lab[data-gk=sun_here]{z-index:3}" +
          ".gal23-lab[data-gk=sun_here] .gal23-n{font-size:12.5px;line-height:15px;font-weight:700;color:#fff3c4;text-shadow:0 0 2px #000,0 0 4px #000,0 1px 3px #000,0 0 8px rgba(2,4,10,.95),0 0 12px rgba(2,4,10,.8)}" +
          ".gal23-lab[data-gk=sun_here] .gal23-d{font-size:10.5px;line-height:13px;font-weight:600;color:#fffdf4;text-shadow:0 0 2px #000,0 0 4px #000,0 1px 3px #000,0 0 8px rgba(2,4,10,.95),0 0 12px rgba(2,4,10,.8)}" +
          "@keyframes gal23p{0%{transform:translate(-50%,-50%) scale(.8);opacity:.92}70%{opacity:.3}100%{transform:translate(-50%,-50%) scale(1.4);opacity:0}}" +
          "@media (prefers-reduced-motion:reduce){.gal23-ring{animation:none;opacity:.55}}";
      document.head.appendChild(st);
      }
      labRoot = document.createElement("div");
      labRoot.className = "gal23-labs notr";
      labRoot.setAttribute("data-gal", "1");
      gl.canvas.parentElement.insertBefore(labRoot, gl.canvas.nextSibling);

      sunMarkerEl = document.createElement("div");
      sunMarkerEl.className = "gal23-here";
      sunMarkerEl.innerHTML = '<div class="gal23-halo"></div><div class="gal23-ring"></div><div class="gal23-ring0"></div><div class="gal23-dot"></div>';
      labRoot.appendChild(sunMarkerEl);
    }

    ready = true;
    loadTextures(gl);
  }

  function ensureLabel(id) {
    let rec = labMap.get(id);
    if (!rec && labRoot) {
      const el = document.createElement("div");
      el.className = "gal23-lab";
      el.setAttribute("data-gk", id);
      const nEl = document.createElement("div");
      nEl.className = "gal23-n";
      const dEl = document.createElement("div");
      dEl.className = "gal23-d";
      el.appendChild(nEl);
      el.appendChild(dEl);
      labRoot.appendChild(el);
      rec = { el, nEl, dEl, vis: false, txt: "" };
      labMap.set(id, rec);
    }
    return rec;
  }

  function hideAllLabels() {
    galaxyHits = [];
    starHits = [];
    closeGalaxyCard();
    if (labRoot && labRoot.style.display !== "none") {
      labRoot.style.display = "none";
    }
    if (sunMarkerEl) sunMarkerEl.style.opacity = "0";
    for (const rec of labMap.values()) {
      rec.el.style.opacity = "0";
      rec.vis = false;
    }
  }

  function drawPoints(gl, buf, count, vp, dpr, scale, alpha) {
    if (!buf || count <= 0 || alpha <= 0.004) return;
    gl.useProgram(starProg);
    gl.uniformMatrix4fv(starLoc.uVP, false, vp);
    gl.uniform1f(starLoc.uDpr, dpr);
    gl.uniform1f(starLoc.uScale, scale);
    gl.uniform1f(starLoc.uAlpha, alpha);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(starLoc.aPos);
    gl.vertexAttribPointer(starLoc.aPos, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(starLoc.aCol);
    gl.vertexAttribPointer(starLoc.aCol, 3, gl.FLOAT, false, 28, 12);
    gl.enableVertexAttribArray(starLoc.aSz);
    gl.vertexAttribPointer(starLoc.aSz, 1, gl.FLOAT, false, 28, 24);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.disableVertexAttribArray(starLoc.aPos);
    gl.disableVertexAttribArray(starLoc.aCol);
    gl.disableVertexAttribArray(starLoc.aSz);
  }

  function drawQuad(gl, vp, center, right, up, rad, tex, tint, alpha, mode) {
    if (alpha <= 0.004 || rad <= 1e-6) return;
    gl.useProgram(quadProg);
    gl.uniformMatrix4fv(quadLoc.uVP, false, vp);
    gl.uniform3fv(quadLoc.uCenter, center);
    gl.uniform3fv(quadLoc.uRight, right);
    gl.uniform3fv(quadLoc.uUp, up);
    gl.uniform1f(quadLoc.uRad, rad);
    gl.uniform3fv(quadLoc.uTint, tint);
    gl.uniform1f(quadLoc.uAlpha, alpha);
    gl.uniform1f(quadLoc.uMode, mode);
    if (mode < 0.5 && tex) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(quadLoc.uTex, 0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(quadLoc.aUv);
    gl.vertexAttribPointer(quadLoc.aUv, 2, gl.FLOAT, false, 8, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(quadLoc.aUv);
  }

  // Main per-frame draw called from app.js s0()
  function draw(gl, st) {
    if (failed) return;
    const F1 = st.F1 || 0;
    if (st.mode !== "space" || F1 < 2300) {
      hideAllLabels();
      return;
    }
    if (!ready || glRef !== gl) {
      initGL(gl);
      if (failed || !ready) return;
    }
    loadTextures(gl);

    const W = st.W || 1, H = st.H || 1, dpr = st.dpr || 1, fov = st.fov || 0.7;
    const yaw = st.yaw || 0;
    // Smoothly keep pitch in an awesome cosmic viewing range
    const pitch = clamp(st.pitch || 0.85, -1.42, 1.42);
    const aspect = W / Math.max(1, H);
    const dir = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)];

    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    const proj = perspective(fov, aspect, 0.01, 240);
    const lang = getLang();
    const candidates = [];
    galaxyHits = [];
    starHits = [];
    starTapF = F1;
    if (F1 <= 55000) closeGalaxyCard(false);
    let hereGal = null;

    // ------------------------------------------------------------------
    // 0. Subtle deep-space background stars (replaces Earth sky23 cleanly)
    // ------------------------------------------------------------------
    const bgAl = logSmooth(F1, 3500, 18000);
    if (bgAl > 0.01) {
      const Vbg = lookAt([0, 0, 0], [-dir[0], -dir[1], -dir[2]], [0, 1, 0]);
      drawPoints(gl, bgSkyBuf, bgSkyCount, matMul(proj, Vbg), dpr, 75, bgAl * 0.62);
    }

    // ------------------------------------------------------------------
    // 1. STAGE 1: Interstellar Neighborhood (Nearby Stars, 4–65 ly)
    // ------------------------------------------------------------------
    const nearIn = logSmooth(F1, 2400, 5200);
    const nearOut = 1 - logSmooth(F1, 95000, 320000);
    const nearAl = nearIn * nearOut;
    if (nearAl > 0.01) {
      const aspK = aspect < 1 ? 1 / Math.max(0.45, aspect) : 1;
      const dLy = (F1 / 750) * aspK; // portrait-aware camera distance in light-years
      const inv = 1 / Math.max(0.5, dLy);
      const eye = [dir[0], dir[1], dir[2]]; // normalized distance = 1.0
      const Vn = lookAt(eye, [0, 0, 0], [0, 1, 0]);
      const VPn = matMul(proj, Vn);
      // Scale matrix to divide star ly-coords by dLy
      const VPnScaled = new Float32Array(VPn);
      for (let c = 0; c < 3; c++) {
        for (let r = 0; r < 4; r++) VPnScaled[c * 4 + r] *= inv;
      }
      drawPoints(gl, nearStarBuf, nearStarCount, VPnScaled, dpr, 1.38, nearAl);

      // Warm golden Solar System pinpoint glow at origin [0,0,0]
      const solGlowAl = nearAl * logSmooth(F1, 2600, 7500);
      if (solGlowAl > 0.01) {
        const right = [Vn[0], Vn[4], Vn[8]];
        const up = [Vn[1], Vn[5], Vn[9]];
        drawQuad(gl, VPn, [0, 0, 0], right, up, 0.042, null, [1.0, 0.82, 0.42], solGlowAl * 0.9, 1.0);
      }

      // Collect nearby star labels
      if (nearAl > 0.12) {
        for (const s of NEARBY_STARS) {
          if (s.id === "sun" && F1 < 5500) continue; // Planet labels still visible below 5500
          if (s.ly > 0 && dLy < s.ly * 0.72) continue; // Wait until star is comfortably inside view
          const p = [s.pos[0] * inv, s.pos[1] * inv, s.pos[2] * inv];
          const sp = project(VPn, p, W, H);
          if (!sp) continue;
          if (sp[0] < 16 || sp[0] > W - 20 || sp[1] < 48 || sp[1] > H - 56) continue;
          const distFade = s.id === "sun"
            ? logSmooth(F1, 4500, 9500) * (1 - logSmooth(F1, 55000, 130000))
            : smoothstep(s.ly * 0.72, s.ly * 1.45, dLy);
          const al = nearAl * distFade;
          if (al < 0.08) continue;
          if (s.id !== "sun" || F1 <= 4200) {
            starHits.push({id:"star_" + s.id, x:sp[0], y:sp[1], r:28, label:"st_" + s.id});
          }
          candidates.push({
            id: "st_" + s.id,
            x: sp[0],
            y: sp[1] + 10,
            pri: s.pri,
            al,
            name: s.n[lang],
            dist: s.id === "sun" ? "" : s.d[lang],
            color: s.id === "sun" ? "#ffe6a6" : "#e2ecff",
          });
        }
      }
    }

    // ------------------------------------------------------------------
    // 2–4. UNIFIED GALACTIC → LOCAL GROUP → VIRGO / DEEP FIELD (in kly)
    // ------------------------------------------------------------------
    const galIn = logSmooth(F1, 55000, 175000);
    if (galIn > 0.008) {
      // Smooth continuous distance curve in kly:
      // F1=1e5 -> 30 kly, 4e5 -> 218 kly, 1e6 -> 808 kly, 3.5e6 -> 4,840 kly, 2.5e7 -> 80,600 kly
      const aspK = aspect < 1 ? 1 / Math.max(0.45, aspect) : 1;
      const dKly = 28 * Math.pow(F1 / 100000, 1.46) * aspK;
      const inv = 1 / Math.max(1, dKly);

      // Smoothly glide camera focus:
      // Sun on Orion Arm [0,0,26] -> Galactic Center [0,0,0] -> Local Group barycenter [825,350,-890] -> Supercluster [-3800, 2200, 4200]
      const kCenter = logSmooth(F1, 95000, 320000);
      const kLG = logSmooth(F1, 1400000, 3800000);
      const kVirgo = logSmooth(F1, 9000000, 24000000);

      let tx = SUN_KLY[0] * (1 - kCenter);
      let ty = SUN_KLY[1] * (1 - kCenter);
      let tz = SUN_KLY[2] * (1 - kCenter);
      tx += (825 - tx) * kLG;
      ty += (350 - ty) * kLG;
      tz += (-890 - tz) * kLG;
      tx += (-4200 - tx) * kVirgo;
      ty += (2600 - ty) * kVirgo;
      tz += (4600 - tz) * kVirgo;

      const eye = [dir[0], dir[1], dir[2]]; // Camera at distance 1.0 around shifted origin (tx,ty,tz)
      const Vg = lookAt(eye, [0, 0, 0], [0, 1, 0]);
      const VPg = matMul(proj, Vg);
      const camRight = [Vg[0], Vg[4], Vg[8]];
      const camUp = [Vg[1], Vg[5], Vg[9]];

      // Build scaled+translated VP for point buffers in kly: p_norm = (p_kly - target) * inv
      function makeKlyVP() {
        const m = new Float32Array(16);
        m[0] = inv; m[5] = inv; m[10] = inv; m[15] = 1;
        m[12] = -tx * inv; m[13] = -ty * inv; m[14] = -tz * inv;
        return matMul(VPg, m);
      }
      const VPkly = makeKlyVP();

      // Distant galaxies & Virgo Cluster 3D deep field
      const deepAl = logSmooth(F1, 2200000, 9500000);
      if (deepAl > 0.01) {
        drawPoints(gl, deepFieldBuf, deepFieldCount, VPkly, dpr, 0.66, deepAl * 0.86);
      }

      // Milky Way 3D halo specks (gives 3D thickness when orbiting Milky Way)
      const mwHaloAl = galIn * (1 - logSmooth(F1, 1800000, 5500000));
      if (mwHaloAl > 0.01) {
        drawPoints(gl, mwHaloBuf, mwHaloCount, VPkly, dpr, 0.85, mwHaloAl * 0.55);
      }

      // Draw each major galaxy
      for (const g of GALAXIES) {
        const c = [(g.pos[0] - tx) * inv, (g.pos[1] - ty) * inv, (g.pos[2] - tz) * inv];
        const lgBoost = g.id === "mw" ? 1.35 + 3.2 * logSmooth(F1, 1200000, 4800000)
          : g.id === "m31" ? 2.1 + 1.4 * logSmooth(F1, 1800000, 7000000)
          : g.id === "m33" ? 2.2
          : (g.id === "lmc" || g.id === "smc") ? 1.65 : 1;
        const rNorm = g.rad * lgBoost * inv;
        // Fade distant galaxies in smoothly
        let al = galIn;
        if (g.id !== "mw") {
          al *= logSmooth(F1, g.minF * 0.45, g.minF * 1.15);
        }
        if (al <= 0.01) continue;

        const tex = g.tex !== "glow" ? textures[g.tex] : null;
        if (g.disk) {
          // Milky Way: true 3D galactic plane (y = 0) + volumetric golden core bulge!
          if (tex) {
            drawQuad(gl, VPg, c, [1, 0, 0], [0, 0, 1], rNorm, tex, g.tint, al * 0.98, 0.0);
          }
          // Subtle 3D volumetric golden core bulge billboard (shines when tilted edge-on!)
          const edgeBoost = 0.55 + 0.45 * (1 - Math.abs(Math.sin(pitch)));
          drawQuad(gl, VPg, c, camRight, camUp, rNorm * 0.34, null, [1.0, 0.88, 0.66], al * 0.72 * edgeBoost, 1.0);
        } else if (g.tex === "glow") {
          // Virgo Cluster M87 giant elliptical golden core glow
          drawQuad(gl, VPg, c, camRight, camUp, rNorm, null, g.tint, al * 0.88, 1.0);
        } else if (tex) {
          // Photoreal galaxy billboard (M31, M33, LMC, SMC, M104, M51)
          // Ensure distant galaxies stay gracefully visible as glowing spirals even at max zoom
          const rDraw = Math.max(rNorm, g.id === "m31" ? 0.022 : 0.014);
          drawQuad(gl, VPg, c, camRight, camUp, rDraw, tex, g.tint, al * 0.96, 0.0);
          if (g.id === "m31") {
            drawQuad(gl, VPg, c, camRight, camUp, rDraw * 0.30, null, [1.0, 0.90, 0.72], al * 0.38, 1.0);
          }
        } else {
          // Fallback soft glow while webp texture is still loading
          drawQuad(gl, VPg, c, camRight, camUp, Math.max(rNorm * 0.6, 0.02), null, g.tint, al * 0.7, 1.0);
        }

        if (al > 0.18) {
          const hitP = project(VPg, c, W, H);
          if (hitP) {
            const drawnR = g.disk || g.tex === "glow" ? rNorm : tex ? Math.max(rNorm, g.id === "m31" ? 0.022 : 0.014) : Math.max(rNorm * 0.6, 0.02);
            const hitR = drawnR / Math.max(0.1, hitP[2]) * (H * 0.5 / Math.tan(fov * 0.5));
            galaxyHits.push({id:g.id, x:hitP[0], y:hitP[1], r:Math.max(28, Math.min(g.disk ? 260 : 100, hitR * 0.78))});
          }
        }

        // Collect galaxy label
        const lblAl = al * logSmooth(F1, g.minF, g.minF * 1.6) * (1 - logSmooth(F1, g.maxF * 0.85, g.maxF * 1.3));
        if (lblAl > 0.08) {
          const sp = project(VPg, c, W, H);
          if (sp && sp[0] > 32 && sp[0] < W - 32 && sp[1] > 48 && sp[1] < H - 56) {
            // Estimate screen radius so label sits cleanly below the galaxy
            const pxR = clamp((rNorm / Math.max(0.1, sp[2])) * (H * 0.5 / Math.tan(fov * 0.5)), 8, 96);
            candidates.push({
              id: "gal_" + g.id,
              x: sp[0],
              y: g.id === "mw" && F1 < 1200000 ? sp[1] - Math.min(pxR * 0.85, 115) - 24 : sp[1] + Math.min(pxR * 0.72, 46) + 8,
              pri: g.pri,
              al: lblAl,
              name: g.n[lang],
              dist: g.d[lang],
              color: g.id === "mw" ? "#fff0c8" : "#e6efff",
            });
          }
        }
      }


      // Project the Sun for the persistent marker rendered below.
      const sunNorm = [(SUN_KLY[0] - tx) * inv, (SUN_KLY[1] - ty) * inv, (SUN_KLY[2] - tz) * inv];
      const hx = VPg[0] * sunNorm[0] + VPg[4] * sunNorm[1] + VPg[8] * sunNorm[2] + VPg[12];
      const hy = VPg[1] * sunNorm[0] + VPg[5] * sunNorm[1] + VPg[9] * sunNorm[2] + VPg[13];
      const hw = VPg[3] * sunNorm[0] + VPg[7] * sunNorm[1] + VPg[11] * sunNorm[2] + VPg[15];
      if (hw > 1e-4) hereGal = [(hx / hw * .5 + .5) * W, (1 - (hy / hw * .5 + .5)) * H];
      else {
        const dx = hx || 0, dy = -hy || 0;
        const dl = Math.hypot(dx, dy) || 1;
        hereGal = [W / 2 + dx / dl * (W + H), H / 2 + dy / dl * (W + H)];
      }
    }

    // Persistent "You are here" marker: nearby stars through the deep field.
    let hereBox = null;
    if (sunMarkerEl) {
      const hereAl = logSmooth(F1, 4200, 6200);
      if (hereAl > 0.01) {
        let mx = W / 2, my = H / 2;
        if (hereGal) {
          const k = logSmooth(F1, 55000, 95000);
          mx += (hereGal[0] - mx) * k;
          my += (hereGal[1] - my) * k;
        }
        // If rotation moves the Sun off screen, keep its indicator at the corresponding edge.
        my = clamp(my, 72, H - 74);
        const right = my > 92 ? W - 76 : W - 24;
        mx = clamp(mx, 24, Math.max(24, right));
        sunMarkerEl.style.transform = "translate(" + Math.round(mx) + "px," + Math.round(my) + "px)";
        sunMarkerEl.style.opacity = hereAl.toFixed(3);
        hereBox = [mx - 15, my - 15, mx + 15, my + 15];
        if (hereAl >= 0.08) starHits.push({id:"star_sun", x:mx, y:my, r:28, label:"sun_here"});
        const dist = F1 < 130000
          ? (lang === "uk" ? "Сонячна система" : lang === "en" ? "Solar System" : "Солнечная система")
          : F1 < 1600000
            ? (lang === "uk" ? "26 000 св. років" : lang === "en" ? "26,000 ly" : "26 000 св. лет")
            : "";
        candidates.push({
          id: "sun_here",
          x: mx,
          y: F1 >= 1600000 ? my - 40 : my + 21,
          my,
          pri: 200,
          al: hereAl,
          name: lang === "uk" ? "Ви тут" : lang === "en" ? "You are here" : "Вы здесь",
          dist,
          color: "#fff3c4",
        });
        // The persistent marker carries the Solar System name during the nearby-star stage.
        const si = candidates.findIndex(c => c.id === "st_sun");
        if (si >= 0) candidates.splice(si, 1);
      } else {
        sunMarkerEl.style.opacity = "0";
      }
    }

    // Restore WebGL state cleanly for app.js
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);

    // ------------------------------------------------------------------
    // Zero-overlap priority-sorted DOM label layout
    // ------------------------------------------------------------------
    if (labRoot) {
      if (labRoot.style.display === "none") labRoot.style.display = "";
      candidates.sort((a, b) => b.pri - a.pri);
      // Reserve top-left back button area & bottom toolbar area
      const boxes = [[0, 0, 125, 52], [W - 56, 110, W, H]];
      const shown = new Set();

      for (const c of candidates) {
        const rec = ensureLabel(c.id);
        if (!rec) continue;
        const keyTxt = c.name + "|" + c.dist;
        if (rec.txt !== keyTxt || lastLang !== lang) {
          rec.nEl.textContent = c.name;
          rec.dEl.textContent = c.dist;
          rec.dEl.style.display = c.dist ? "" : "none";
          rec.txt = keyTxt;
        }
        if (c.id === "sun_here") {
          if (!rec.mw || rec.mkey !== keyTxt) {
            rec.mw = Math.ceil(Math.max(rec.nEl.offsetWidth, rec.dEl.offsetWidth, c.name.length * 7.4, c.dist.length * 6.2)) + 8;
            rec.mkey = keyTxt;
          }
          const ew = rec.mw, eh = c.dist ? 34 : 20;
          const cx0 = clamp(c.x, ew * .5 + 10, Math.max(ew * .5 + 10, W - 66 - ew * .5));
          const options = [
            [cx0, c.y],
            [cx0, c.my - (c.dist ? 54 : 40)],
            [cx0, c.my + 21],
            [c.x + 22 + ew / 2, c.my - 17],
            [c.x - 22 - ew / 2, c.my - 17],
          ];
          let chosen = null;
          for (const o of options) {
            const b = [o[0] - ew / 2, o[1] - 2, o[0] + ew / 2, o[1] + eh];
            if (b[0] < 8 || b[2] > W - 8 || b[1] < 14 || b[3] > H - 26) continue;
            if (boxes.some(q => b[0] < q[2] + 2 && b[2] > q[0] - 2 && b[1] < q[3] + 2 && b[3] > q[1] - 2)) continue;
            chosen = o;
            break;
          }
          if (!chosen) chosen = [cx0, clamp(c.y, 16, H - 62)];
          boxes.push([chosen[0] - ew / 2, chosen[1] - 2, chosen[0] + ew / 2, chosen[1] + eh]);
          if (hereBox) boxes.push(hereBox);
          shown.add(c.id);
          rec.nEl.style.color = c.color;
          rec.el.style.transform = "translate(" + Math.round(chosen[0]) + "px," + Math.round(chosen[1]) + "px) translateX(-50%)";
          rec.el.style.opacity = clamp(c.al, 0, 1).toFixed(3);
          rec.vis = true;
          continue;
        }
        const estW = Math.max(c.name.length * 6.8, c.dist.length * 5.6) + 18;
        const estH = c.dist ? 30 : 18;
        const cx = clamp(c.x, estW * 0.5 + 10, W - 66 - estW * 0.5);
        if (Math.abs(cx - c.x) > 130) continue;
        const x0 = cx - estW * 0.5, x1 = cx + estW * 0.5;
        const y0 = c.y - 2, y1 = c.y + estH;
        // Keep inside safe viewport margins (away from top/bottom and right toolbar)
        if (x0 < 8 || x1 > W - 64 || y0 < 14 || y1 > H - 26) continue;
        // Strict AABB non-overlap check
        let hit = false;
        for (let i = 0; i < boxes.length; i++) {
          const b = boxes[i];
          if (x0 < b[2] + 6 && x1 > b[0] - 6 && y0 < b[3] + 4 && y1 > b[1] - 4) { hit = true; break; }
        }
        if (hit) continue;
        boxes.push([x0, y0, x1, y1]);
        shown.add(c.id);
        rec.nEl.style.color = c.color;
        rec.el.style.transform = "translate(" + Math.round(cx) + "px," + Math.round(c.y) + "px) translateX(-50%)";
        rec.el.style.opacity = clamp(c.al, 0, 0.96).toFixed(2);
        rec.vis = true;
      }

      for (const [id, rec] of labMap.entries()) {
        if (!shown.has(id) && rec.vis) {
          rec.el.style.opacity = "0";
          rec.vis = false;
        }
      }
      lastLang = lang;
    }
  }

  function closeGalaxyCard(all = true) {
    try {
      const sel = window.__selNow && window.__selNow();
      if (sel && sel.kind === "galaxy" && window.__deselect) {
        const star = typeof sel.id === "string" && sel.id.startsWith("star_");
        if (all || !star) window.__deselect();
      }
    } catch (e) {}
  }

  function findGalaxyTap(x, y) {
    let best = null, bestScore = Infinity;
    for (const h of galaxyHits) {
      const rec = labMap.get("gal_" + h.id);
      if (rec && rec.vis && labRoot && labRoot.style.display !== "none") {
        const a = rec.el.getBoundingClientRect(), b = labRoot.getBoundingClientRect();
        if (x >= a.left - b.left - 6 && x <= a.right - b.left + 6 && y >= a.top - b.top - 6 && y <= a.bottom - b.top + 6) {
          best = h.id;
          bestScore = -1;
          break;
        }
      }
    }
    if (!best) {
      for (const h of galaxyHits) {
        const d = Math.hypot(x - h.x, y - h.y);
        if (d > h.r) continue;
        // Prefer a smaller galaxy when it overlaps a large galactic disk.
        const score = d / h.r + (h.id === "mw" && h.r > 100 ? 0.55 : 0);
        if (score < bestScore) { best = h.id; bestScore = score; }
      }
    }
    if (!best || !window.__choose) return null;
    return {id:best, label:bestScore === -1};
  }

  function findStarTap(x, y) {
    if (!labRoot || labRoot.style.display === "none") return null;
    const b = labRoot.getBoundingClientRect();
    let best = null;
    for (const h of starHits) {
      const rec = labMap.get(h.label);
      const visible = !!(rec && rec.vis && parseFloat(rec.el.style.opacity || "0") >= 0.08);
      const sun = h.id === "star_sun";
      // Beyond the nearby-star stage, only still-visible labelled stars remain targets.
      if (starTapF >= 110000 && !visible && !sun) continue;
      const d = Math.hypot(x - h.x, y - h.y);
      const consider = (score, direct) => {
        if (!best || score < best.score) best = {id:h.id, score, direct};
      };
      if (d <= h.r) {
        const direct = d <= (sun ? 20 : 14);
        consider(d <= 8 ? -1 + d / 100 : (direct ? 1 : 4) + d / h.r, direct);
      }
      if (visible) {
        const a = rec.el.getBoundingClientRect();
        const left = a.left - b.left, right = a.right - b.left;
        const top = a.top - b.top, bottom = a.bottom - b.top;
        const cx = (left + right) / 2, cy = (top + bottom) / 2;
        const lc = Math.hypot(x - cx, y - cy);
        const dx = Math.max(left - x, 0, x - right);
        const dy = Math.max(top - y, 0, y - bottom);
        const edge = Math.hypot(dx, dy);
        if (edge === 0) consider(lc / 10000, true);
        else if (lc <= 28) consider(3 + lc / 28, false);
        else if (edge <= 8) consider(4 + edge / 8, false);
      }
    }
    return best;
  }

  function tapGalaxy(x, y) {
    if (!window.__choose) return false;
    const star = findStarTap(x, y);
    const galaxy = starTapF > 55000 ? findGalaxyTap(x, y) : null;
    let chosen = null;
    if (galaxy && galaxy.label) chosen = galaxy.id;
    else if (star && star.direct) chosen = star.id;
    else if (galaxy) chosen = galaxy.id;
    else if (star) chosen = star.id;
    if (!chosen) return false;
    window.__choose({kind:"galaxy", id:chosen});
    return true;
  }

  window.__galaxy23 = {
    tap: tapGalaxy,
    targets: () => galaxyHits.map(h => ({...h})),
    starTargets: () => starHits.map(h => ({...h})),

    draw,
    hide: hideAllLabels,
    stage: (F1) => F1 < 3500 ? "solar" : F1 < 110000 ? "stars" : F1 < 1500000 ? "milkyway" : F1 < 9500000 ? "localgroup" : "deepfield",
  };
})();
