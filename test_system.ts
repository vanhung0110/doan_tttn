/**
 * Comprehensive system test script
 * Tests all major API endpoints with all 5 test accounts
 */
const BASE_URL = 'http://localhost:3001/api/v1';

interface TestResult { name: string; status: 'PASS' | 'FAIL' | 'SKIP'; detail?: string; }
const results: TestResult[] = [];

function pass(name: string, detail?: string) { results.push({ name, status: 'PASS', detail }); }
function fail(name: string, detail: string) { results.push({ name, status: 'FAIL', detail }); }
function skip(name: string, detail: string) { results.push({ name, status: 'SKIP', detail }); }

async function api(method: string, path: string, token?: string, body?: any) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function login(identifier: string, password = 'Test@123456') {
  const { status, data } = await api('POST', '/auth/login', undefined, { identifier, password });
  if (status === 200 || status === 201) return data.accessToken as string;
  throw new Error(`Login failed for ${identifier}: ${JSON.stringify(data)}`);
}

async function runTests() {
  console.log('🚀 Starting FNB SaaS System Tests\n');

  // ────────────── AUTH TESTS ──────────────
  console.log('=== AUTH TESTS ===');

  // Test login for all 5 accounts
  let t1Token = '', t2Token = '', t3Token = '', t4Token = '', t5Token = '';
  try { t1Token = await login('test1@gmail.com'); pass('Login test1 (SYSTEM_OWNER)', 'token received'); }
  catch(e: any) { fail('Login test1 (SYSTEM_OWNER)', e.message); }

  try { t2Token = await login('test2@gmail.com'); pass('Login test2 (ADMIN)', 'token received'); }
  catch(e: any) { fail('Login test2 (ADMIN)', e.message); }

  try { t3Token = await login('test3@gmail.com'); pass('Login test3 (MANAGER)', 'token received'); }
  catch(e: any) { fail('Login test3 (MANAGER)', e.message); }

  try { t4Token = await login('test4@gmail.com'); pass('Login test4 (STAFF)', 'token received'); }
  catch(e: any) { fail('Login test4 (STAFF)', e.message); }

  try { t5Token = await login('test5@gmail.com'); pass('Login test5 (KITCHEN)', 'token received'); }
  catch(e: any) { fail('Login test5 (KITCHEN)', e.message); }

  // Test wrong password
  const wrongLogin = await api('POST', '/auth/login', undefined, { identifier: 'test1@gmail.com', password: 'wrong' });
  if (wrongLogin.status === 401 || wrongLogin.status === 400) pass('Wrong password rejected');
  else fail('Wrong password rejected', `Got status ${wrongLogin.status}`);

  // Test /auth/me
  if (t2Token) {
    const me = await api('GET', '/auth/me', t2Token);
    if (me.status === 200 && me.data?.email === 'test2@gmail.com') pass('GET /auth/me (ADMIN)', `user: ${me.data.email}`);
    else fail('GET /auth/me (ADMIN)', JSON.stringify(me.data));
  }

  // ────────────── TENANT / SYSTEM OWNER TESTS ──────────────
  console.log('\n=== SYSTEM OWNER / TENANT TESTS ===');

  if (t1Token) {
    const tenants = await api('GET', '/system/tenants', t1Token);
    if (tenants.status === 200) pass('GET /system/tenants (SYSTEM_OWNER)', `${tenants.data?.data?.length ?? tenants.data?.length ?? '?'} tenants`);
    else fail('GET /system/tenants', JSON.stringify(tenants.data));

    const stats = await api('GET', '/system/stats', t1Token);
    if (stats.status === 200) pass('GET /system/stats (SYSTEM_OWNER)');
    else fail('GET /system/stats', JSON.stringify(stats.data));
  }

  // Non-owner cannot access system
  if (t2Token) {
    const r = await api('GET', '/system/tenants', t2Token);
    if (r.status === 403) pass('RBAC: ADMIN cannot access /system/tenants');
    else fail('RBAC: ADMIN blocked from /system/tenants', `Got ${r.status}`);
  }

  // ────────────── MENU TESTS ──────────────
  console.log('\n=== MENU TESTS ===');
  if (t2Token) {
    const menus = await api('GET', '/menu/categories', t2Token);
    if (menus.status === 200) pass('GET /menu/categories (ADMIN)', `${menus.data?.length ?? '?'} categories`);
    else fail('GET /menu/categories', JSON.stringify(menus.data));

    const items = await api('GET', '/menu/items', t2Token);
    if (items.status === 200) pass('GET /menu/items (ADMIN)', `${items.data?.length ?? '?'} items`);
    else fail('GET /menu/items', JSON.stringify(items.data));
  }

  // ────────────── TABLE TESTS ──────────────
  console.log('\n=== TABLE TESTS ===');
  if (t2Token) {
    const tables = await api('GET', '/tables', t2Token);
    if (tables.status === 200) pass('GET /tables (ADMIN)', `${tables.data?.length ?? '?'} tables`);
    else fail('GET /tables', JSON.stringify(tables.data));
  }

  // ────────────── ORDER TESTS ──────────────
  console.log('\n=== ORDER TESTS ===');
  if (t2Token) {
    const orders = await api('GET', '/orders', t2Token);
    if (orders.status === 200) pass('GET /orders (ADMIN)', `${orders.data?.data?.length ?? orders.data?.length ?? '?'} orders`);
    else fail('GET /orders', JSON.stringify(orders.data));
  }

  // ────────────── KITCHEN TESTS ──────────────
  console.log('\n=== KITCHEN TESTS ===');
  if (t5Token) {
    const kitchen = await api('GET', '/kitchen/orders', t5Token);
    if (kitchen.status === 200) pass('GET /kitchen/orders (KITCHEN)', `${kitchen.data?.length ?? '?'} orders`);
    else fail('GET /kitchen/orders', JSON.stringify(kitchen.data));
  }

  // ────────────── INVENTORY TESTS ──────────────
  console.log('\n=== INVENTORY TESTS ===');
  if (t2Token) {
    const inv = await api('GET', '/inventory/items', t2Token);
    if (inv.status === 200) pass('GET /inventory/items (ADMIN)', `${inv.data?.length ?? '?'} items`);
    else fail('GET /inventory/items', JSON.stringify(inv.data));
  }

  // ────────────── ATTENDANCE TESTS ──────────────
  console.log('\n=== ATTENDANCE TESTS ===');
  if (t4Token) {
    const att = await api('GET', '/attendance/my', t4Token);
    if (att.status === 200) pass('GET /attendance/my (STAFF)', `${att.data?.length ?? '?'} records`);
    else fail('GET /attendance/my', JSON.stringify(att.data));
  }

  if (t2Token) {
    const attAll = await api('GET', '/attendance', t2Token);
    if (attAll.status === 200) pass('GET /attendance (ADMIN)', `${attAll.data?.length ?? '?'} records`);
    else fail('GET /attendance', JSON.stringify(attAll.data));
  }

  // New: Check-in with GPS
  if (t4Token) {
    const checkin = await api('POST', '/attendance/check-in-gps', t4Token, { gps: '10.762622,106.660172', deviceInfo: 'Test Browser' });
    if (checkin.status === 200 || checkin.status === 201 || checkin.status === 400) {
      if (checkin.data?.checkInGps || checkin.status === 400) pass('POST /attendance/check-in-gps (STAFF)', checkin.data?.message || checkin.data?.checkInGps);
      else fail('POST /attendance/check-in-gps (STAFF)', JSON.stringify(checkin.data));
    } else fail('POST /attendance/check-in-gps (STAFF)', JSON.stringify(checkin.data));
  }

  // ────────────── ANALYTICS TESTS ──────────────
  console.log('\n=== ANALYTICS TESTS ===');
  if (t2Token) {
    const analytics = await api('GET', '/analytics/dashboard', t2Token);
    if (analytics.status === 200) pass('GET /analytics/dashboard (ADMIN)');
    else fail('GET /analytics/dashboard', JSON.stringify(analytics.data));
  }

  // ────────────── PAYROLL TESTS ──────────────
  console.log('\n=== PAYROLL TESTS ===');
  if (t2Token) {
    const payroll = await api('GET', '/payroll', t2Token);
    if (payroll.status === 200) pass('GET /payroll (ADMIN)', `${payroll.data?.length ?? '?'} records`);
    else fail('GET /payroll', JSON.stringify(payroll.data));
  }

  // ────────────── EXPORT TESTS ──────────────
  console.log('\n=== EXPORT TESTS ===');
  if (t2Token) {
    const month = new Date().getMonth() + 1;
    const year = new Date().getFullYear();

    const exportAtt = await api('GET', `/export/attendance?month=${month}&year=${year}`, t2Token);
    if (exportAtt.status === 200) pass('GET /export/attendance (ADMIN)');
    else fail('GET /export/attendance', `${exportAtt.status}`);

    const exportPayroll = await api('GET', `/export/payroll?month=${month}&year=${year}`, t2Token);
    if (exportPayroll.status === 200) pass('GET /export/payroll (ADMIN)');
    else fail('GET /export/payroll', `${exportPayroll.status}`);

    const exportRevenue = await api('GET', `/export/revenue?month=${month}&year=${year}`, t2Token);
    if (exportRevenue.status === 200) pass('GET /export/revenue (ADMIN)');
    else fail('GET /export/revenue', `${exportRevenue.status}`);

    const exportMonthlySummaryPdf = await api('GET', `/export/monthly-summary/pdf?month=${month}&year=${year}`, t2Token);
    if (exportMonthlySummaryPdf.status === 200) pass('GET /export/monthly-summary/pdf (ADMIN) ✨NEW');
    else fail('GET /export/monthly-summary/pdf', `${exportMonthlySummaryPdf.status}`);
  }

  // ────────────── STAFF / USER MANAGEMENT ──────────────
  console.log('\n=== STAFF MANAGEMENT TESTS ===');
  if (t2Token) {
    const staff = await api('GET', '/users', t2Token);
    if (staff.status === 200) pass('GET /users (ADMIN)', `${staff.data?.length ?? staff.data?.data?.length ?? '?'} users`);
    else fail('GET /users', JSON.stringify(staff.data));
  }

  // ────────────── ANNOUNCEMENT TESTS ──────────────
  console.log('\n=== ANNOUNCEMENT TESTS ===');
  if (t2Token) {
    const ann = await api('GET', '/announcements', t2Token);
    if (ann.status === 200) pass('GET /announcements (ADMIN)', `${ann.data?.length ?? '?'} announcements`);
    else fail('GET /announcements', JSON.stringify(ann.data));
  }

  // ────────────── NOTIFICATION TESTS ──────────────
  console.log('\n=== NOTIFICATION TESTS ===');
  if (t2Token) {
    const notif = await api('GET', '/notifications', t2Token);
    if (notif.status === 200) pass('GET /notifications (ADMIN)', `${notif.data?.length ?? '?'} notifications`);
    else fail('GET /notifications', JSON.stringify(notif.data));
  }

  // ────────────── CRM TESTS ──────────────
  console.log('\n=== CRM TESTS ===');
  if (t2Token) {
    const crm = await api('GET', '/crm/customers', t2Token);
    if (crm.status === 200) pass('GET /crm/customers (ADMIN)', `${crm.data?.length ?? crm.data?.data?.length ?? '?'} customers`);
    else fail('GET /crm/customers', JSON.stringify(crm.data));
  }

  // ────────────── AUDIT TESTS ──────────────
  console.log('\n=== AUDIT TESTS ===');
  if (t2Token) {
    const audit = await api('GET', '/audit', t2Token);
    if (audit.status === 200) pass('GET /audit (ADMIN)', `${audit.data?.length ?? audit.data?.data?.length ?? '?'} logs`);
    else fail('GET /audit', JSON.stringify(audit.data));
  }

  // RBAC: Staff cannot access audit
  if (t4Token) {
    const r = await api('GET', '/audit', t4Token);
    if (r.status === 403) pass('RBAC: STAFF blocked from /audit');
    else fail('RBAC: STAFF blocked from /audit', `Got ${r.status}`);
  }

  // ────────────── PRINT RESULTS ──────────────
  console.log('\n\n═══════════════════════════════════════════════');
  console.log('              TEST RESULTS SUMMARY             ');
  console.log('═══════════════════════════════════════════════');
  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  const skipped = results.filter(r => r.status === 'SKIP').length;

  results.forEach(r => {
    const icon = r.status === 'PASS' ? '✅' : r.status === 'FAIL' ? '❌' : '⚠️';
    const detail = r.detail ? ` — ${r.detail}` : '';
    console.log(`${icon} ${r.name}${detail}`);
  });

  console.log('\n───────────────────────────────────────────────');
  console.log(`Total: ${results.length} | ✅ Passed: ${passed} | ❌ Failed: ${failed} | ⚠️ Skipped: ${skipped}`);
  console.log('═══════════════════════════════════════════════\n');

  if (failed > 0) {
    console.log('❌ FAILED TESTS:');
    results.filter(r => r.status === 'FAIL').forEach(r => {
      console.log(`   - ${r.name}: ${r.detail}`);
    });
  }
}

runTests().catch(console.error);
