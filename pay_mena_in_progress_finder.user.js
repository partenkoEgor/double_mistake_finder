// ==UserScript==
// @name         pay_mena In Progress Finder
// @namespace    http://tampermonkey.net/
// @version      1.1.2
// @description  Список тикетов в статусе In progress: кто последним работал с тикетом (Admin username, для pay_mena_* — ФИО и должность), Inside comment, даты; Excel с листами Waiting for / pay_mena / pay_mena_antifraud / pay_support_mena / pay_cm_mena / Остальные
// @match        *://th-managment.com/*
// @match        *://*.th-managment.com/*
// @match        *://webmanegment.com/*
// @match        *://*.webmanegment.com/*
// @require      https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js
// @grant        GM_addStyle
// @run-at       document-idle
// @homepageURL  https://github.com/partenkoEgor/double_mistake_finder
// @updateURL    https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_in_progress_finder.user.js
// @downloadURL  https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_in_progress_finder.user.js
// ==/UserScript==
(function(){'use strict';

// ════════════════════════════════════════════════════
// СПРАВОЧНИК pay_mena
// ════════════════════════════════════════════════════
// Справочник pay_mena_<N>: [логин, ФИО, должность, статус]. Статус пустой — работает;
// «переведен» / «не работает» — сотрудник больше не в отделе. Чтобы добавить или поправить человека — меняйте строку и поднимайте @version.
var PAY_MENA_STAFF = {
  1:["AbishevaF","","","переведен"],
  2:["AlkasemR_web","","","не работает"],
  3:["arakcheeva.k","","","не работает"],
  4:["BadalyanD","","","не работает"],
  5:["bagdasaryan.m","","","переведен"],
  6:["BelkhadiA","","","не работает"],
  7:["BellogelifiA","","","не работает"],
  8:["BrevnovV","","","переведен"],
  9:["BuakelT","","","переведен"],
  10:["DondukovSh","","","не работает"],
  11:["drama.kh","","","не работает"],
  12:["EleanorM","","","не работает"],
  13:["fazilova.g","","","переведен"],
  14:["IorinaV","","","не работает"],
  15:["KhubievaZ","","","переведен"],
  16:["KryzhanovskiyA","","","не работает"],
  17:["LubnevskiyK","","","переведен"],
  18:["LyashkovA","","","переведен"],
  19:["MaksarovTs","","","не работает"],
  20:["MolchanovaA","","",""],
  21:["NazarovaE","","","переведен"],
  22:["paley.e","","","переведен"],
  23:["PivovarovV","","","переведен"],
  24:["RagulinaV","","",""],
  25:["RidaM","","","переведен"],
  26:["RomashovV","","",""],
  27:["RubailoE","","",""],
  28:["SaruevA","","","не работает"],
  29:["ShpinkovAl","","","переведен"],
  30:["sviridova.ka","","","переведен"],
  31:["syrygin.a","","","переведен"],
  32:["Tushev.K","","","не работает"],
  33:["vazhin.s","","","переведен"],
  34:["volchkovi","","","не работает"],
  35:["VoloshchenkoG","","","не работает"],
  36:["yanalN","","","переведен"],
  37:["ProhorovO","","","переведен"],
  38:["ShokhinaV","","","не работает"],
  39:["krasilnikova.an","","","не работает"],
  40:["sokolov.da","","","переведен"],
  41:["chernushevich.e","","","не работает"],
  42:["rigel.a","","","не работает"],
  43:["pavlichenko.d","","","не работает"],
  44:["kanevskaya.a","","","переведен"],
  45:["yavtushenko.t","","","не работает"],
  46:["kvashin.a","","","переведен"],
  47:["grishin.d","","","не работает"],
  48:["laptev.a","","","переведен"],
  49:["zakharevich.e","","","не работает"],
  50:["chernyy.l","","","не работает"],
  51:["puriga.s","","","переведен"],
  52:["fedoseenko.v","","","не работает"],
  53:["chernikova.g","","",""],
  54:["schukina.zh","","","переведен"],
  55:["gurazdin.n","","","переведен"],
  56:["zhakypov.a","","","не работает"],
  57:["seydirakhym.zh","","","не работает"],
  58:["zhubatkanova.s","","","переведен"],
  59:["parshintsev.n","","","не работает"],
  60:["kim.rob","","","переведен"],
  61:["akhmetov.n","","","переведен"],
  62:["simbek.m","","","не работает"],
  63:["zhanat.m","","",""],
  64:["abeeva.i","","","не работает"],
  65:["attakurov.r","","","не работает"],
  66:["baydiken.e","","","не работает"],
  67:["radnaev.zh","","","не работает"],
  68:["prikhodko.e","","","переведен"],
  69:["tazhybay.e","","","не работает"],
  70:["aytbaev.i","","","переведен"],
  71:["tsoy.vya","","","переведен"],
  72:["nabieva.f","","","не работает"],
  73:["tazhibaeva.e","","","не работает"],
  74:["bekmarat.e","","","не работает"],
  75:["studenin.r","","","не работает"],
  76:["esdaulet.e","","","не работает"],
  77:["kayratuly.m","","","не работает"],
  78:["zinovev.vl","","","не работает"],
  79:["karsakova.d","","","переведен"],
  80:["alimkan.d","","","переведен"],
  81:["burankulov.n","","","не работает"],
  82:["samsonov.e","","","не работает"],
  83:["pavlova.va","","","не работает"],
  84:["nurmanuly.e","","","не работает"],
  85:["nurtaza.a","","","не работает"],
  86:["yemenbayev.y","","","не работает"],
  87:["larin.al","","","не работает"],
  88:["kostyunin.m","","","переведен"],
  89:["mykyshev.d","","",""],
  90:["berik.t","Толеби Берик","Quality Control Team (Team A, MAR)",""],
  91:["pazylova.a","","","не работает"],
  92:["bishembaev.b","","","переведен"],
  93:["orlova.eka","","","не работает"],
  94:["lyalyulin.b","","","не работает"],
  95:["sizova.e","","","переведен"],
  96:["kasyanov.s","","","переведен"],
  97:["bobrakov.k","","","переведен"],
  98:["mikhaylov.ni","","","не работает"],
  99:["nazarova.ek","","","переведен"],
  100:["savin.a","","","не работает"],
  101:["galinskiy.a","","","не работает"],
  102:["mokhov.a","","","переведен"],
  103:["bukatin.a","","","не работает"],
  104:["suchkov.a","","",""],
  105:["belkina.v","","","не работает"],
  106:["shaymardanov.m","Шаймарданов Мадияр","L2 PS Team Lead Monitoring",""],
  107:["erzhanuly.a","","","не работает"],
  108:["tomskiy.n","","","не работает"],
  109:["batyrkhan.i","","","переведен"],
  110:["aytbatyr.a","Айтбатыр Айжан","Quality Control Team (Team B, BT)",""],
  111:["badagulov.i","","","переведен"],
  112:["kazaryan.a","","",""],
  113:["levkin.d","","","не работает"],
  114:["karachev.k","","","переведен"],
  115:["kanatkali.a","","","не работает"],
  116:["kadirov.m","Кодиров Марлен","T&A Specialist Content & Automation",""],
  117:["kremleva.e","","","переведен"],
  118:["sachko.e","","","не работает"],
  119:["zinovev.a","","","не работает"],
  120:["ushakov.a","","",""],
  121:["sorokin.de","","",""],
  122:["aytzhan.a","Азимхан Айтжан","T&A Specialist Content & Automation",""],
  123:["popov.vy","","","переведен"],
  124:["bannikova.d","","","переведен"],
  125:["grishin.da","","","не работает"],
  126:["kuntasov.d","","","не работает"],
  127:["simanov.o","","","переведен"],
  128:["fedorov.dm","","",""],
  129:["kostyaev.k","","","переведен"],
  130:["ivanov.vik","","",""],
  131:["krytkina.p","","",""],
  132:["shafigullin.a","","","не работает"],
  133:["lazarevich.b","","","не работает"],
  134:["kuzyanina.yu","","","не работает"],
  135:["nosova.p","Носова Полина","L2 PS Coordinator (Team A)",""],
  136:["sevastyanov.s","","","переведен"],
  137:["kryuchkov.a","","","переведен"],
  138:["bakhitov.n","","",""],
  139:["akhmetvalieva.a","","","переведен"],
  140:["vdovichenko.e","","","не работает"],
  141:["darvakulov.d","Дарвакулов Дильмурат","Monitoring Specialist",""],
  142:["shuliko.e","","","не работает"],
  143:["prnazar.d","","",""],
  144:["berlenbekov.t","","",""],
  145:["malikov.d","","","не работает"],
  146:["vladislava.f","","","не работает"],
  147:["pridius.p","","","не работает"],
  148:["yanovskiy.p","","","переведен"],
  149:["tolepbergen.d","","","не работает"],
  150:["nugmanov.sh","","","не работает"],
  151:["grachev.al","","",""],
  152:["serikbay.m","","","не работает"],
  153:["abdykhalyk.m","","","переведен"],
  154:["pervov.i","","","не работает"],
  155:["kazantsev.l","","","переведен"],
  156:["shilkov.v","","",""],
  157:["kapuschak.d","","","не работает"],
  158:["tleumbetov.zh","","","не работает"],
  159:["shlyaptsev.v","Шляпцев Владислав","L2 PS Group Lead (Team A)",""],
  160:["ogneva.a","","",""],
  161:["moryakov.al","Моряков Александр","Senior L2 PS Quality Control Specialist",""],
  162:["arkhipov.i","","","не работает"],
  163:["galimov.r","","","не работает"],
  164:["lebedeva.n","","","не работает"],
  165:["dzhabarat.m","","","не работает"],
  166:["klimenko.t","","","не работает"],
  167:["yudanova.a","","","переведен"],
  168:["bader.r","","",""],
  169:["bader.r_web","","",""],
  170:["kutasov.v","","",""],
  171:["krasnov.an","","",""],
  172:["shilobanov.a","","",""],
  173:["ibragimova.k","","","не работает"],
  174:["akimova.v","","",""],
  175:["magomedov.m","","","не работает"],
  176:["borodina.da","Бородина Дарья","L2 PS Supervisor (Team A)",""],
  177:["saylaubek.a","","","не работает"],
  178:["snegirev.v","Снегирев Вячеслав","Quality Control Team (Team A, MAR)",""],
  179:["ulyanina.ta","Ульянина Татьяна","T&A Specialist Group Multispecialist",""],
  180:["udovenko.a","","","не работает"],
  181:["sikha.b","","",""],
  182:["askarbekov.d","","","не работает"],
  183:["minakov.s","Минаков Станислав","Team Lead L2 PS Quality Control",""],
  184:["chugunkova.u","Чугункова Ульяна","Quality Control Team (Team B, BT)",""],
  185:["ilyas.a","","",""],
  186:["bagaeva.e","Багаева Екатерина","Quality Control Team (Team A, MT)",""],
  187:["bayandarov.d","","","переведен"],
  188:["nuguman.a","","","не работает"],
  189:["serikzhanov.e","Серикжанов Ермек","L2 PS T&A Senior Specialist Group A",""],
  190:["samokhin.a","","",""],
  191:["ryzhkov.i","","","не работает"],
  192:["chingin.d","","",""],
  193:["tarasov.v","Тарасов Вячеслав","L2 PS Group Lead (Team B)",""],
  194:["vorozheykin.a","","","не работает"],
  195:["sharygin.d","","","переведен"],
  196:["peshikhin.a","Пешихин Алексей","L2 PS Supervisor (Team A)",""],
  197:["sidelnikov.n","","","не работает"],
  198:["ovchinnikov.e","","","не работает"],
  199:["trudnikov.d","","",""],
  200:["chagay.a","","",""],
  201:["ilyasov.d","Ильясов Димаш","Monitoring Specialist",""],
  202:["potapov.g","","","не работает"],
  203:["shagibekova.a","","","переведен"],
  204:["kalyakina.p","","",""],
  205:["orlova.an","","",""],
  206:["koschavtsev.f","Кощавцев Федор","T&A Specialist Content & Automation",""],
  207:["russkikh.l","","","переведен"],
  208:["SpirinaN","","","переведен"],
  209:["nikitin.il","","","не работает"],
  210:["omelchenko.iv","Омельченко Иван","L2 PS T&A Group A Lead",""],
  211:["galiullin.d","","","не работает"],
  212:["aldabergen.m","","","не работает"],
  213:["zakirova.n","","","не работает"],
  214:["isakhmet.e","","","не работает"],
  215:["bardin.v","","","не работает"],
  216:["golofaev.i","","","не работает"],
  217:["AisheM","","","переведен"],
  218:["abodiab.a","","","переведен"],
  219:["kumarov.a","Кумаров Ахмат","T&A Specialist Content & Automation",""],
  220:["sorokin.roma","","","не работает"],
  221:["efimova.a","Ефимова Алина","Quality Control Team (Team A, MT)",""],
  222:["isaeva.yu","","","не работает"],
  223:["selyutina.k","","",""],
  224:["ushakova.a","","","переведен"],
  225:["samuilov.k","","","переведен"],
  226:["syakov.yu","","","не работает"],
  227:["chebotkov.v","","",""],
  228:["sosenko.i","","",""],
  229:["pyatakov.i","","","не работает"],
  230:["dzyuban.e","Дзюбан Егор","L2 PS T&A Senior Specialist Group B",""],
  231:["bakhtin.v","","",""],
  232:["krasnopolin.s","Краснополин Святослав","L2 PS T&A Team Lead",""],
  233:["yurlov.a","","","не работает"],
  234:["fedin.i","","","не работает"],
  235:["nikolich.n","","","не работает"],
  236:["daniil.d","","","не работает"],
  237:["pozdnyakov.da","","","не работает"],
  238:["vertepova.k","","",""],
  239:["khasanova.al","Хасанова Алия","Quality Control Team (Team A, TUR)",""],
  240:["andryukova.a","","","переведен"],
  241:["matsneva.yu","","","переведен"],
  242:["shatrov.k","","","переведен"],
  243:["samsonova.o","","","переведен"],
  244:["kuzmin.k","","",""],
  245:["kitaygorodtsev.i","Китайгородский Игорь","L2 PS T&A Group B Lead",""],
  246:["kukleva.v","Куклева Виктория","L2 PS Supervisor (API) (Team B)",""],
  247:["kutsenko.v","","","не работает"],
  248:["shukurova.m","Шукурова Маргарита","Quality Control Team (Team A, ALG)",""],
  249:["tikhomirova.o","","",""],
  250:["maltsev.i","Мальцев Илья","T&A Specialist Group Multispecialist",""],
  251:["davletshina.d","Давлетшина Диляра","Quality Control Team (Team A, TUR)",""],
  252:["petrov.iva","","",""],
  253:["gereev.n","","",""],
  254:["vozzhennikova.e","","","не работает"],
  255:["kot.s","Кот София","Платежник (Team A, MT5)",""],
  256:["sobolev.n","","",""],
  257:["brusnigin.a","","","не работает"],
  258:["boechko.mi","","","не работает"],
  259:["khusanov.s","","",""],
  260:["berezanskiy.e","","","не работает"],
  261:["zagumennikov.a","Загуменников Антон","Quality Control Team (Team A, ALG)",""],
  262:["kubanychbekov.s","","","не работает"],
  263:["zhukovskiy.g","Жуковский Григорий","T&A Specialist Group Multispecialist",""],
  264:["semenovykh.a","","","переведен"],
  265:["semsha.s","Сетти Семша","T&A Specialist Group Multispecialist",""],
  266:["ashdzhy.o","","","не работает"],
  267:["Semenov.MA","","","переведен"],
  268:["badr.o","Бадр Омар","Quality Control Team (Team A, MT)",""],
  269:["gridin.da","","","не работает"],
  270:["sheganov.a","","","не работает"],
  271:["mazhlisov.i","","","не работает"],
  272:["ismailova.m","Исмайлова Мария","T&A Specialist Education",""],
  273:["dauylbay.i","","","не работает"],
  274:["byuyukkaplama.b","","","не работает"],
  275:["iskakova.r","","","не работает"],
  276:["zolotarev.al","","","не работает"],
  277:["myagkikh.m","","","не работает"],
  278:["kosharin.i","","",""],
  279:["vasinskiy.k","Васинский Кирилл","L2 PS Supervisor (BT) (Team B)",""],
  280:["mukhamedzhanov.t","","","не работает"],
  281:["kanaeva.s","Канаева Самал","Quality Control Team (Team A, EGP)",""],
  282:["kalabin.i","","",""],
  283:["escherkin.m","","",""],
  284:["zhumabek.d","","","не работает"],
  285:["serikov.a","","","не работает"],
  286:["balashov.d","","","не работает"],
  287:["medvedev.vl","","","не работает"],
  288:["saparov.g","","","не работает"],
  289:["li.k","","","не работает"],
  290:["poznyakov.s","","","не работает"],
  291:["fisenko.i","","","не работает"],
  292:["oreshin.f","","","не работает"],
  293:["yakovlev.da","","","не работает"],
  294:["devin.m","","","не работает"],
  295:["bayram.e","Байрам Эсра","Платежник (Team A, TUR-API2)",""],
  296:["kuznetsov.alexan","","","не работает"],
  297:["kalyaganov.n","Каляганов Никита","T&A Specialist Education",""],
  298:["kalbay.zh","","","не работает"],
  299:["sayfulin.r","","","не работает"],
  300:["molodetskiy.m","","","не работает"],
  301:["fadeev.a","","","не работает"],
  302:["zhabbarov.t","","","переведен"],
  303:["demenko.s","Деменко Софья","L2 PS Coordinator (Team A)",""],
  304:["grachev.m","Грачев Матвей","Платежник (Team A, MT4)",""],
  305:["morkovina.i","","",""],
  306:["nefedov.d","","","переведен"],
  307:["boytsov.i","","","не работает"],
  308:["BazanovD","","","переведен"],
  309:["dzhan.m","Бартык Мерт Джан","Quality Control Team (Team A, EGP)",""],
  310:["ozkul.k","Озкул Керем","T&A Specialist Content & Automation",""],
  311:["prokhortsev.a","Прохорцев Александр","Senior L2 PS Quality Control Specialist",""],
  312:["kovalev.ni","","","не работает"],
  313:["vasina.a","Васина Алина","T&A Specialist Education",""],
  314:["khusanova.r","","","не работает"],
  315:["artemenko.d","Артеменко Даниил","Платежник (Team A)","не работает"],
  316:["Bondarev.al","Бондарев Александр","Платежник (Team A, MAR1)",""],
  317:["bondarеnkо.vs","Бондаренко Всеволод","Платежник (Team A, ALG2)",""],
  318:["dolzhikov.a","Должиков Артур","Mena Ecosystem",""],
  319:["shiryaeev.s","Ширяев Сергей","T&A Specialist Content & Automation",""],
  320:["AldumayniM","","","переведен"],
  321:["khassan.s","","","переведен"],
  322:["berg.a","","",""],
  323:["kirienko.m","","","не работает"],
  324:["akmeklafi.ya","","","переведен"],
  325:["abishov.b","","","не работает"],
  326:["pudovkin.ar","","","не работает"],
  327:["dzhaparov.s","Джапаров Санжар","Quality Control Team (Team A, EGP)",""],
  328:["beysaliev.a","","","не работает"],
  329:["puriga.f","","","переведен"],
  330:["gamza.k","Гамза Кирилл","T&A Specialist Education",""],
  331:["korchagin.i","","",""],
  332:["korneva.u","Корнева Ульяна","T&A Specialist Group Multispecialist",""],
  333:["romanova.i","","",""],
  334:["yaparov.ya","","",""],
  335:["morozov.ro","","","не работает"],
  336:["kim.m","Ким Максим","Платежник (Team A, EGP5)",""],
  337:["baybulanova.k","","","не работает"],
  338:["parmenov.i","Парменов Иван","Платежник (Team A, MT1)",""],
  339:["antropov.a","Антропов Алексей","Платежник (Team A, MT3)",""],
  340:["lobasheva.n","","",""],
  341:["bachinina.k","","","не работает"],
  342:["bayzen.zh","","","не работает"],
  343:["argandyk.a","Аргандык Арслан","Платежник (Team A, EGP3)",""],
  344:["shkurin.i","Шкурин Иван","Quality Control Team (Team A, MT)",""],
  345:["rybin.al","","",""],
  346:["grib.a","","","не работает"],
  347:["izbysheva.m","Избышева Мария","L2 PS T&A Senior Specialist Group A",""],
  348:["dyusenbaeva.i","","","не работает"],
  349:["materkin.v","","","не работает"],
  350:["boranbaev.b","","","не работает"],
  351:["myrzakozy.zh","","","не работает"],
  352:["userbaeva.r","Усербаева Рахиля","Платежник (Team A, EGP3)",""],
  353:["kayyrzhan.zh","","","не работает"],
  354:["damazh.s","","","не работает"],
  355:["gostischev.m","Гостищев Михаил","Платежник (Team A, BT-ACC1)",""],
  356:["ebu.a","","","не работает"],
  357:["nasirdinov.s","","","не работает"],
  358:["litvinov.ev","","","не работает"],
  359:["daniyaruly.zh","","","не работает"],
  360:["toyshieva.zh","","","не работает"],
  361:["mukhanbetov.d","","","не работает"],
  362:["tleuzhanov.s","","","не работает"],
  363:["alkeeva.d","","","не работает"],
  364:["kalabin.m","Калабин Марк","Платежник (Team A, MT1)",""],
  365:["franchuk.a","","","не работает"],
  366:["mautova.a","","","не работает"],
  367:["mysin.d","","","не работает"],
  368:["maksimov.an","","","не работает"],
  369:["khrustalev.v","Хрусталев Виталий","L2 PS Coordinator (Team A)",""],
  370:["grigorev.bo","","","не работает"],
  371:["nikolaev.dm","Николаев Дмитрий","Платежник (Team A, MAR3)",""],
  372:["abdipatta.zh","Абдипатта Женисбек","Платежник (Team A, EGP3)",""],
  373:["murat.s","","","не работает"],
  374:["lesbek.n","","","не работает"],
  375:["tursumbekov.b","","","не работает"],
  376:["zhanalyk.d","","","не работает"],
  377:["maurisiu.v","","","не работает"],
  378:["kydyrov.d","","","не работает"],
  379:["gaynetdinov.r","Гайнетдинов Руслан","L2 PS T&A Senior Specialist Group B",""],
  380:["edilbek.s","","","не работает"],
  381:["bazhigaliev.a","","","не работает"],
  382:["zhumagazy.a","","","не работает"],
  383:["aray.a","","","не работает"],
  384:["kabdeshov.t","","","не работает"],
  385:["daulen.b","","","не работает"],
  386:["amangeldieva.a","","","не работает"],
  387:["brylyakov.s","","",""],
  388:["shvedova.n","","","не работает"],
  389:["sidorov.v","Сидоров Владимир","Платежник (Team A, EGP2)",""],
  390:["zotova.v","","",""],
  391:["tursynbekov.t","","","не работает"],
  392:["sulimovskiy.a","","","не работает"],
  393:["voznyy.ry","","","не работает"],
  394:["ivanov.ivani","","","не работает"],
  395:["ismukhambetov.t","","","не работает"],
  396:["shelkunov.p","Шелкунов Павел","Платежник (Team A, MT3)",""],
  397:["zhumageldy.a","","","не работает"],
  398:["arystanbekova.m","","",""],
  399:["gavrilenko.l","","","не работает"],
  400:["ermekbay.r","","","не работает"],
  401:["ospan.a","","","не работает"],
  402:["epifanova.a","","","не работает"],
  403:["ivanova.mar","Иванова Мария","Quality Control Team (Team A, EGP)",""],
  404:["sherstyuk.a","","","не работает"],
  405:["druzyaka.p","","","не работает"],
  406:["uskembaev.zh","","","не работает"],
  407:["omirzak.i","","","не работает"],
  408:["kasymov.t","","","не работает"],
  409:["sidorskaya.a","","","не работает"],
  410:["kogay.e","Когай Екатерина","T&A Specialist Group Multispecialist",""],
  411:["prokhorova.an","","","не работает"],
  412:["mamyrbaev.a","","","не работает"],
  413:["stolyarov.k","","","не работает"],
  414:["kim.b","","","не работает"],
  415:["khalibaeva.l","","","не работает"],
  416:["artamoshkin.s","","",""],
  417:["ershov.o","","","не работает"],
  418:["kim.s","","","не работает"],
  419:["neldner.i","","","не работает"],
  420:["tubaberganov.ch","","",""],
  421:["makhurov.r","","","не работает"],
  422:["rakhmillakyzy.a","","","не работает"],
  423:["baydildin.e","","","не работает"],
  424:["atamanov.n","Атаманов Николай","Платежник (Team A, MAR3)",""],
  425:["shevaldin.e","","","не работает"],
  426:["abdelkhamid.a","","",""],
  427:["umargaliev.i","","","не работает"],
  428:["umarov.e","","","не работает"],
  429:["savostenko.d","Савостенко Денис","Mena Ecosystem",""],
  430:["malashenko.g","Малашенко Герман","Платежник (Team A, MT1)",""],
  431:["lytnev.s","","",""],
  432:["erkesh.zh","Ергеш Жансая","Платежник (Team A, EGP3)",""],
  433:["nedilko.a","Недилько Александра","Quality Control Team (Team B, API)",""],
  434:["berlenbekov.ta","","","не работает"],
  435:["mavlyutov.d","Мавлютов Данила","Платежник (Team A, MT5)",""],
  436:["polyanichev.m","Поляничев Михаил","Quality Control Team (Team B, API)",""],
  437:["akchin.m","","","не работает"],
  438:["polovinkin.s","","","не работает"],
  439:["chekushkin.i","","","не работает"],
  440:["erbolat.b","","","не работает"],
  441:["pitaev.a","Питаев Анатолий","L2 PS Coordinator (Team B)",""],
  442:["partenko.e","Партенко Егор","Monitoring Specialist",""],
  443:["syrymov.i","","","не работает"],
  444:["bespalova.m","","","переведен"],
  445:["moldabek.m","","","не работает"],
  446:["chen.a","Чен Афанасий","Платежник (Team A, TUR-API1)",""],
  447:["efremova.v","","","не работает"],
  448:["goliney.b","Голиней Богдан","L2 PS Coordinator (Team B)",""],
  449:["kustova.e","Кустова Елизавета","Платежник (Team A, MT5)",""],
  450:["korolev.d","Королев Дмитрий","L2 PS Coordinator (Team A)",""],
  451:["gabdullinov.r","","",""],
  452:["andasov.n","","","не работает"],
  453:["omarkan.a","","","не работает"],
  454:["ponomarenko.e","Пономаренко Елизавета","Платежник (Team A, ALG2)",""],
  455:["shbani.a","","","переведен"],
  456:["aburshi.a","","","переведен"],
  457:["aleksakhin.k","Алексахин Константин","Оператор (Team B, OAZIS AZ+SO API/PSP)",""],
  458:["vechkanov.a","Вечканов Александр","Платежник (Team A, MT4)",""],
  459:["baykanov.i","Байканов Ильдар","Платежник (Team A, MRU1)",""],
  460:["potapova.o","","","переведен"],
  461:["bondarenko.t","","","переведен"],
  462:["ilesov.sh","","","не работает"],
  463:["magauiyanov.a","","","не работает"],
  464:["azimkhan.b","","","не работает"],
  465:["sovetov.a","","","не работает"],
  466:["syrymbet.g","","","не работает"],
  467:["dukenbay.a","","","не работает"],
  468:["kushekov.a","","",""],
  469:["zhunusova.l","","","не работает"],
  470:["dobrova.n","Доброва Надежда","Оператор (Team B, KORGI KG+IR API/PSP)",""],
  471:["imamutdinov.g","Имамутдинов Глеб","Оператор (Team B, KORGI KG+IR API/PSP)",""],
  472:["akzhali.i","","","не работает"],
  473:["fomicheva.ar","","","не работает"],
  474:["charyev.m","","","не работает"],
  475:["kalym.a","","","не работает"],
  476:["tkachenko.na","Ткаченко Наталья","Monitoring Specialist",""],
  477:["sokolova.al","Соколова Алена","Платежник (Team A, MT3)",""],
  478:["yyldyz.a","","","не работает"],
  479:["serikov.d","","","не работает"],
  480:["khon.k","","","не работает"],
  481:["toktasyn.d","","","не работает"],
  482:["zhakenov.o","","","не работает"],
  483:["dani.s","","","не работает"],
  484:["zolotarev.n","","","не работает"],
  485:["daulenbaev.a","","","не работает"],
  486:["babak.v","Бабак Виктория","Платежник (Team A, MT4)",""],
  487:["kolosov.s","Колосов Станислав","Платежник (Team A, MAR1)",""],
  488:["nikolaeva.ekat","Николаева Екатерина","Платежник (Team A, MT1)",""],
  489:["kyzaybaev.s","","","не работает"],
  490:["shigapova.m","Шигапова Милена","Платежник (Team A, TUR-API1)",""],
  491:["chuchula.m","","","не работает"],
  492:["mamaeva.a","","","не работает"],
  493:["slonova.a","","",""],
  494:["ganevskiy.s","Ганевский Святослав","Платежник (Team A, EGP4)",""],
  495:["kostyukhin.a","Костюхин Алексей","Оператор (Team B, MONSTA API/PSP)",""],
  496:["magdinov.a","Магдинов Алмаз","T&A Specialist Group Multispecialist",""],
  497:["adilkhan.i","","","не работает"],
  498:["nurzhanov.a","","","не работает"],
  499:["syrlybay.s","","","не работает"],
  500:["sarsembaev.n","","","не работает"],
  501:["nerezov.v","","","не работает"],
  502:["galimzhanov.a","","","не работает"],
  503:["tumarbaev.a","","","не работает"],
  504:["linskiy.v","","","не работает"],
  505:["mankovskiy.f","Маньковский Федор","Оператор (Team B, TR API/PSP #2)",""],
  506:["voronin.dm","","","не работает"],
  507:["tukhvatullin.a","Тухватуллин Азат","Платежник (Team A, MT3)",""],
  508:["kovalev.iv","","","не работает"],
  509:["malikova.e","","",""],
  510:["esimova.a","","","не работает"],
  511:["ushakov.ar","Ушаков Артур","Оператор (Team B, MONSTA API/PSP)","переведен"],
  512:["zholmukhamedov.t","","","не работает"],
  513:["belov.f","","","не работает"],
  514:["sagambaev.t","","","не работает"],
  515:["nuryy.r","","","не работает"],
  516:["platonov.ki","Платонов Кирилл","Оператор (Team B, MONSTA API/PSP)",""],
  517:["druzhinin.an","","","не работает"],
  518:["kozhakhmetov.d","","","не работает"],
  519:["omarov.n","","","не работает"],
  520:["vilovnikov.i","","","не работает"],
  521:["hayrullin.k","","","не работает"],
  522:["karimov.i","","","не работает"],
  523:["safiullina.d","","","не работает"],
  524:["makhatzhan.b","","","не работает"],
  525:["matveeva.ana","Матева Анастасия","Платежник (Team A, ALG1)",""],
  526:["abilkasymov.r","","","не работает"],
  527:["davidov.k","","","не работает"],
  528:["didenko.al","","","не работает"],
  529:["krasyuk.n","Красюк Никита","Оператор (Team B, TR API/PSP #2)",""],
  530:["petu.i","","",""],
  531:["lubyagin.a","","","не работает"],
  532:["berezutskiy.g","","","не работает"],
  533:["larukov.d","Ларуков Давид","Оператор (Team B, KORGI KG+IR API/PSP)",""],
  534:["ustinov.da","","",""],
  535:["lezhnev.m","Лежнев Макар","Оператор (Team B, MONSTA API/PSP)",""],
  536:["suvorov.a","","","не работает"],
  537:["ivanenko.o","","","не работает"],
  538:["chernoenko.v","","","не работает"],
  539:["polutskaya.e","","","не работает"],
  540:["alishev.d","","","не работает"],
  541:["sultanbek.b","","","не работает"],
  542:["bagautdinova.d","","","не работает"],
  543:["vasilev.ma","Васильев Максим","Оператор (Team B, KORGI KG+IR API/PSP)",""],
  544:["shestakov.al","Шестаков Александр","Оператор (Team B, TR API/PSP #5)",""],
  545:["dmitriev.n","Дмитриев Никита","Оператор (Team B, TR API/PSP #5)",""],
  546:["solodiankin.n","","","не работает"],
  547:["zmitryakov.p","","","не работает"],
  548:["eshen.d","","","не работает"],
  549:["kesvani.a","","","переведен"],
  550:["BaluevaE","","","переведен"],
  551:["PetrovskayaF","","","переведен"],
  552:["marushevskiy.d","Марушевский Дмитрий","Платежник (Team A, MAR1)",""],
  553:["davydov.an","Давыдов Андрей","Платежник (Team A, MAR3)",""],
  554:["noskova.l","","","переведен"],
  555:["bondarev.d","","","переведен"],
  556:["ivanov.gr","","","переведен"],
  557:["gustenkov.m","","","переведен"],
  558:["pankratev.k","","","переведен"],
  559:["isaev.ni","","","переведен"],
  560:["gerasimova.da","","","переведен"],
  561:["elafghani.a","","","переведен"],
  562:["vargas.f","","","переведен"],
  563:["ZakrevskayaA","","","переведен"],
  564:["brichkovskaya.d","","",""],
  565:["GubaE","","","переведен"],
  566:["alkzhk.s","","","переведен"],
  567:["zhaafar.i","","","переведен"],
  568:["rrisso.r","","","переведен"],
  569:["mokhamad.zh","","","переведен"],
  570:["konyukhova.k","","","переведен"],
  571:["aryutaa.mu","","","переведен"],
  572:["khatzuk.m","","","переведен"],
  573:["fedoreev.s","","","переведен"],
  574:["bazyleva.t","","","переведен"],
  575:["takha.a","","","переведен"],
  576:["Fakhreeva","","","переведен"],
  577:["boronaev.g","","","переведен"],
  578:["kosilov.e","","","переведен"],
  579:["khayrutdinova.i","","","переведен"],
  580:["ivaschenko.e","","","переведен"],
  581:["shakmaev.i","","",""],
  582:["nespanov.n","","","переведен"],
  583:["karayan.v","","",""],
  584:["gorin.m","","","переведен"],
  585:["vaseneva.a","","","переведен"],
  586:["sidorov.g","","","переведен"],
  587:["stafeeva.k","","","переведен"],
  588:["zavada.d","","",""],
  589:["amanova.s","","",""],
  590:["aleksandrova.s","","",""],
  591:["FedorovaA","","",""],
  592:["otaryan.n","","","переведен"],
  593:["spesivtseva.a","Спесивцева Арина","Оператор (Team B, OAZIS AZ+SO API/PSP)",""],
  594:["rimanov.i","Риманов Иван","Платежник (Team A, MAR2)",""],
  595:["likhovid.m","Лиховид Максим","Платежник (Team A, MAR2)",""],
  596:["davletshina.a","","","не работает"],
  597:["yarmukhametova.l","Ярмухаметова Лиана","Платежник (Team A, MAR2)",""],
  598:["ashirova.k","","","не работает"],
  599:["Murtazaeva.S","","","не работает"],
  600:["gureva.l","","","не работает"],
  601:["matruk.s","Матрук Сергей","Платежник (Team A, BT-ACC1)",""],
  602:["lolaev.g","Лолаев Георгий","Платежник (Team A, BT-ACC1)",""],
  603:["kulikov.v","","","переведен"],
  604:["benkhassin.s","","","переведен"],
  605:["sebaa.m","","","переведен"],
  606:["akhmad.kh","","","переведен"],
  607:["alsabkh.m","","","переведен"],
  608:["MikhaylovaEk","","","переведен"],
  609:["danilov.m","","","переведен"],
  610:["ViktorovaE","","","переведен"],
  611:["ostryaninR_web","","","переведен"],
  612:["PleshakovV","","","переведен"],
  613:["AChizhevich","","","переведен"],
  614:["sinelnikova.s","Синельникова Софья","Оператор (Team B, SMP → Revision needed (M))",""],
  615:["baev.g","","","переведен"],
  616:["vorobeva.el","","","не работает"],
  617:["petruk.d","Петрук Дмитрий","Платежник (Team A, TUR-API3)",""],
  618:["tarasov.i","Тарасов Илья","Платежник (Team A, ALG1)",""],
  619:["shulkevich.a","","","не работает"],
  620:["lebedeva.e","Лебедева Елизавета","Платежник (Team A, EGP2)",""],
  621:["gilmutdinov.i","Гильмутдинов Искандер","Платежник (Team A, ALG2)",""],
  622:["glazkov.e","","","не работает"],
  623:["lepikhin.d","","","переведен"],
  624:["akaeva.a","","","не работает"],
  625:["volkov.dan","Волков Данила","Платежник (Team A, EGP2)",""],
  626:["kirillov.al","Кириллов Александр","Платежник (Team A, ALG1)",""],
  627:["danilov.iv","Данилов Иван","Платежник (Team A, TUR-API3)",""],
  628:["panasenkov.a","","","не работает"],
  629:["tamashauskas.a","","","не работает"],
  630:["loktyazhnov.a","","","не работает"],
  631:["gorkh.e","Горх Эмиль","Платежник (Team A)","не работает"],
  632:["atabaev.a","","","не работает"],
  633:["kortukova.i","","","не работает"],
  634:["shanina.i","","","не работает"],
  635:["koreshkov.e","","","не работает"],
  636:["kolesnikova.d","","","не работает"],
  637:["egorkin.g","","","не работает"],
  638:["troyan.a","","","не работает"],
  639:["polyakov.k","Поляков Константин","Платежник (Team A, TUR-API3)",""],
  640:["gaptelbarov.e","Гаптелбаров Эмиль","Платежник (Team A, TUR-API2)",""],
  641:["mantashashvili.l","Манташашвили Левани","Платежник (Team A, MT2)",""],
  642:["zamyslaev.m","Замыслаев Максим","Платежник (Team A, ALG1)",""],
  643:["lovtsov.an","","","не работает"],
  644:["semenova.va","","","не работает"],
  645:["altukhov.d","Алтухов Даниель","Оператор (Team B, OAZIS AZ+SO API/PSP)",""],
  646:["mukhametdinov.r","Мухаметдинов Руслан","Оператор (Team B, SMP → Approved)",""],
  647:["gatin.r","","","не работает"],
  648:["gaynullina.e","Гайнуллина Екатерина","Платежник (Team A, MT2)",""],
  649:["parfenchuk.a","","","не работает"],
  650:["khayrutdinov.r","Хайрутдинов Руслан","Платежник (Team A, EGP5)",""],
  651:["evdokimov.i","","","не работает"],
  652:["yatskova.d","Яцкова Дарья","Оператор (Team B, TR API/PSP #5)",""],
  653:["kuchkarova.a","Кучкарова Алена","Оператор (Team B, Received (M) / Received Fraud (M))",""],
  654:["shagabutdinov.m","Шагабутдинов Марсель","Оператор (Team B, OAZIS AZ+SO API/PSP)",""],
  655:["korotkov.d","Коротков Денис","Платежник (Team A, MT2)",""],
  656:["lisitsa.de","Лисица Денис","Платежник (Team A, EGP2)",""],
  657:["oztyurk.e","Озтюрк Эрдем","Платежник (Team A, TUR-API2)",""],
  658:["bogutskaya.a","","","не работает"],
  659:["sobolev.vya","Соболев Вячеслав","Оператор (Team B, TR API/PSP #2)",""],
  660:["galiakhmetov.a","","","не работает"],
  661:["davlyatshin.e","Давлятшин Егор","Платежник (Team A)","не работает"],
  662:["suleymanov.r","","","не работает"],
  663:["silantev.i","Силантьев Илья","Оператор (Team B, SMP → Approved)",""],
  664:["anikina.d","","","не работает"],
  665:["mingazov.a","Мингазов Артур","Оператор (Team B, SMP → Revision needed (M))",""],
  666:["karimova.a","Каримова Азалия","Платежник (Team A, MRU1)",""],
  667:["astakhov.as","","","не работает"],
  668:["kireev.se","Киреев Сергей","Оператор (Team B, SMP → Revision needed (M))",""],
  669:["onufreychuk.n","Онуфрейчук Никита","Оператор (Team B, SMP → Revision needed (M))",""],
  670:["boroday.i","Бородай Иван","Оператор (Team B, TR API/PSP #2)",""],
  671:["miftakhova.a","","","не работает"],
  672:["brayson.m","","",""],
  673:["langraf.v","Ланграф Вероника","Платежник (Team A, MRU1)",""],
  674:["vladimtseva.a","Владимцева Анастасия","Платежник (Team A)","не работает"],
  675:["romanov.t","Романов Тихон","Платежник (Team A, BT-ACC1)",""],
  676:["mordkovich.d","Мордкович Дмитрий","Платежник (Team A, TUR-API3)",""],
  677:["bopkhoeva.t","Бопхоева Танзила","Платежник (Team A, MT5)",""],
  678:["gazizov.a","Газизов Азат","Платежник (Team A)","не работает"],
  679:["matveev.de","Матвеев Денис","Платежник (Team A, MRU1)",""],
  680:["soliev.m","","","не работает"],
  681:["yakubov.ma","Якубов Максад","Оператор (Team B, Основа чатов БТ-ПС)",""],
  682:["kadaev.i","","","не работает"],
  683:["tavkhelidze.t","Тавхелидзе Тимур","Платежник (Team A)","не работает"],
  684:["valiullin.k","","","не работает"],
  685:["yumanov.s","","","не работает"],
  686:["sabitov.e","","","не работает"],
  687:["fatkullova.a","Фаткуллова Амаль","Платежник (Team A, BT-ACC2)",""],
  688:["prokofev.t","","","не работает"],
  689:["bashirov.k","Баширов Камиль","Платежник (Team A, BT-ACC2)",""],
  690:["bakunts.d","","","не работает"],
  691:["larin.s","Ларин Сергей","Платежник (Team A, BT-ACC2)",""],
  692:["gabidullin.r","Габидуллин Рафаэль","Оператор (Team B, TR API/PSP #5)",""],
  693:["telnova.d","","","не работает"],
  694:["gafin.a","Гафин Адель","Оператор (Team B, Основа чатов БТ-ПС)",""],
  695:["khintinskaya.p","Хинтинская Полина","Платежник (Team A, MAR3)",""],
  696:["smirnov.yur","","","не работает"],
  697:["ivanova.ne","","","не работает"],
  698:["smetanin.a","Сметанин Александр","Платежник (Team A, TUR-API2)",""],
  699:["chernyshov.dm","","","не работает"],
  700:["fatykhov.r","","","не работает"],
  701:["isaeva.al","Исаева Алина","Платежник (Team A, BT-ACC2)",""],
  702:["safeeva.d","","","не работает"],
  703:["gaynetdinova.a","Гайнетдинова Арина","Платежник (Team A, EGP4)",""],
  704:["popova.yu","","","не работает"],
  705:["golubeva.k","Голубева Кристина","Оператор (Team B, Received (M) / Received Fraud (M))",""],
  706:["tugushev.r","Тугушев Руслан","Платежник (Team A, MT2)",""],
  707:["gilyazov.r","","","не работает"],
  708:["putilov.d","Путилов Даниил","Оператор (Team B, Основа чатов БТ-ПС)",""],
  709:["sayfullin.z","Сайфуллин Жан","Оператор (Team B, Основа чатов БТ-ПС)",""],
  710:["fazliakhmetov.i","","","не работает"],
  711:["shentyurk.f","","","не работает"],
  712:["karpov.mi","","","не работает"],
  713:["vasileva.mar","Васильева Мария","Оператор (Team B, Received (M) / Received Fraud (M))",""],
  714:["bakharev.ra","","",""],
  715:["mukhortova.d","","",""],
  716:["gorlo.z","","","не работает"],
  717:["berkane.k","","",""],
  718:["soloveva.p","","","не работает"],
  719:["uryupin.e","","","не работает"],
  720:["rizo.r","","","не работает"],
  721:["knyazev.n","","",""],
  722:["frolova.an","","","не работает"],
  723:["farakhutdinova.d","","",""],
  724:["gvozdev.y","","",""],
  725:["olenchuk.p","","","не работает"],
  726:["golovin.d","","",""],
  727:["kolmykov.a","","",""],
  728:["pushin.m","","",""],
  729:["mogilevtseva.n","Могилевцева Наталья","Платежник (Team A, MAR1)",""],
  730:["vernergold.y","","",""],
  731:["nemykh.a","","",""],
  732:["isupova.t","","","не работает"],
  733:["saydullaev.a","","",""],
  734:["belosludtsev.d","","",""],
  735:["dergacheva.a","","",""],
  736:["karskanov.n","","","не работает"],
  737:["yurkov.a","","",""],
  738:["figurov.d","","",""],
  739:["voronin.vla","","","не работает"],
  740:["rusakov.m","","","не работает"],
  741:["baynazarov.r","Байназаров Расиль","Платежник (Team A, TUR-API1)",""],
  742:["kozlov.k","","",""],
  743:["subbotin.n","","","не работает"],
  744:["tyufyakov.t","Тюфяков Тимофей","Платежник (Team A, ALG2)",""],
  745:["grauberg.a","","",""],
  746:["sarapkin.a","","","не работает"],
  747:["velikanov.m","","",""],
  748:["kuznetsov.art","","",""],
  749:["ovchinnikov.k","","",""],
  750:["poshatskiy.v","","","не работает"],
  751:["erenkov.a","","",""],
  752:["gadelyan.t","","",""],
  753:["semenova.k","","",""],
  754:["kreytsberg.i","","",""],
  755:["korchin.e","","","не работает"],
  756:["maksimova.k","","",""],
  757:["gundienkov.f","","",""],
  758:["bondarenko.am","","",""],
  759:["vasinskiy.m","","",""],
  760:["gorokhov.ar","","",""],
  761:["samartsev.a","","",""],
  762:["solovev.ego","","",""],
  763:["eleusizov.a","","",""],
  764:["ochkovskiy.a","","","не работает"],
  765:["sokolinskiy.t","","",""],
  766:["nadein.d","","",""],
  767:["klimova.e","","",""],
  768:["omelyan.a","","","не работает"],
  769:["kappasova.k","","","не работает"],
  770:["pelagey.e","","",""],
  771:["iskusnykh.m","","",""],
  772:["kozlovskaya.e","","",""],
  773:["kul.a","","",""],
  774:["pogrebnoy.e","","",""],
  775:["aymaletdinov.m","","",""],
  776:["sefyaliev.r","","",""],
  777:["islamova.al","","",""],
  778:["demidov.ma","","",""]
};

// ════════════════════════════════════════════════════
// DETECTOR — чистая логика без DOM (тестируется в Node)
// ════════════════════════════════════════════════════
var Detector = (function(){
  function norm(s){
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function parseDate(s){
    var d = new Date(String(s || '').replace(' ', 'T'));
    return isNaN(d.getTime()) ? null : d;
  }
  function str(v){ return v == null ? '' : String(v).trim(); }

  // Ответ /paymentsupporthistory (resp.data) → нормализованные строки, отсортированные по дате.
  // Поля (колонки истории):
  //   nameExternalStatus  "External status"  — Approved (M) / Sent for processing (M) / In progress (M)
  //   nameInternalStatus  "Internal status"  — Customer provided additional info / Awaiting response from PS
  //   commentSupport      "Inside comment"
  //   adminProcessedLogin "Admin username",  adminProcessedName — ФИО
  function normalizeHistory(data){
    var rows = (data || []).map(function(r, idx){
      return {
        idx: idx,
        date: str(r.dateEdit),
        admin: str(r.adminProcessedLogin),
        adminName: str(r.adminProcessedName),
        status: str(r.nameExternalStatus),
        internalStatus: str(r.nameInternalStatus),
        comment: str(r.commentSupport),
        // поля тикета, которые история повторяет в каждой строке (нужны для списка ID)
        userId: str(r.idUser),
        agent: str(r.nameAgent),
        subagent: str(r.nameSubagent),
        department: str(r.nameDepartment),
        ticketType: str(r.requestTypeName)   // "Ticket type", напр. "BT M"
      };
    });
    rows.sort(function(a, b){
      var da = parseDate(a.date), db = parseDate(b.date);
      var diff = (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
      return diff || (a.idx - b.idx);
    });
    // API иногда отдает одну и ту же запись дважды
    var seen = {};
    return rows.filter(function(r){
      var k = r.date + '|' + r.status + '|' + r.internalStatus + '|' + r.admin + '|' + r.comment;
      if(seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  // значение поля тикета из последней строки истории, где оно заполнено
  function lastFilled(rows, key){
    for(var i = rows.length - 1; i >= 0; i--) if(rows[i][key]) return rows[i][key];
    return '';
  }

  // У каждого из 4 типов тикета свой статус In progress (id 2, 13, 97, 240),
  // но названия у всех «In progress» или «In progress (M)».
  function isInProgress(status){
    return /^in progress\b/.test(norm(status));
  }

  // Берём самую свежую строку истории (как «В работе у» в Team Helper) —
  // её Admin username и Inside comment.
  function analyzeInProgress(data){
    var rows = normalizeHistory(data);
    var last = rows.length ? rows[rows.length - 1] : null;
    if(!last) return null;
    // поля тикета — из последней строки, где они заполнены
    function pick(key){ return lastFilled(rows, key); }
    return {
      firstDate: rows[0].date,   // самая ранняя строка истории — запасной вариант даты создания
      isInProgress: isInProgress(last.status),
      status: last.status,
      internalStatus: last.internalStatus,
      date: last.date,
      admin: last.admin,
      adminName: last.adminName,
      comment: last.comment,
      userId: pick('userId'),
      ticketType: pick('ticketType'),
      agent: pick('agent'),
      subagent: pick('subagent'),
      department: pick('department')
    };
  }

  // Лист Excel для тикета In progress:
  //   'waiting'          — в Inside comment есть «waiting for» (регистр не важен), кто бы ни был админ;
  //   'pay_mena' / 'pay_mena_antifraud' / 'pay_support_mena' / 'pay_cm_mena' — по Admin username <префикс>_<номер>;
  //   'other'            — все остальные (в том числе пустой Admin username).
  var IP_GROUPS = [
    {key:'pay_mena',         re:/^pay_mena_\d+$/i},
    {key:'pay_mena_antifraud', re:/^pay_mena_antifraud_\d+$/i},
    {key:'pay_support_mena', re:/^pay_support_mena_\d+$/i},
    {key:'pay_cm_mena',      re:/^pay_cm_mena_\d+$/i}
  ];
  function inProgressGroup(admin, comment){
    if(norm(comment).indexOf('waiting for') !== -1) return 'waiting';
    var login = str(admin);
    for(var i = 0; i < IP_GROUPS.length; i++) if(IP_GROUPS[i].re.test(login)) return IP_GROUPS[i].key;
    return 'other';
  }

  // Расшифровка логина pay_mena_<N> по справочнику:
  //   «Фамилия Имя — Должность», если человек известен;
  //   логин из системы, если работает, но ФИО ещё нет;
  //   «логин — переведен / не работает», если ушёл из отдела;
  //   '' для других логинов и номеров, которых нет в справочнике.
  function staffLabel(admin, staff){
    staff = staff || PAY_MENA_STAFF;
    var m = /^pay_mena_(\d+)$/i.exec(str(admin));
    if(!m) return '';
    var e = staff[Number(m[1])];
    if(!e) return '';
    var login = e[0], name = e[1], pos = e[2], status = e[3];
    var who = name ? name + (pos ? ' — ' + pos : '') : login;
    return status ? who + ' — ' + status : who;
  }

  return {
    norm: norm, normalizeHistory: normalizeHistory, isInProgress: isInProgress,
    analyzeInProgress: analyzeInProgress, inProgressGroup: inProgressGroup,
    staffLabel: staffLabel, PAY_MENA_STAFF: PAY_MENA_STAFF
  };
})();

// Node (тесты): отдаём детектор и не трогаем DOM
if(typeof module !== 'undefined' && module.exports){ module.exports = Detector; return; }

// не запускаться во фреймах и не инжектиться дважды
if(window.top !== window.self) return;
if(window.__pm_ipf_loaded) return;
window.__pm_ipf_loaded = true;

// ════════════════════════════════════════════════════
// КОНФИГ
// ════════════════════════════════════════════════════
var VERSION       = '1.1.2';
var DELAY_MIN     = 200;
var DELAY_MAX     = 600;
var DELAY_STEP    = 50;
var MAX_RETRIES   = 5;
var POLL_INTERVAL = 800;
var POLL_MAX      = 8;
var LIST_RETRIES  = 8;      // повторов страницы списка при сбое/пустом ответе
var LIST_RETRY_BASE_MS = 3000;
var PAGE_WAIT_MS  = 600;
var DEFAULT_THREADS = 3;   // параллельных запросов истории (1–5)

// ════════════════════════════════════════════════════
// STATE
// ════════════════════════════════════════════════════
var state = {
  running:false, source:'', total:0, done:0, skipped:0, currentPage:1,
  processedIds:{}, found:[], startTime:0, _delay:DELAY_MIN, _finishing:false
};
var _listUrl = null, _listPayload = null;
var _keepaliveTimer = null, _speedTimer = null;

// ════════════════════════════════════════════════════
// УТИЛИТЫ
// ════════════════════════════════════════════════════
function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function getHeaders(json){
  var h = {'X-Requested-With':'XMLHttpRequest','Accept':'application/json'};
  h['Content-Type'] = json ? 'application/json' : 'application/x-www-form-urlencoded';
  var csrf = document.head.querySelector('meta[name="csrf-token"]');
  if(csrf) h['X-CSRF-TOKEN'] = csrf.getAttribute('content');
  return h;
}
function adaptDelay(ok){
  if(ok) state._delay = Math.max(DELAY_MIN, state._delay - DELAY_STEP);
  else   state._delay = Math.min(DELAY_MAX, state._delay + DELAY_STEP * 2);
}
function parseIds(text){
  var seen = {}, out = [];
  (String(text || '').match(/\d{5,}/g) || []).forEach(function(id){
    if(!seen[id]){ seen[id] = 1; out.push(id); }
  });
  return out;
}
function startKeepalive(){
  stopKeepalive();
  _keepaliveTimer = setInterval(function(){
    if(!state.running) return;
    fetch('/admin/backoffice', {credentials:'include', method:'GET', cache:'no-store'}).catch(function(){});
  }, 3 * 60 * 1000);
}
function stopKeepalive(){ if(_keepaliveTimer){ clearInterval(_keepaliveTimer); _keepaliveTimer = null; } }

// ════════════════════════════════════════════════════
// INTERCEPTOR — ловим запрос списка после APPLY
// ════════════════════════════════════════════════════
// Тело запроса списка тикетов. Встречаются два вида:
//   Payment Support: {page, perPage, dateFrom, idTicket, externalStatus, ...}
//   Reporter:        {numberPage, dateFrom, ...}
function _isListBody(b){
  return b && typeof b === 'object' && typeof b.dateFrom !== 'undefined' &&
    (typeof b.page !== 'undefined' || typeof b.numberPage !== 'undefined');
}
// Ответ списка: {success, data:[{idTicket,...}], otherData:{hasMore}} или старый {is_polling, data}
function _isListResp(r){
  return r && (typeof r.is_polling !== 'undefined' || (Array.isArray(r.data) && (r.otherData || r.success)));
}
function _pageKey(payload){ return typeof payload.page !== 'undefined' ? 'page' : 'numberPage'; }
function _applyCapture(url, payload){
  if(state.running) return; // наши собственные запросы страниц во время сбора не перехватываем
  _listUrl = url;
  _listPayload = JSON.parse(JSON.stringify(payload));
  console.log('%c[IPF ' + VERSION + '] ✅ Список перехвачен', 'color:#3fa;font-weight:bold');
  updateApplyState();
}
(function(){
  var _open = XMLHttpRequest.prototype.open;
  var _send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function(m, u){ this._ipf_m = m; this._ipf_u = u; return _open.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function(body){
    var self = this;
    if(this._ipf_m === 'POST' && body){
      try{
        var p = typeof body === 'string' ? JSON.parse(body) : body;
        if(_isListBody(p)){
          self.addEventListener('load', function(){
            try{
              var r = JSON.parse(self.responseText);
              if(_isListResp(r)) _applyCapture(self.responseURL || self._ipf_u, p);
            }catch(e){}
          });
        }
      }catch(e){}
    }
    return _send.apply(this, arguments);
  };
})();
(function(){
  var _orig = window.fetch;
  window.fetch = function(url, opts){
    var res = _orig.apply(this, arguments);
    if(opts && opts.method === 'POST' && opts.body){
      try{
        var p = typeof opts.body === 'string' ? JSON.parse(opts.body) : opts.body;
        if(_isListBody(p)){
          res.then(function(r){
            r.clone().json().then(function(d){
              if(_isListResp(d)) _applyCapture(r.url || (typeof url === 'string' ? url : ''), p);
            }).catch(function(){});
          }).catch(function(){});
        }
      }catch(e){}
    }
    return res;
  };
})();

// ════════════════════════════════════════════════════
// CSS
// ════════════════════════════════════════════════════
GM_addStyle(`
/* Кнопка-«таблетка» как у Bulk Approve BETA; левый нижний угол, над кнопкой Double Mistakes */
#ipf-fab{position:fixed;left:16px;bottom:132px;z-index:2147483647;display:flex;align-items:center;gap:7px;padding:8px 14px;border-radius:999px;background:rgba(12,18,35,.9);border:1px solid rgba(90,170,255,.5);color:#9cc9ff;font:600 13px system-ui,Arial,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.25);user-select:none;}
#ipf-fab .dot{width:7px;height:7px;border-radius:50%;background:#5aa9ff;}
#ipf-fab.running .dot{animation:ipfpulse 1.2s ease-in-out infinite;}
@keyframes ipfpulse{0%,100%{opacity:1;}50%{opacity:.3;}}
#ipf-wrap{position:fixed;inset:0;z-index:2147483646;background:rgba(4,8,18,.6);display:none;align-items:center;justify-content:center;}
#ipf-wrap.open{display:flex;}
#ipf-panel{zoom:var(--ipf-z,1);width:calc(92vw / var(--ipf-z,1));max-width:860px;max-height:calc(88vh / var(--ipf-z,1));background:rgba(12,18,32,.96);border:1px solid rgba(90,170,255,.4);border-radius:16px;display:flex;flex-direction:column;overflow:hidden;font:13px Arial,sans-serif;color:#e8f0ff;box-shadow:0 24px 64px rgba(0,0,0,.7);}
#ipf-hdr{display:flex;align-items:center;gap:10px;padding:12px 18px;border-bottom:1px solid rgba(90,170,255,.3);}
#ipf-hdr .t{font-weight:800;color:#9cc9ff;}
#ipf-hdr .v{font-size:10px;color:#5a7fa0;border:1px solid rgba(90,170,255,.3);border-radius:4px;padding:1px 6px;}
.ipf-zoom{margin-left:auto;display:flex;align-items:center;gap:4px;}
.ipf-zoom button{width:24px;height:24px;border-radius:6px;border:1px solid rgba(90,170,255,.4);background:rgba(90,170,255,.12);color:#cfe4ff;font:700 14px Arial,sans-serif;cursor:pointer;line-height:1;padding:0;}
.ipf-zoom span{min-width:42px;text-align:center;font-size:11px;color:rgba(200,220,255,.7);cursor:pointer;}
#ipf-close{background:none;border:none;color:rgba(255,255,255,.4);font-size:18px;cursor:pointer;}
#ipf-body{display:flex;gap:16px;padding:16px 18px;overflow:hidden;flex:1;min-height:0;}
#ipf-side{width:280px;flex-shrink:0;display:flex;flex-direction:column;gap:10px;}
#ipf-main{flex:1;display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;}
.ipf-sec{font-size:9px;font-weight:700;color:#5a7fa0;text-transform:uppercase;letter-spacing:.7px;}
.ipf-field{border-radius:8px;padding:8px 10px;font-size:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);}
.ipf-field.ok{border-color:rgba(63,250,130,.4);color:#5fd876;background:rgba(63,250,130,.07);}
.ipf-field.warn{border-color:rgba(240,165,0,.35);color:#f0a500;background:rgba(240,165,0,.06);}
#ipf-ids{width:100%;box-sizing:border-box;height:110px;resize:vertical;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#e0ecff;font:12px monospace;outline:none;}
.ipf-btn{width:100%;padding:9px;border-radius:8px;border:1px solid rgba(90,170,255,.6);background:rgba(90,170,255,.18);color:#cfe4ff;font:800 12px Arial,sans-serif;cursor:pointer;}
.ipf-btn:disabled{opacity:.35;cursor:not-allowed;}
#ipf-stop{display:none;border-color:rgba(250,80,80,.4);background:rgba(250,80,80,.08);color:#f06060;}
.ipf-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;}
.ipf-metric{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:9px;padding:8px 4px;text-align:center;}
.ipf-metric .val{font-size:20px;font-weight:800;color:#fff;}
.ipf-metric .lbl{font-size:8px;color:rgba(180,210,255,.45);text-transform:uppercase;letter-spacing:.6px;margin-top:3px;}
#ipf-found{flex:1;overflow-y:auto;min-height:120px;}
.ipf-item{padding:6px 9px;margin-bottom:4px;border-radius:7px;background:rgba(90,170,255,.08);border:1px solid rgba(90,170,255,.25);font-size:11px;}
.ipf-item b{color:#9cc9ff;}
.ipf-item .sub{color:rgba(200,220,255,.5);margin-top:2px;}
#ipf-pb-wrap{height:3px;background:rgba(255,255,255,.06);border-radius:2px;overflow:hidden;}
#ipf-pb{height:100%;width:0;background:linear-gradient(90deg,#3a6fa0,#7fbaff);transition:width .3s;}
#ipf-status{font-size:11px;color:rgba(180,210,255,.6);min-height:16px;}
#ipf-toast{zoom:var(--ipf-z,1);position:fixed;bottom:180px;left:16px;z-index:2147483647;padding:12px 18px;border-radius:12px;color:#e0ecff;font:600 12px Arial,sans-serif;max-width:340px;box-shadow:0 8px 24px rgba(0,0,0,.5);pointer-events:none;}
`);

// ════════════════════════════════════════════════════
// HTML
// ════════════════════════════════════════════════════
var fab = document.createElement('button');
fab.id = 'ipf-fab';
fab.title = 'Alt+I — открыть/закрыть';
fab.innerHTML = '<span class="dot"></span><span>In Progress</span>';
document.body.appendChild(fab);

var wrap = document.createElement('div');
wrap.id = 'ipf-wrap';
wrap.innerHTML =
  '<div id="ipf-panel">' +
    '<div id="ipf-hdr"><span class="t">⏳ In Progress Finder</span><span class="v">' + VERSION + '</span><div class="ipf-zoom" title="Масштаб окна (клик по % — сброс)"><button id="ipf-zoom-out">−</button><span id="ipf-zoom-val">100%</span><button id="ipf-zoom-in">+</button></div><button id="ipf-close">✕</button></div>' +
    '<div id="ipf-body">' +
      '<div id="ipf-side">' +
        '<div class="ipf-sec">Вариант 1 — список из фильтра</div>' +
        '<div class="ipf-field warn" id="ipf-apply">⚠ Нажми APPLY в фильтре — перехвачу список</div>' +
        '<button class="ipf-btn" id="ipf-run-apply" disabled>▶ In progress по APPLY</button>' +
        '<div class="ipf-sec" style="margin-top:6px">Вариант 2 — свои ID тикетов</div>' +
        '<textarea id="ipf-ids" placeholder="23739196863&#10;23739196864&#10;… (любой разделитель)"></textarea>' +
        '<button class="ipf-btn" id="ipf-run-ids">▶ In progress по списку</button>' +
        '<button class="ipf-btn" id="ipf-stop">⏹ Стоп — экспорт</button>' +
        '<label style="font-size:11px;color:rgba(200,220,255,.6);display:flex;align-items:center;gap:8px">Потоков (1–5): <input id="ipf-threads" type="number" min="1" max="5" value="' + DEFAULT_THREADS + '" style="width:48px;padding:4px;border-radius:6px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#e0ecff"></label>' +
        '<div style="font-size:10px;color:rgba(200,220,255,.4);line-height:1.4">Список тикетов в статусе <b>In progress</b> / <b>In progress (M)</b>: кто последним работал с тикетом и его Inside comment. В фильтре выбери статусы In progress и нажми APPLY; тикеты, которые уже вышли из In progress, пропускаются.</div>' +
      '</div>' +
      '<div id="ipf-main">' +
        '<div class="ipf-metrics">' +
          '<div class="ipf-metric"><div class="val" id="ipf-m-total">—</div><div class="lbl">Тикетов</div></div>' +
          '<div class="ipf-metric"><div class="val" id="ipf-m-done">0</div><div class="lbl">Проверено</div></div>' +
          '<div class="ipf-metric"><div class="val" id="ipf-m-found" style="color:#7fbaff">0</div><div class="lbl">In progress</div></div>' +
          '<div class="ipf-metric"><div class="val" id="ipf-m-skip" style="color:#f93">0</div><div class="lbl">Пропущено</div></div>' +
        '</div>' +
        '<div class="ipf-sec">Тикеты In progress</div>' +
        '<div id="ipf-found"></div>' +
        '<div id="ipf-pb-wrap"><div id="ipf-pb"></div></div>' +
        '<div id="ipf-status">Готов к запуску</div>' +
      '</div>' +
    '</div>' +
  '</div>';
document.body.appendChild(wrap);

function $(id){ return document.getElementById(id); }
function togglePanel(){ wrap.classList.toggle('open'); }
fab.addEventListener('click', togglePanel);
$('ipf-close').addEventListener('click', function(){ wrap.classList.remove('open'); });

// ── Масштаб окна (для мелкого масштаба страницы, напр. 67%). Запоминается в localStorage.
var SCALE_MIN = 0.8, SCALE_MAX = 2, SCALE_STEP = 0.1, SCALE_KEY = 'ipf_scale';
var uiScale = 1;
try { uiScale = parseFloat(localStorage.getItem(SCALE_KEY)) || 1; } catch(e){}
function applyScale(v){
  uiScale = Math.min(SCALE_MAX, Math.max(SCALE_MIN, Math.round(v * 10) / 10));
  document.documentElement.style.setProperty('--ipf-z', String(uiScale));
  $('ipf-zoom-val').textContent = Math.round(uiScale * 100) + '%';
  try { localStorage.setItem(SCALE_KEY, String(uiScale)); } catch(e){}
}
$('ipf-zoom-in').addEventListener('click', function(){ applyScale(uiScale + SCALE_STEP); });
$('ipf-zoom-out').addEventListener('click', function(){ applyScale(uiScale - SCALE_STEP); });
$('ipf-zoom-val').addEventListener('click', function(){ applyScale(1); });
applyScale(uiScale);

wrap.addEventListener('click', function(e){ if(e.target === wrap) wrap.classList.remove('open'); });
document.addEventListener('keydown', function(e){
  if(e.altKey && (e.code === 'KeyI' || e.key === 'i' || e.key === 'I')){ e.preventDefault(); e.stopPropagation(); togglePanel(); }
}, true);

// ════════════════════════════════════════════════════
// UI HELPERS
// ════════════════════════════════════════════════════
function setStatus(m){ $('ipf-status').textContent = m; }
function showToast(msg, type){
  var old = $('ipf-toast'); if(old) old.remove();
  var t = document.createElement('div');
  t.id = 'ipf-toast';
  t.style.background = type === 'ok' ? 'rgba(0,80,30,.92)' : type === 'err' ? 'rgba(90,15,15,.92)' : 'rgba(70,50,10,.92)';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(function(){ t.remove(); }, 4500);
}
function updateApplyState(){
  var el = $('ipf-apply'); if(!el) return;
  if(_listUrl){
    el.className = 'ipf-field ok';
    el.textContent = '✅ Фильтр пойман' + (_listPayload && _listPayload.dateFrom ? ' (с ' + _listPayload.dateFrom + ')' : '');
  }
  $('ipf-run-apply').disabled = !_listUrl || state.running;
}
function setProgress(){
  var total = Math.max(state.total, state.expectedTotal || 0);
  $('ipf-m-total').textContent = total || '—';
  $('ipf-m-done').textContent = state.done;
  $('ipf-m-found').textContent = state.found.length;
  $('ipf-m-skip').textContent = state.skipped;
  $('ipf-pb').style.width = (total ? Math.round(state.done / total * 100) : 0) + '%';
}
function addFoundItem(f){
  var div = document.createElement('div');
  div.className = 'ipf-item';
  div.innerHTML = '<b>#' + esc(f.ticketId) + '</b> — ' + esc(f.admin || 'без Admin username') +
    (f.staff ? ' (' + esc(f.staff) + ')' : '') +
    (f.department ? ' · ' + esc(f.department) : '') +
    '<div class="sub">' + esc(f.date) + (f.comment ? ' — ' + esc(f.comment.slice(0, 140)) : '') + '</div>';
  var box = $('ipf-found');
  box.insertBefore(div, box.firstChild);
}
function setRunning(on){
  state.running = on;
  fab.classList.toggle('running', on);
  $('ipf-run-ids').disabled = on;
  $('ipf-stop').style.display = on ? 'block' : 'none';
  updateApplyState();
}

// ════════════════════════════════════════════════════
// FETCH — СПИСОК СТРАНИЦ
// Возвращает {tickets:[{ticketId,country}], hasMore} или null, если страница пустая.
// ════════════════════════════════════════════════════
function fetchListPage(pageNum, pollAttempt){
  pollAttempt = pollAttempt || 0;
  var payload = JSON.parse(JSON.stringify(_listPayload));
  payload[_pageKey(payload)] = pageNum;
  var pageSize = Number(payload.countOfItemPage || payload.perPage) || 0;
  function fail(reason){ return {ok:false, reason:reason, tickets:[]}; }
  return fetch(_listUrl, {method:'POST', headers:getHeaders(true), credentials:'include', body:JSON.stringify(payload)})
    .then(function(r){ return r.text().then(function(text){ return {status:r.status, ok:r.ok, text:text}; }); })
    .then(function(res){
      var t = res.text.replace(/^\s+/, '');
      if(t.indexOf('<!DOCTYPE') === 0 || t.indexOf('<html') === 0) throw new Error('SESSION_EXPIRED');
      if(!res.ok) return fail('HTTP ' + res.status);
      var resp; try{ resp = JSON.parse(res.text); }catch(e){ return fail('ответ не JSON'); }
      if(resp.is_polling && resp.count < 5 && pollAttempt < POLL_MAX){
        setStatus('⏳ Загружаю стр.' + pageNum + '... (' + (pollAttempt + 1) + '/' + POLL_MAX + ')');
        return sleep(POLL_INTERVAL).then(function(){ return fetchListPage(pageNum, pollAttempt + 1); });
      }
      // Общее число тикетов: {total} лежит рядом с массивом тикетов в data (ExtendedPaymentRequestList)
      var total = null;
      (Array.isArray(resp.data) ? resp.data : []).forEach(function(x){
        if(x && !Array.isArray(x) && typeof x.total === 'number') total = x.total;
      });
      var raw = Array.isArray(resp.data) ? resp.data : [];
      if(Array.isArray(raw[0])) raw = raw[0];
      var tickets = raw.map(function(item){
        var t2 = Array.isArray(item) ? item[0] : item; if(!t2) return null;
        return {
          ticketId:String(t2.idTicket || t2.idTkt || ''), country:t2.nameCountry || '',
          status:String(t2.nameExternalStatus || t2.externalStatus || ''),
          userId:String(t2.idUser || t2.userId || ''),
          subagent:t2.nameSubagent || t2.transactionSubagentName || '',
          referral:t2.nameRef || '',
          agent:t2.nameAgent || '',
          department:t2.department || t2.nameDepartment || '',
          ticketType:t2.requestTypeName || '',
          createdAt:t2.dtCreate || ''
        };
      }).filter(function(t2){ return t2 && /^\d{5,}$/.test(t2.ticketId); });
      var size = pageSize || tickets.length || 1;
      // Сервер присылает настоящий total только на стр.1, на следующих — {total: 0}.
      // Поэтому решаем по total за весь прогон (максимум из положительных), а не по total этой страницы.
      var known = Math.max(state.expectedTotal || 0, total > 0 ? total : 0) || null;
      var serverHasMore = resp.otherData ? resp.otherData.hasMore : undefined;
      console.log('[IPF] стр.' + pageNum + ': тикетов ' + tickets.length + ', total ' + total + ' (за прогон ' + known + '), is_polling ' + resp.is_polling + ', count ' + resp.count);

      if(!tickets.length){
        // Пустая страница: это конец, только если сервер так и говорит (или total за прогон это подтверждает).
        // Иначе сервер ещё не подготовил страницу — сигнализируем ошибку, чтобы её перезапросили.
        if(serverHasMore === false) return {ok:true, tickets:[], hasMore:false, total:total};
        if(known != null && (pageNum - 1) * size >= known) return {ok:true, tickets:[], hasMore:false, total:total};
        if(known == null && !resp.is_polling) return {ok:true, tickets:[], hasMore:false, total:total};
        return fail(resp.is_polling ? 'сервер ещё готовит страницу (is_polling)' : 'пустая страница, хотя total = ' + known);
      }
      var hasMore;
      if(serverHasMore === false) hasMore = false;                 // PaymentSupport list
      else if(known != null) hasMore = pageNum * size < known;     // ExtendedPaymentRequestList
      else hasMore = true;                                         // total неизвестен — идём до пустой страницы
      return {ok:true, tickets:tickets, hasMore:hasMore, total:total};
    })
    .catch(function(e){ if(e.message === 'SESSION_EXPIRED') throw e; return fail('сеть: ' + (e && e.message)); });
}

// ════════════════════════════════════════════════════
// FETCH — ИСТОРИЯ ТИКЕТА (как в Reporter)
// ════════════════════════════════════════════════════
function fetchTicket(ticketId, attempt){
  attempt = attempt || 1;
  return fetch('/admin/backoffice/paymentsupporthistory', {
    method:'POST', headers:getHeaders(false), credentials:'include',
    body:'ticketId=' + encodeURIComponent(ticketId) + '&is_iframe=1'
  }).then(function(r){
    if([429, 502, 503, 504, 529].indexOf(r.status) !== -1){
      adaptDelay(false);
      if(attempt <= MAX_RETRIES){
        setStatus('⏳ ' + r.status + ' — #' + ticketId + ', retry ' + attempt + '/' + MAX_RETRIES);
        return sleep(attempt * 2000).then(function(){ return fetchTicket(ticketId, attempt + 1); });
      }
      state.skipped++; return null;
    }
    adaptDelay(true);
    return r.text().then(function(text){
      var t = text.replace(/^\s+/, '');
      if(t.indexOf('<!DOCTYPE') === 0 || t.indexOf('<html') === 0) throw new Error('SESSION_EXPIRED');
      try{ return JSON.parse(text); }
      catch(e){
        if(attempt <= MAX_RETRIES) return sleep(3500).then(function(){ return fetchTicket(ticketId, attempt + 1); });
        state.skipped++; return null;
      }
    });
  }).catch(function(e){
    if(e.message === 'SESSION_EXPIRED') throw e;
    if(attempt <= MAX_RETRIES) return sleep(3500).then(function(){ return fetchTicket(ticketId, attempt + 1); });
    state.skipped++; return null;
  });
}

// ════════════════════════════════════════════════════
// ОБРАБОТКА
// ════════════════════════════════════════════════════
function handleTicket(t, resp){
  if(!resp || !resp.success || !resp.data){
    if(resp) state.skipped++;
    return;
  }
  handleInProgress(t, resp.data);
}

// Статус — из строки списка (он актуальный), для списка ID — из последней строки истории.
// Admin username и Inside comment — из самой свежей строки истории.
function handleInProgress(t, data){
  var r = Detector.analyzeInProgress(data);
  if(!r){ state.skipped++; return; }
  var status = t.status || r.status;
  if(!Detector.isInProgress(status)){ state.notInProgress++; return; }
  var f = {
    ticketId:t.ticketId,
    userId:t.userId || r.userId,
    subagent:t.subagent || r.subagent,
    referral:t.referral || '',
    agent:t.agent || r.agent,
    department:t.department || r.department,
    ticketType:t.ticketType || r.ticketType,
    country:t.country || '',   // ГЕО есть только в строке списка, в истории его нет
    // дата создания — из списка (dtCreate); для списка ID — самая ранняя строка истории
    createdAt:t.createdAt || r.firstDate,
    admin:r.admin, staff:Detector.staffLabel(r.admin), comment:r.comment, date:r.date, status:status
  };
  state.found.push(f);
  addFoundItem(f);
}

function getThreads(){
  var n = parseInt(($('ipf-threads') || {}).value, 10);
  return Math.min(5, Math.max(1, n || DEFAULT_THREADS));
}
function fmtEta(){
  var total = Math.max(state.total, state.expectedTotal || 0);
  if(!state.done || !total || state.done >= total) return '';
  var msPer = (Date.now() - state.startTime) / state.done;
  var min = Math.round(msPer * (total - state.done) / 60000);
  return min >= 60 ? ' | ~' + Math.floor(min / 60) + ' ч ' + (min % 60) + ' мин' : ' | ~' + min + ' мин';
}
// Параллельная обработка: N воркеров разбирают общую очередь тикетов
function runPool(tickets){
  var idx = 0;
  function worker(){
    if(!state.running || idx >= tickets.length) return Promise.resolve();
    var t = tickets[idx++];
    if(t.status && !Detector.isInProgress(t.status)){
      // по списку видно, что тикет не в In progress — историю не грузим
      state.notInProgress++; state.done++; setProgress();
      return Promise.resolve().then(worker);
    }
    return fetchTicket(t.ticketId).then(function(resp){
      handleTicket(t, resp);
      state.done++;
      setProgress();
      setStatus((state.source === 'apply' ? 'Стр.' + state.currentPage + ' | ' : '') +
        state.done + '/' + Math.max(state.total, state.expectedTotal || 0) + ' → #' + t.ticketId + fmtEta());
      return sleep(state._delay);
    }).then(worker);
  }
  var workers = [];
  for(var w = 0; w < Math.min(getThreads(), tickets.length); w++) workers.push(worker());
  return Promise.all(workers);
}

function resetRun(source){
  state.notInProgress = 0;
  state.source = source; state.total = 0; state.done = 0; state.skipped = 0; state.currentPage = 1;
  state.processedIds = {}; state.found = []; state._delay = DELAY_MIN; state._finishing = false; state.expectedTotal = 0;
  state.stopReason = ''; state.pagesDone = 0;
  state.startTime = Date.now();
  $('ipf-found').innerHTML = '';
  setProgress();
  setRunning(true);
  startKeepalive();
}

function onError(e){
  if(e && e.message === 'SESSION_EXPIRED'){
    showToast('🔐 Сессия истекла — войди заново. Выгружаю найденное.', 'err');
    finishCollection('🔐 Сессия истекла');
    return;
  }
  console.error('[IPF]', e);
  finishCollection('⚠ Ошибка: ' + (e && e.message));
}

function collectPage(attempt){
  attempt = attempt || 0;
  fetchListPage(state.currentPage).then(function(page){
    if(!state.running){ finishCollection(); return; }
    if(page.total > 0) state.expectedTotal = Math.max(state.expectedTotal || 0, page.total); // total 0 со стр.2+ игнорируем
    if(!page.ok){
      // Сбой страницы — не конец списка: перезапрашиваем с нарастающей паузой
      if(attempt < LIST_RETRIES){
        var wait = Math.min(LIST_RETRY_BASE_MS * (attempt + 1), 20000);
        setStatus('⚠ Стр.' + state.currentPage + ': ' + page.reason + '. Повтор ' + (attempt + 1) + '/' + LIST_RETRIES + ' через ' + Math.round(wait / 1000) + ' с');
        return sleep(wait).then(function(){ if(state.running) collectPage(attempt + 1); else finishCollection(); });
      }
      state.stopReason = 'стр.' + state.currentPage + ' не загрузилась после ' + LIST_RETRIES + ' повторов: ' + page.reason;
      finishCollection('⚠ ' + state.stopReason);
      return;
    }
    if(!page.tickets.length){ finishCollection(); return; }
    var fresh = page.tickets.filter(function(t){
      if(state.processedIds[t.ticketId]) return false;
      state.processedIds[t.ticketId] = 1;
      return true;
    });
    state.pagesDone = state.currentPage;
    // защита от бесконечного цикла, если сервер игнорирует номер страницы
    if(!fresh.length){
      state.stopReason = 'стр.' + state.currentPage + ' повторяет уже проверенные тикеты';
      finishCollection('⚠ ' + state.stopReason);
      return;
    }
    state.total += fresh.length;
    setProgress();
    return runPool(fresh).then(function(){
      if(!state.running || !page.hasMore){ finishCollection(); return; }
      state.currentPage++;
      setTimeout(function(){ collectPage(0); }, PAGE_WAIT_MS);
    });
  }).catch(onError);
}

$('ipf-run-apply').addEventListener('click', function(){
  if(state.running) return;
  if(!_listUrl){ showToast('⚠ Сначала нажми APPLY в фильтре', 'warn'); return; }
  resetRun('apply');
  setStatus('Запуск...');
  collectPage();
});

$('ipf-run-ids').addEventListener('click', function(){
  if(state.running) return;
  var ids = parseIds($('ipf-ids').value);
  if(!ids.length){ showToast('⚠ Вставь ID тикетов (5+ цифр)', 'warn'); return; }
  resetRun('ids');
  state.total = ids.length;
  setProgress();
  var tickets = ids.map(function(id){ return {ticketId:id, country:''}; });
  runPool(tickets).then(function(){ finishCollection(); }).catch(onError);
});

$('ipf-stop').addEventListener('click', function(){
  if(!state.running) return;
  state.running = false; // цикл остановится на следующем тикете и вызовет finishCollection
  setStatus('⏹ Останавливаю...');
});

function finishCollection(reason){
  if(state._finishing) return;
  state._finishing = true;
  setRunning(false);
  stopKeepalive();
  var mins = Math.max(1, Math.round((Date.now() - state.startTime) / 60000));
  console.log('[IPF ' + VERSION + '] Проверено: ' + state.done + ' | In progress: ' + state.found.length + ' | пропущено: ' + state.skipped + ' | ~' + mins + ' мин');
  if(!state.done){
    setStatus((reason ? reason + ' — ' : '') + 'нет проверенных тикетов');
    return;
  }
  try{
    var fn = buildXLSX();
    setStatus((reason ? reason + ' | ' : '✅ ') + fn + ' | проверено ' + state.done + ', In progress ' + state.found.length);
    showToast('✅ ' + fn + ' | In progress ' + state.found.length + ' из ' + state.done, 'ok');
  }catch(e){
    console.error('[IPF] Excel', e);
    setStatus('⚠ Ошибка Excel: ' + e.message);
  }
}

// ════════════════════════════════════════════════════
// EXCEL
// ════════════════════════════════════════════════════
var XC = {W:'FFFFFFFF', alt:'FFF4F8FB', DT:'FF1F1F1F', rB:'FFFFC7CE', rF:'FF9C0006', yB:'FFFFEB9C', yF:'FF9C6500'};
function xhdr(){ return {font:{bold:true,color:{rgb:'FF000000'},name:'Arial',sz:10},fill:{patternType:'solid',fgColor:{rgb:'FFD7E4F0'}},alignment:{horizontal:'center',vertical:'center',wrapText:true},border:{bottom:{style:'thin',color:{rgb:'FF999999'}},right:{style:'thin',color:{rgb:'FF999999'}}}}; }
function xcs(bg, fg){ return {font:{color:{rgb:fg || XC.DT},name:'Arial',sz:10},fill:{patternType:'solid',fgColor:{rgb:bg || XC.W}},alignment:{horizontal:'left',vertical:'top',wrapText:true},border:{right:{style:'thin',color:{rgb:'FFD9D9D9'}},bottom:{style:'thin',color:{rgb:'FFD9D9D9'}}}}; }

// rowStyle(i) → [bg, fg] для строки данных i (0-based)
function makeSheet(wb, name, hdr, rows, widths, rowStyle){
  var ws = XLSX.utils.aoa_to_sheet([hdr].concat(rows));
  ws['!cols'] = widths.map(function(w){ return {wch:w}; });
  var rng = XLSX.utils.decode_range(ws['!ref']);
  for(var r = 0; r <= rng.e.r; r++){
    var st = r === 0 ? null : (rowStyle ? rowStyle(r - 1) : null);
    for(var c = 0; c <= rng.e.c; c++){
      var a = XLSX.utils.encode_cell({r:r, c:c});
      if(!ws[a]) ws[a] = {t:'s', v:''};
      ws[a].s = r === 0 ? xhdr() : xcs(st ? st[0] : (r % 2 === 0 ? XC.alt : XC.W), st ? st[1] : XC.DT);
    }
  }
  ws['!freeze'] = {xSplit:0, ySplit:1};
  ws['!autofilter'] = {ref:XLSX.utils.encode_range({s:{r:0,c:0}, e:{r:0,c:hdr.length - 1}})};
  XLSX.utils.book_append_sheet(wb, ws, name);
}

// Общие строки «Сводки»: откуда список и весь ли он пройден
function summaryHead(){
  return [
    ['Источник', state.source === 'apply' ? 'Фильтр (APPLY)' + (_listPayload && _listPayload.dateFrom ? ', с ' + _listPayload.dateFrom : '') : 'Список ID'],
    ['Проверено тикетов', state.done],
    ['Тикетов по фильтру (total)', state.expectedTotal || '—'],
    ['Пройдено страниц', state.source === 'apply' ? state.pagesDone : '—'],
    ['Сбор завершён', state.stopReason ? 'РАНЬШЕ ВРЕМЕНИ: ' + state.stopReason : (state.expectedTotal && state.done < state.expectedTotal ? 'остановлен вручную или не все тикеты загрузились' : 'полностью')]
  ];
}

// Excel: листы по Inside comment / Admin username + Сводка
function buildXLSX(){
  var wb = XLSX.utils.book_new();
  var found = state.found.slice().sort(function(a, b){
    return String(a.admin).localeCompare(String(b.admin)) || String(a.ticketId).localeCompare(String(b.ticketId));
  });
  // Листы: сначала «waiting for» в Inside comment, остальные — по префиксу Admin username.
  // Лист создаётся всегда, даже пустой, чтобы набор листов не менялся от выгрузки к выгрузке.
  var SHEETS = [
    {key:'waiting',          name:'Waiting for',          label:'Inside comment с «waiting for»', staff:true},
    {key:'pay_mena',         name:'pay_mena',             label:'Admin username pay_mena_*', staff:true},
    {key:'pay_mena_antifraud', name:'pay_mena_antifraud', label:'Admin username pay_mena_antifraud_*'},
    {key:'pay_support_mena', name:'pay_support_mena',     label:'Admin username pay_support_mena_*'},
    {key:'pay_cm_mena',      name:'pay_cm_mena',          label:'Admin username pay_cm_mena_*'},
    {key:'other',            name:'Остальные',            label:'Остальные Admin username'}
  ];
  var groups = {};
  SHEETS.forEach(function(sh){ groups[sh.key] = []; });
  found.forEach(function(f){ groups[Detector.inProgressGroup(f.admin, f.comment)].push(f); });
  // На листах pay_mena и Waiting for справа от Admin username — колонка с ФИО и должностью (только для pay_mena_<N>)
  SHEETS.forEach(function(sh){
    var hdr = ['Ticket ID','Ticket type','GEO','User ID','Subagent','Referral','Agent','Department','Admin username'];
    var widths = [14, 12, 12, 14, 22, 16, 22, 14, 26];
    if(sh.staff){ hdr.push('Сотрудник (ФИО, должность)'); widths.push(44); }
    hdr = hdr.concat(['Inside comment','Дата создания','Последнее изменение','External status']);
    widths = widths.concat([60, 20, 20, 18]);
    makeSheet(wb, sh.name, hdr,
      groups[sh.key].map(function(f){
        var row = [f.ticketId, f.ticketType, f.country, f.userId, f.subagent, f.referral, f.agent, f.department, f.admin];
        if(sh.staff) row.push(f.staff || '');
        return row.concat([f.comment, f.createdAt, f.date, f.status]);
      }),
      widths
    );
  });

  function countBy(key){
    var m = {};
    found.forEach(function(f){ var k = f[key] || '—'; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).sort(function(a, b){ return m[b] - m[a] || a.localeCompare(b); }).map(function(k){ return [k, m[k]]; });
  }
  var summary = summaryHead().concat([
    ['В статусе In progress', found.length],
    ['Уже не In progress (пропущены)', state.notInProgress],
    ['Пропущено (ошибка загрузки)', state.skipped],
    ['Дата выгрузки', new Date().toLocaleString('ru-RU')],
    ['', ''],
    ['По листам', 'Тикетов']
  ]).concat(SHEETS.map(function(sh){ return [sh.name + ' — ' + sh.label, groups[sh.key].length]; }))
    .concat([['', ''], ['По Admin username', 'Тикетов']]).concat(countBy('admin').map(function(r){
      var who = Detector.staffLabel(r[0]);
      return [who ? r[0] + ' (' + who + ')' : r[0], r[1]];
    })).concat([['', ''], ['По Department', 'Тикетов']]).concat(countBy('department'));
  makeSheet(wb, 'Сводка', ['Показатель', 'Значение'], summary, [40, 30]);

  var fn = 'in_progress_' + new Date().toISOString().slice(0, 10) + '.xlsx';
  XLSX.writeFile(wb, fn);
  return fn;
}

setTimeout(updateApplyState, 1500);
console.log('%c[IPF ' + VERSION + '] загружен — Alt+I', 'color:#7fbaff;font-weight:bold');
})();
