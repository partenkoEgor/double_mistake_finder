// Запуск: node test/cntAfterApproved.test.js
'use strict';
var assert = require('assert');
var path = require('path');
var D = require(path.join(__dirname, '..', 'pay_mena_cnt_after_approved_finder.user.js'));
var fixture = require('./fixtures/history_22961178.json');

function row(date, status, admin, comment, internal){
  return {dateEdit:date, nameExternalStatus:status, nameInternalStatus:internal || '', commentSupport:comment || '', adminProcessedLogin:admin};
}
var passed = 0;
function test(name, fn){ fn(); passed++; console.log('  ✓ ' + name); }

test('статусы: Approved и Create new Transaction в любых вариантах написания', function(){
  ['Approved', 'Approved (M)', ' approved (m) '].forEach(function(s){ assert.ok(D.isApproved(s), s); });
  ['Sent for processing (M)', 'Not approved', '', null].forEach(function(s){ assert.ok(!D.isApproved(s), String(s)); });
  ['Create new Transaction', 'Create new transaction (M)', 'CREATE NEW TRANSACTION'].forEach(function(s){ assert.ok(D.isCnt(s), s); });
  ['Approved (M)', 'Create transaction', ''].forEach(function(s){ assert.ok(!D.isCnt(s), s); });
});

test('ошибка: Approved → позже Create new Transaction (порядок API новые сверху)', function(){
  var r = D.analyze([
    row('2026-11-02 12:00:00', 'Create new Transaction', 'pay_mena_646', 'новая'),
    row('2026-11-02 10:00:00', 'Approved (M)', 'Vodafone_Nivus_Team_1', '23739196863'),
    row('2026-11-01 09:00:00', 'Sent for processing (M)', 'pay_mena_442', '')
  ]);
  assert.strictEqual(r.isError, true);
  assert.strictEqual(r.episodes.length, 1);
  assert.strictEqual(r.episodes[0].approved.admin, 'Vodafone_Nivus_Team_1');
  assert.strictEqual(r.episodes[0].cnt.admin, 'pay_mena_646');
  assert.strictEqual(r.status, 'Create new Transaction');
});

test('не ошибка: Create new Transaction был ДО Approved', function(){
  var r = D.analyze([
    row('2026-11-01 09:00:00', 'Create new Transaction', 'pay_mena_1', ''),
    row('2026-11-02 10:00:00', 'Approved (M)', 'agent', '')
  ]);
  assert.strictEqual(r.isError, false);
  assert.strictEqual(r.episodes.length, 0);
});

test('не ошибка: Approved без Create new Transaction (реальная история 22961178)', function(){
  var r = D.analyze(fixture.data);
  assert.strictEqual(r.isError, false);
});

test('Create new Transaction во внутреннем статусе тоже считается', function(){
  var r = D.analyze([
    row('2026-11-02 10:00:00', 'Approved (M)', 'agent', ''),
    row('2026-11-02 11:00:00', 'Sent for processing (M)', 'pay_mena_5', '', 'Create new transaction')
  ]);
  assert.strictEqual(r.isError, true);
});

test('несколько CNT подряд после одного Approved — один эпизод; новый Approved → CNT — второй', function(){
  var r = D.analyze([
    row('2026-11-02 10:00:00', 'Approved (M)', 'a1', ''),
    row('2026-11-02 11:00:00', 'Create new Transaction', 'p1', ''),
    row('2026-11-02 11:05:00', 'Create new Transaction', 'p1', 'ещё раз'),
    row('2026-11-03 10:00:00', 'Approved', 'a2', ''),
    row('2026-11-03 12:00:00', 'In progress', 'p2', ''),
    row('2026-11-03 13:00:00', 'Create new Transaction (M)', 'p3', '')
  ]);
  assert.strictEqual(r.episodes.length, 2);
  assert.strictEqual(r.episodes[0].cnt.date, '2026-11-02 11:00:00');
  assert.strictEqual(r.episodes[1].approved.admin, 'a2');
  assert.strictEqual(r.episodes[1].cnt.admin, 'p3');
});

test('одинаковая дата: порядок берётся из API (новые сверху)', function(){
  var r = D.analyze([
    row('2026-11-02 10:00:00', 'Create new Transaction', 'p1', ''),
    row('2026-11-02 10:00:00', 'Approved (M)', 'a1', '')
  ]);
  assert.strictEqual(r.isError, true);
});

test('дубли записей API не создают лишних эпизодов; пустая история — null', function(){
  var a = row('2026-11-02 10:00:00', 'Approved (M)', 'a1', ''), c = row('2026-11-02 11:00:00', 'Create new Transaction', 'p1', '');
  assert.strictEqual(D.analyze([c, c, a, a]).episodes.length, 1);
  assert.strictEqual(D.analyze([]), null);
  assert.strictEqual(D.analyze(null), null);
});

test('Credited to another account (M) → Create new transaction (M) — тоже ошибка', function(){
  assert.ok(D.isCredited('Credited to another account (M)'));
  assert.ok(D.isFinal('Credited to another account'));
  assert.ok(!D.isFinal('Sent for processing (M)'));
  var r = D.analyze([
    row('2026-11-02 12:00:00', 'Create new transaction (M)', 'pay_mena_7', ''),
    row('2026-11-02 10:00:00', 'Credited to another account (M)', 'agent', '')
  ]);
  assert.strictEqual(r.episodes.length, 1);
  assert.strictEqual(r.episodes[0].approved.status, 'Credited to another account (M)');
  assert.strictEqual(D.analyze([
    row('2026-11-02 10:00:00', 'Create new transaction (M)', 'p', ''),
    row('2026-11-02 12:00:00', 'Credited to another account (M)', 'agent', '')
  ]).isError, false);
});

console.log('\n' + passed + ' тестов пройдено');
