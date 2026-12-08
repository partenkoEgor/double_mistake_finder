// Запуск: node test/inProgress.test.js
'use strict';
var assert = require('assert');
var path = require('path');
var D = require(path.join(__dirname, '..', 'pay_mena_in_progress_finder.user.js'));
var fixture = require('./fixtures/history_22961178.json');

function row(date, status, admin, comment){
  return {dateEdit:date, nameExternalStatus:status, nameInternalStatus:'', commentSupport:comment || '', adminProcessedLogin:admin};
}

var passed = 0;
function test(name, fn){ fn(); passed++; console.log('  ✓ ' + name); }

function ipRow(date, status, admin, comment, extra){
  var r = row(date, status, admin, comment);
  Object.keys(extra || {}).forEach(function(k){ r[k] = extra[k]; });
  return r;
}

test('In progress: все 4 вида статуса распознаются, другие — нет', function(){
  ['In progress', 'In progress (M)', 'in progress', ' In Progress (M) '].forEach(function(s){ assert.ok(D.isInProgress(s), s); });
  ['Approved (M)', 'Sent for processing (M)', 'Closed', '', null].forEach(function(s){ assert.ok(!D.isInProgress(s), String(s)); });
});

test('In progress: берётся самая свежая строка истории, порядок API не важен', function(){
  var tk = {idUser:1726618961, nameAgent:'BankTransfer Agents', nameSubagent:'Vodafone Nivus', nameDepartment:'MENA 1x', requestTypeName:'BT M'};
  var rows = [
    ipRow('2026-11-01 10:00:00', 'Sent for processing (M)', 'pay_mena_614', 'sent', tk),
    ipRow('2026-11-02 09:00:00', 'In progress (M)', 'pay_mena_442', 'взял в работу', tk),
    ipRow('2026-11-02 11:30:00', 'In progress (M)', 'pay_mena_646', 'жду ответа банка', tk)
  ].reverse();
  var r = D.analyzeInProgress(rows);
  assert.strictEqual(r.isInProgress, true);
  assert.strictEqual(r.admin, 'pay_mena_646');
  assert.strictEqual(r.comment, 'жду ответа банка');
  assert.strictEqual(r.date, '2026-11-02 11:30:00');
  assert.strictEqual(r.userId, '1726618961');
  assert.strictEqual(r.agent, 'BankTransfer Agents');
  assert.strictEqual(r.subagent, 'Vodafone Nivus');
  assert.strictEqual(r.department, 'MENA 1x');
  assert.strictEqual(r.ticketType, 'BT M');
});

test('In progress: тикет уже вышел из In progress — isInProgress false', function(){
  var r = D.analyzeInProgress([
    row('2026-11-02 09:00:00', 'In progress', 'pay_mena_442', 'взял'),
    row('2026-11-02 10:00:00', 'Approved (M)', 'Vodafone_Nivus_Team_1', 'ok')
  ]);
  assert.strictEqual(r.isInProgress, false);
  assert.strictEqual(r.admin, 'Vodafone_Nivus_Team_1');
});

test('In progress: реальная история 22961178 сейчас в Approved (M)', function(){
  var r = D.analyzeInProgress(fixture.data);
  assert.strictEqual(r.isInProgress, false);
  assert.strictEqual(r.status, 'Approved (M)');
});

test('In progress: пустая история', function(){
  assert.strictEqual(D.analyzeInProgress([]), null);
  assert.strictEqual(D.analyzeInProgress(null), null);
});

test('In progress: лист по Inside comment и Admin username', function(){
  var g = D.inProgressGroup;
  // «waiting for» важнее логина, регистр и знаки не важны
  assert.strictEqual(g('pay_mena_442', 'Waiting for bank confirmation'), 'waiting');
  assert.strictEqual(g('pay_cm_mena_140', '23739196863 // WAITING FOR response'), 'waiting');
  assert.strictEqual(g('', 'waiting   for PS'), 'waiting');
  assert.strictEqual(g('pay_mena_442', 'waiting, for'), 'waiting');
  // без «waiting for» — по логину
  assert.strictEqual(g('pay_mena_442', 'взял в работу'), 'pay_mena');
  assert.strictEqual(g('PAY_MENA_7', ''), 'pay_mena');
  assert.strictEqual(g('pay_support_mena_12', 'waiting'), 'pay_support_mena');
  assert.strictEqual(g('pay_cm_mena_140', ''), 'pay_cm_mena');
  assert.strictEqual(g('pay_mena_antifraud_59', 'проверка'), 'pay_mena_antifraud');
  assert.strictEqual(g('PAY_MENA_ANTIFRAUD_7', ''), 'pay_mena_antifraud');
  assert.strictEqual(g('pay_mena_antifraud_59', 'Waiting for docs'), 'waiting');
  assert.strictEqual(g('pay_mena_antifraud_', ''), 'other');
  // остальные
  assert.strictEqual(g('Vodafone_Nivus_Team_1', ''), 'other');
  assert.strictEqual(g('pay_mena_', ''), 'other');
  assert.strictEqual(g('pay_mena_12a', ''), 'other');
  assert.strictEqual(g('', ''), 'other');
  assert.strictEqual(g(null, null), 'other');
});

test('In progress: дата создания для списка ID — самая ранняя строка истории', function(){
  var r = D.analyzeInProgress([
    row('2026-10-05 12:00:00', 'In progress (M)', 'pay_mena_646', 'пересохранил'),
    row('2026-10-01 08:00:00', 'New', '', 'создан'),
    row('2026-10-04 11:00:00', 'In progress (M)', 'pay_mena_614', 'взял')
  ]);
  assert.strictEqual(r.firstDate, '2026-10-01 08:00:00');
  assert.strictEqual(r.date, '2026-10-05 12:00:00');
  assert.strictEqual(r.admin, 'pay_mena_646');
});

test('Справочник из Confluence: строки Team Helper и выгрузки, статус, перекрытие вшитого', function(){
  var rows = [
    ['pay_mena_159', 'Шляпцев Владислав', 'Team A // L2 PS Group Lead', 'shlyaptsev.v', ''],
    ['pay_mena_678', 'Газизов Азат', 'Team A // Платежник // не работает', 'gazizov.a', 'не работает'],
    ['pay_mena_1', 'AbishevaF', 'переведен', 'AbishevaF', 'переведен'],
    ['PAY_MENA_42 ', 'Иванов Иван', 'Monitoring'],          // строка в 3 столбца, как пишут руками
    ['ivanov.i', 'Иванов Иван', 'L2 PS'],                   // чужой логин — пропускаем
    ['pay_mena_antifraud_3', 'Кто-то', 'Antifraud']
  ];
  var P = D.parseStaffRows(rows);
  assert.deepStrictEqual(Object.keys(P).sort(), ['1', '159', '42', '678']);
  assert.strictEqual(D.staffLabel('pay_mena_159', P), 'Team A // L2 PS Group Lead // Шляпцев Владислав');
  assert.strictEqual(D.staffLabel('pay_mena_678', P), 'Team A // Платежник // Газизов Азат // не работает');
  assert.strictEqual(D.staffLabel('pay_mena_1', P), 'AbishevaF // переведен');
  assert.strictEqual(D.staffLabel('pay_mena_42', P), 'Monitoring // Иванов Иван');
  var M = D.mergeStaff({42:['x','','','',''], 7:['seven','','','','']}, P);
  assert.strictEqual(D.staffLabel('pay_mena_42', M), 'Monitoring // Иванов Иван');
  assert.strictEqual(D.staffLabel('pay_mena_7', M), 'seven');
  // Нынешний формат страницы: «имя» — логин в системе, отдел — только команда
  var cur = D.parseStaffRows([['pay_mena_159', 'shlyaptsev.v', 'Team A'], ['pay_mena_500', 'new.person', 'Team B']]);
  assert.strictEqual(D.staffLabel('pay_mena_500', cur), 'new.person');
  var M2 = D.mergeStaff({159:['shlyaptsev.v','Team A','L2 PS Group Lead','Шляпцев Владислав','']}, cur);
  assert.strictEqual(D.staffLabel('pay_mena_159', M2), 'Team A // L2 PS Group Lead // Шляпцев Владислав');
  assert.strictEqual(D.staffLabel('pay_mena_500', M2), 'new.person');
});

test('Расшифровка pay_mena: команда // должность // ФИО, логин, ушедшие, чужие логины', function(){
  var S = {159:['shlyaptsev.v','Team A','L2 PS Group Lead','Шляпцев Владислав',''],
           678:['gazizov.a','Team A','Платежник','Газизов Азат','не работает'],
           156:['shilkov.v','','','',''],
           1:['AbishevaF','','','','переведен']};
  assert.strictEqual(D.staffLabel('pay_mena_159', S), 'Team A // L2 PS Group Lead // Шляпцев Владислав');
  assert.strictEqual(D.staffLabel('PAY_MENA_159 ', S), 'Team A // L2 PS Group Lead // Шляпцев Владислав');
  assert.strictEqual(D.staffLabel('pay_mena_678', S), 'Team A // Платежник // Газизов Азат // не работает');
  assert.strictEqual(D.staffLabel('pay_mena_156', S), 'shilkov.v');
  assert.strictEqual(D.staffLabel('pay_mena_1', S), 'AbishevaF // переведен');
  assert.strictEqual(D.staffLabel('pay_mena_9999', S), '');
  assert.strictEqual(D.staffLabel('pay_mena_antifraud_5', S), '');
  assert.strictEqual(D.staffLabel('pay_cm_mena_12', S), '');
  assert.strictEqual(D.staffLabel('', S), '');
});

test('Справочник pay_mena: номера 1–778 есть, у известных людей команда, должность и ФИО', function(){
  var S = D.PAY_MENA_STAFF;
  for(var n = 1; n <= 778; n++) assert.ok(S[n] && S[n][0], 'pay_mena_' + n);
  assert.strictEqual(D.staffLabel('pay_mena_442'), 'Monitoring // Monitoring Specialist // Партенко Егор');
  assert.strictEqual(D.staffLabel('pay_mena_221'), 'QC Team A // QC Specialist MT // Ефимова Алина');
  assert.strictEqual(D.staffLabel('pay_mena_313'), 'T&A // T&A Specialist Education // Васина Алина');
  assert.strictEqual(D.staffLabel('pay_mena_666'), 'Team A // Платежник MRU1 // Каримова Азалия');
  assert.strictEqual(D.staffLabel('pay_mena_708'), 'Team B // Оператор Основа чатов БТ-ПС // Путилов Даниил');
  assert.strictEqual(D.staffLabel('pay_mena_246'), 'Team B // L2 PS Supervisor (API) // Куклева Виктория');
});

test('Бот_ПК: свой лист с приоритетом над Waiting for', function(){
  assert.strictEqual(D.inProgressGroup('Бот_ПК', 'Waiting for PS'), 'bot');
  assert.strictEqual(D.inProgressGroup('бот_пк_2', ''), 'bot');
  assert.strictEqual(D.inProgressGroup('pay_mena_1', 'Waiting for PS'), 'waiting');
});

test('Waiting for: «for TA» / «for T&A» / «for MN» без слова waiting', function(){
  var g = D.inProgressGroup;
  assert.strictEqual(g('pay_mena_5', 'watiing for TA'), 'waiting');
  assert.strictEqual(g('pay_mena_5', 'wating for MN 23739196863'), 'waiting');
  assert.strictEqual(g('pay_mena_5', 'for T&A'), 'waiting');
  assert.strictEqual(g('pay_mena_5', 'Передал for mn'), 'waiting');
  assert.strictEqual(g('pay_mena_5', 'Waiting for fraud'), 'waiting');
  assert.strictEqual(g('pay_mena_5', 'waitng for FRAUD check'), 'waiting');
  assert.strictEqual(g('pay_mena_5', 'fraud check'), 'pay_mena');
  // слова, которые только начинаются на ta/mn, и обычный текст — не waiting
  assert.strictEqual(g('pay_mena_5', 'for task check'), 'pay_mena');
  assert.strictEqual(g('pay_mena_5', 'for manual check'), 'pay_mena');
  assert.strictEqual(g('pay_mena_5', 'forta'), 'pay_mena');
  // Бот_ПК по-прежнему главнее
  assert.strictEqual(g('Бот_ПК', 'for TA'), 'bot');
});

test('Младшие 12ч+: любые типы тикетов у платежников и операторов без изменений 12+ часов', function(){
  var now = new Date('2026-12-06T12:00:00');
  var S = {
    5:  ['a.a', 'Team A', 'Платежник MT1', 'Платежник А', ''],
    9:  ['b.b', 'Team B', 'Оператор TR API/PSP #2', 'Оператор Б', ''],
    3:  ['c.c', 'Team B', 'Оператор Основа чатов БТ-ПС', 'Оператор В', ''],
    159:['d.d', 'Team A', 'L2 PS Group Lead', 'Лид', ''],
    442:['e.e', 'Monitoring', 'Monitoring Specialist', 'Монитор', '']
  };
  function f(id, type, st, adm, c, d){ return {ticketId:id, ticketType:type, status:st, admin:adm, comment:c, date:d}; }
  var r = D.juniors12h([
    f('1',  'BT M',  'In progress (M)', 'pay_mena_5',   'x',              '2026-12-05 20:00:00'), // 16 ч — да
    f('2',  'API',   'In progress',     'pay_mena_9',   'x',              '2026-12-05 12:00:00'), // API — да
    f('3',  'PSP',   'In progress',     'pay_mena_3',   'Waiting for PS', '2026-12-01 08:00:00'), // PSP, waiting for PS — да
    f('4',  'SMP M', 'In progress (M)', 'pay_mena_5',   'x',              '2026-12-06 08:00:00'), // 4 ч — нет
    f('5',  'SMP M', 'In progress (M)', 'pay_mena_5',   'Waiting for TA', '2026-12-01 08:00:00'), // ждёт TA — нет
    f('6',  'BT M',  'In progress (M)', 'pay_mena_9',   'watiing for MN', '2026-12-01 08:00:00'), // ждёт MN с ошибкой — нет
    f('12', 'API',   'In progress',     'pay_mena_9',   'Waiting for fraud', '2026-12-01 08:00:00'), // ждёт fraud — нет
    f('7',  'BT M',  'In progress (M)', 'pay_mena_159', 'x',              '2026-12-01 08:00:00'), // лид — нет
    f('8',  'BT M',  'In progress (M)', 'pay_mena_442', 'x',              '2026-12-01 08:00:00'), // мониторинг — нет
    f('9',  'BT M',  'In progress (M)', 'pay_mena_777', 'x',              '2026-12-01 08:00:00'), // нет в справочнике — нет
    f('10', 'BT M',  'In progress (M)', 'pay_cm_mena_5','x',              '2026-12-01 08:00:00'), // не pay_mena — нет
    f('11', 'BT M',  'Approved (M)',    'pay_mena_5',   'x',              '2026-12-01 08:00:00'), // не In progress — нет
    f('1',  'BT M',  'In progress (M)', 'pay_mena_5',   'x',              '2026-12-05 20:00:00')  // дубль — нет
  ], now, S);
  // сортировка: по номеру pay_mena, внутри — дольше висящие выше
  assert.deepStrictEqual(r.map(function(x){ return x.ticket.ticketId; }), ['3', '1', '2']);
  assert.strictEqual(r[0].hours, 124);
  assert.strictEqual(r[1].hours, 16);
  assert.strictEqual(r[2].hours, 24);
});

test('Младшие: по реальному справочнику', function(){
  assert.ok(D.isJunior('pay_mena_666'));   // Team A // Платежник MRU1
  assert.ok(D.isJunior('pay_mena_708'));   // Team B // Оператор Основа чатов БТ-ПС
  assert.ok(!D.isJunior('pay_mena_159'));  // L2 PS Group Lead
  assert.ok(!D.isJunior('pay_mena_442'));  // Monitoring
  assert.ok(!D.isJunior('pay_cm_mena_5'));
});

test('Часов без изменений: от последнего изменения до выгрузки', function(){
  var now = new Date('2026-12-06T12:00:00');
  assert.strictEqual(D.hoursSince('2026-12-06 09:30:00', now), 2.5);
  assert.strictEqual(D.hoursSince('', now), null);
  assert.strictEqual(D.hoursSince('мусор', now), null);
});

console.log('\n' + passed + ' тестов пройдено');
