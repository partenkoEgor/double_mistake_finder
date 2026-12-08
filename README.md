# double_mistake_finder

Отдельные Tampermonkey-скрипты для Payment Support. Каждый ставится по своей ссылке, работают независимо
и могут стоять одновременно.

| Скрипт | Что делает | Установка | Кнопка / клавиши |
|---|---|---|---|
| **pay_mena Double Mistake Finder** | тикеты, где Approved (M) 2+ раза возвращали pay_mena_* | [pay_mena_double_mistake_finder.user.js](https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_double_mistake_finder.user.js) | **Double Mistakes** слева внизу, **Alt+D** |
| **pay_mena In Progress Finder** | тикеты в In progress: у кого и с каким комментарием | [pay_mena_in_progress_finder.user.js](https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_in_progress_finder.user.js) | **In Progress** слева внизу (над Double Mistakes), **Alt+I** |
| **pay_mena CNT after Approved Finder** | тикеты, где после Approved или Credited to another account позже выставили Create new Transaction — подсветка в таблице + Excel | [pay_mena_cnt_after_approved_finder.user.js](https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_cnt_after_approved_finder.user.js) | **CNT после Approved/Credited** слева внизу (над In Progress), **Alt+C** |

## Установка и обновление
Открыть ссылку из таблицы в браузере с Tampermonkey и нажать **Установить**:

- Double Mistake Finder: **https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_double_mistake_finder.user.js**
- In Progress Finder: **https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_in_progress_finder.user.js**
- CNT after Approved Finder: **https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_cnt_after_approved_finder.user.js**

Скрипты обновляются сами: Tampermonkey периодически проверяет ссылку и ставит новую версию, если в ней больше `@version`.
Проверить сразу: Tampermonkey → Панель управления → «Проверить обновления».

> До версии 2.0.0 режим In progress был внутри Double Mistake Finder. Теперь это отдельный скрипт — его нужно
> установить по своей ссылке один раз.

> Для разработчиков: при каждом изменении скрипта поднимайте `@version` (и `VERSION`), иначе обновление не придёт.

Работают на `th-managment.com`, `webmanegment.com`, `my-managment.com` и `managment.io` (с CNT 1.1.1, In Progress 1.4.1, Double Mistakes 2.2.1).

## Общее для обоих скриптов
- **Вариант 1 — по фильтру.** Выставить фильтр и нажать **APPLY**, затем кнопку сбора в панели. Скрипт пройдёт все
  страницы и загрузит историю каждого тикета (`/admin/backoffice/paymentsupporthistory`). Поддерживаются оба вида списка:
  - расширенный фильтр (`numberPage`/`countOfItemPage`, в ответе `{total}`) — останавливается по `total`
    (берётся с первой страницы: на следующих сервер присылает `total: 0`);
  - Payment Support (`page`/`perPage`, в ответе `otherData.hasMore`).
- **Вариант 2 — свои ID.** Вставить ID тикетов в поле (разделитель любой) и нажать кнопку проверки списка.
- **Потоков (1–5)** — сколько историй грузится параллельно (по умолчанию 3). Если сервер начинает отвечать 429/5xx,
  скрипт сам повторяет запросы с паузой; при частых ошибках уменьшите число потоков. В статусе показывается
  примерное оставшееся время.
- Если страница списка не пришла (сервер ещё готовит её — `is_polling`, ответ 5xx, сбой сети), скрипт повторяет её
  до 8 раз с паузой, а не заканчивает сбор. В «Сводке» видно: total по фильтру, сколько страниц пройдено и завершён ли
  сбор полностью или раньше времени (с причиной).
- **⏹ Стоп** останавливает сбор и выгружает то, что уже собрано.
- **Масштаб окна** — кнопки **−** / **+** в заголовке панели (80–200%, клик по проценту — сброс на 100%). Запоминается
  отдельно для каждого скрипта. При масштабе страницы 67% удобно ставить ~150%.
- **Кнопки Double Mistakes и In Progress** (с 2.1.0 и 1.2.0) можно **перетащить мышью** в любое место экрана — место запоминается в этом браузере (`localStorage`), у каждого пользователя своё. Клик после перетаскивания не срабатывает, при уменьшении окна кнопка держится ближайшего угла и не уходит за край. **Alt+клик** по кнопке возвращает её на исходное место.
- **Вид кнопок** (с 2.2.0 и 1.3.0): все плавающие кнопки скриптов отдела выглядят одинаково: тёмная «таблетка» с цветной точкой и рамкой в цвет скрипта (Double Mistakes — красная, In Progress — синяя).

## Double Mistake Finder
Ищет тикеты, которые **2 и более раз** прошли такой цикл:

1. агент ставит **Approved (M)** (`nameExternalStatus`);
2. оператор `pay_mena_<число>` возвращает тикет в **Sent for processing (M)** с Inside Comment
   «Sir, please attach the approved transaction related to the payment from the ticket or set the right status.»

Проверяется вся история тикета, с любыми `pay_mena_*`. Кнопки: **▶ Сбор по APPLY**, **▶ Проверить список**.

### Что считается циклом
- Approved (M) → … → `pay_mena_*` ставит Sent for processing (M) с комментарием, в котором есть
  «please attach the approved transaction» (регистр, `// Sir,`, номер транзакции и `.x2` не важны).
- Возврат без предшествующего Approved не считается. Два возврата подряд на один Approved считаются как 1 цикл.
- Возвраты от других логинов (например, `pay_cm_mena_*`) или с другим текстом не считаются.

### Excel `double_mistakes_<дата>.xlsx`
- **Двойные ошибки** — один тикет на строку: Ticket type, GEO, число возвратов, кто и когда ставил Approved, кто и когда возвращал,
  текущий статус. Тикеты с 3+ возвратами подсвечены красным.
- **Детализация** — одна строка на каждый цикл, с Inside Comment на Approved и на возврате.
- **Сводка** — сколько тикетов проверено, найдено и пропущено, плюс возвраты по каждому `pay_mena_*`.

## In Progress Finder
Собирает список тикетов в работе:

1. В фильтре выбрать статусы In progress (у каждого из 4 типов тикета свой: «In progress» или «In progress (M)»), нажать **APPLY**.
2. Нажать **▶ In progress по APPLY** (или вставить ID и нажать **▶ In progress по списку**).

По каждому тикету в Excel `in_progress_<дата>.xlsx` — колонки:

| Колонка | Откуда |
|---|---|
| Ticket ID, Ticket type, GEO, User ID, Subagent, Referral, Agent, Department | строка списка (`idTicket`, `requestTypeName`, `nameCountry`, `idUser`, `nameSubagent`, `nameRef`, `nameAgent`, `department`) |
| Admin username, Inside comment, Последнее изменение | **самая свежая** строка истории тикета (`adminProcessedLogin`, `commentSupport`, `dateEdit`) |
| Сотрудник (команда // должность // ФИО) | только на листах **pay_mena** и **Waiting for**, для Admin username `pay_mena_<N>` — из Confluence «Расшифровка логинов L2 PS» (запасной вариант — вшитый `PAY_MENA_STAFF`) |
| Дата создания | строка списка (`dtCreate`); для списка ID — самая ранняя строка истории |
| External status | строка списка; для списка ID — последняя строка истории |

Первый лист — **Младшие 12ч+** (тикеты остаются и на своих листах): тикеты любого типа (API, PSP, BT M, SMP M…)
в In progress у младших специалистов — тех, у кого в справочнике должность «Платежник …» (Team A) или «Оператор …»
(Team B), — которые не менялись 12 часов и дольше. Не попадают тикеты с Inside comment «for OP / TA / MN / agent / fraud»
(с «waiting» или без). Сортировка — по номеру pay_mena, внутри — дольше висящие выше.

На **всех** листах с тикетами есть колонка **«Часов без изменений»** — от последней строки истории до момента
выгрузки (по часам компьютера).

Тикеты разложены по листам (листы есть всегда, даже пустые):

1. **Waiting for** — в Inside comment есть «waiting for», «for TA» / «for T&A», «for MN» или «for fraud» (регистр не важен; «waiting» часто пишут с ошибками, поэтому хватает «for …»), кто бы ни был Admin username (кроме Бот_ПК);
2. **pay_mena** — Admin username `pay_mena_<номер>`;
3. **pay_mena_antifraud** — `pay_mena_antifraud_<номер>`;
4. **pay_support_mena** — `pay_support_mena_<номер>`;
5. **pay_cm_mena** — `pay_cm_mena_<номер>`;
6. **Бот_ПК** — Admin username содержит «Бот_ПК» (приоритет над Waiting for);
7. **Остальные** — все прочие логины и пустой Admin username.

Шапка на всех листах закреплена. Ширина колонок подбирается по содержимому, Inside comment — фиксированной ширины
в одну строку (длинный текст обрезается на экране, полностью виден в ячейке).

- Колонка **Сотрудник** по справочнику сотрудников: «Команда // Должность // Фамилия Имя», если
  человек известен (например, «Team A // Платежник MRU1 // Каримова Азалия»); просто логин в системе, если он работает,
  но ФИО ещё не внесено; в конце « // переведен» или « // не работает», если сотрудник ушёл из отдела.
  **Справочник читается из Confluence** — со страницы «Расшифровка логинов L2 PS», той же, что у Team Helper
  (подсказка на pay_mena_<N> в истории тикета). Скрипт загружает её при старте; таблица — Admin username | имя | отдел,
  необязательно ещё «логин в системе» и «статус»; отдел — «Команда // Должность», статус можно дописать в конце
  (« // не работает»). Чтобы добавить человека или поправить должность, достаточно исправить строку в Confluence —
  новая версия скрипта не нужна. Если Confluence недоступен (нет VPN, не залогинены), используется вшитый
  `PAY_MENA_STAFF`; какой справочник сработал, видно в «Сводке» (строка «Справочник сотрудников»).
  В «Сводке» в разбивке по Admin username рядом с pay_mena_<N> тоже стоит расшифровка.
- Тикеты, которые по списку уже не в In progress, пропускаются без загрузки истории.
- Для списка ID поля тикета берутся из истории; Referral в истории нет, поэтому эта колонка будет пустой; то же с GEO (`nameCountry`).
- Лист **Сводка**: весь ли список пройден, сколько тикетов в In progress и сколько уже вышли из него, сколько тикетов на каждом листе, разбивка по Admin username и по Department.

## Тесты
```bash
node test/findDoubleMistakes.test.js
```
```bash
node test/inProgress.test.js
```
Логика каждого скрипта (`Detector` в начале файла) — чистые функции без DOM. Тесты прогоняют её на реальной (урезанной)
истории тикета 22961178 (`test/fixtures/`) и на синтетических граничных случаях.

## CNT after Approved Finder
Ищет ошибку очередности статусов: в истории тикета есть **Approved** (или Approved (M)) либо, с 1.1.0,
**Credited to another account (M)**, а **позже** выставлен
**Create new Transaction** (с «(M)» и без; ищется и во внешнем, и во внутреннем статусе строки истории).
Create new Transaction до этих статусов — не ошибка. В Excel есть колонка «Статус до» — какой из двух статусов был.

Три способа запуска (кнопка **CNT после Approved/Credited** или **Alt+C**):
1. **▶ Проверить экран** — тикеты, которые сейчас в таблице на странице. Самый быстрый вариант.
2. **▶ Проверить по APPLY** — все страницы фильтра (как в остальных скриптах).
3. **▶ Проверить список** — свои ID тикетов.

По умолчанию 4 потока чтения истории (1–5). Найденные тикеты:
- **подсвечиваются розовым** прямо в таблице страницы (подсветка держится при листании и сортировке, наведение на строку
  показывает даты Approved и Create new Transaction); на кнопке — счётчик ошибок;
- выводятся списком в панели;
- выгружаются в `cnt_after_approved_<дата>.xlsx` (только если ошибки есть): **Ошибки** (тикет на строку, последний эпизод,
  2+ эпизода — красным), **Детализация** (каждый эпизод Approved → Create new Transaction), **Сводка** (кто ставил
  Create new Transaction и Approved, по Ticket type). Шапка закреплена.

Эпизод — Approved и первый Create new Transaction после него; несколько CNT подряд без нового Approved — один эпизод.
Тесты: `node test/cntAfterApproved.test.js`.

