/**
 * Daily GA4 → Google Sheet refresh (Google Apps Script; not part of the website build).
 * Aggregate figures only: no names, emails, client ids or addresses with query strings.
 *
 * Setup, from a Google account with Viewer access to the GA4 property (it owns the Sheet and the schedule):
 *  1. New Google Sheet → Extensions → Apps Script → paste this file over Code.gs.
 *  2. Services (+) → Google Analytics Data API → Add (it must be called AnalyticsData).
 *  3. Project settings → Time zone → Melbourne, to match the property. Check PROPERTY_ID below (GA4 → Admin → Property details; not the G-… id).
 *  4. Run `setup` once and approve the access it asks for: it fills the Sheet and schedules the daily refresh.
 *  5. Check the Status tab, then share the Sheet as Viewer.
 * GA4 must have lead_kind, lead_topic and checkout_product as event-scoped custom dimensions (Admin → Custom
 * definitions); they collect from the day they are registered. Until then those tabs show an error in Status.
 *
 * Each run replaces the last WINDOW_DAYS completed days, so late data is corrected, and keeps older rows as they were.
 * A tab whose query fails keeps its old rows and is named in Status.
 */
const PROPERTY_ID = '567520378'; // numbers only; the property reports in Melbourne time
const FIRST_DAY = '2026-12-01';    // the first run fills from here
const WINDOW_DAYS = 30;
const REFRESH_HOUR = 6;            // in the script's own timezone (Project settings)
const CURRENCY = 'AUD';

const event = name => ({ filter: { fieldName: 'eventName', stringFilter: { value: name } } });
// Tab → [heading, GA4 name] for dimensions (date first) and metrics
const TABS = {
  'Daily': {
    dims: [['Date', 'date']],
    mets: [['Visitors', 'activeUsers'], ['New visitors', 'newUsers'], ['Sessions', 'sessions'], ['Engaged sessions', 'engagedSessions'],
      ['Engagement rate', 'engagementRate'], ['Average session (seconds)', 'averageSessionDuration'], ['Engagement time (seconds)', 'userEngagementDuration'], ['Page views', 'screenPageViews']],
  },
  'Traffic sources': {
    dims: [['Date', 'date'], ['Channel', 'sessionDefaultChannelGroup'], ['Source', 'sessionSource'], ['Medium', 'sessionMedium'], ['Campaign', 'sessionCampaignName']],
    mets: [['Sessions', 'sessions'], ['Visitors', 'activeUsers'], ['Engaged sessions', 'engagedSessions']],
  },
  'Landing pages': {
    dims: [['Date', 'date'], ['Landing page', 'landingPage']],
    mets: [['Sessions', 'sessions'], ['Visitors', 'activeUsers'], ['Engaged sessions', 'engagedSessions'], ['Average session (seconds)', 'averageSessionDuration']],
  },
  'Pages': {
    dims: [['Date', 'date'], ['Page', 'pagePath']],
    mets: [['Views', 'screenPageViews'], ['Visitors', 'activeUsers'], ['Engagement time (seconds)', 'userEngagementDuration']],
  },
  // Clicks are not completed actions
  'Clicks - outbound': {
    dims: [['Date', 'date'], ['Page', 'pagePath'], ['Went to', 'linkDomain']],
    mets: [['Clicks', 'eventCount']], filter: event('click'),
  },
  'Clicks - buy buttons': {
    dims: [['Date', 'date'], ['Product', 'customEvent:checkout_product'], ['Page', 'pagePath']],
    mets: [['Clicks', 'eventCount']], filter: event('begin_checkout'),
  },
  // Completed actions. Kind: newsletter, waitlist, registration (free program), enquiry, invitation
  'Form submissions': {
    dims: [['Date', 'date'], ['Kind', 'customEvent:lead_kind'], ['Offer or topic', 'customEvent:lead_topic']],
    mets: [['Submissions', 'eventCount']], filter: event('generate_lead'),
  },
  // Revenue is the amount paid, GST included, as on the Stripe payment
  'Purchases': {
    dims: [['Date', 'date'], ['Transaction ID', 'transactionId'], ['Product', 'itemName'], ['Paid in', 'currencyCode']],
    mets: [['Quantity', 'itemsPurchased'], [`Revenue (${CURRENCY})`, 'itemRevenue']], filter: event('purchase'),
  },
};

function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'refresh').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('refresh').timeBased().everyDays(1).atHour(REFRESH_HOUR).create();
  refresh();
}

function refresh() {
  if (!/^\d+$/.test(PROPERTY_ID)) throw new Error('Set PROPERTY_ID to the numeric GA4 property id');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return; // another refresh is running
  const book = SpreadsheetApp.getActive();
  const props = PropertiesService.getDocumentProperties();
  const status = [], failed = [];
  let zone = '';
  Object.entries(TABS).forEach(([name, tab]) => {
    try {
      const sheet = book.getSheetByName(name) || book.insertSheet(name);
      const filled = sheet.getLastRow() > 1 || props.getProperty(`filled:${name}`);
      const got = report_(tab, filled ? `${WINDOW_DAYS}daysAgo` : FIRST_DAY);
      zone = got.zone || zone;
      write_(sheet, tab, got.rows, filled ? got.from : FIRST_DAY);
      props.setProperty(`filled:${name}`, 'yes');
      status.push([name, 'OK', `${got.rows.length} rows refreshed${got.withheld ? '; GA4 withheld some small figures (thresholding)' : ''}${got.other ? '; some rows grouped by GA4 as "(other)"' : ''}`]);
    } catch (e) {
      failed.push(name);
      status.push([name, 'FAILED', String(e.message || e).slice(0, 300)]);
    }
  });
  const now = new Date();
  if (!failed.length) props.setProperty('lastSuccess', now.toISOString());
  const last = props.getProperty('lastSuccess');
  const show = d => Utilities.formatDate(d, zone || 'UTC', "yyyy-MM-dd HH:mm 'UTC'XXX");
  const sheet = book.getSheetByName('Status') || book.insertSheet('Status', 0);
  const rows = [
    ['Last fully successful refresh', last ? show(new Date(last)) : 'none yet', ''],
    ['Last attempt', show(now), failed.length ? `Failed: ${failed.join(', ')}` : 'All tabs refreshed'],
    ['Reporting timezone (GA4 property)', zone, ''],
    ['Coverage', `${FIRST_DAY} to yesterday`, `The last ${WINDOW_DAYS} days are replaced on every run`],
    ['Currency', CURRENCY, 'Amount paid, GST included'],
    ['Note', 'Do not add up Visitors across days or rows: one person can appear in several.', 'GA4 can take 24–48 hours to settle a day.'],
    ['Note', 'Visitors who block Google Analytics are missing, buyers included. Stripe is the record of revenue.', ''],
    ['', '', ''], ['Tab', 'Result', 'Detail'], ...status,
  ];
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, 3).setNumberFormat('@').setValues(rows);
  SpreadsheetApp.flush();
  lock.releaseLock();
  if (failed.length) throw new Error(`Refresh incomplete: ${failed.join(', ')}`); // Google then emails the script's owner
}

/** Every row for a tab from `startDate` to yesterday, with dates as yyyy-mm-dd in the property's timezone. */
function report_(tab, startDate) {
  const rows = [], size = 100000;
  let zone = '', withheld = false, other = false, total = 0, offset = 0;
  do {
    const res = AnalyticsData.Properties.runReport({
      dateRanges: [{ startDate, endDate: 'yesterday' }],
      dimensions: tab.dims.map(d => ({ name: d[1] })), metrics: tab.mets.map(m => ({ name: m[1] })),
      dimensionFilter: tab.filter, currencyCode: CURRENCY, limit: size, offset,
      orderBys: [{ dimension: { dimensionName: 'date' } }],
    }, `properties/${PROPERTY_ID}`);
    const meta = res.metadata || {};
    zone = meta.timeZone || zone; withheld = withheld || !!meta.subjectToThresholding; other = other || !!meta.dataLossFromOtherRow;
    (res.rows || []).forEach(r => rows.push([
      ...r.dimensionValues.map((v, i) => (i ? v.value : v.value.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'))),
      ...r.metricValues.map(v => Number(v.value)),
    ]));
    total = res.rowCount || 0; offset += size;
  } while (offset < total);
  const from = Utilities.formatDate(new Date(Date.now() - WINDOW_DAYS * 864e5), zone || 'UTC', 'yyyy-MM-dd');
  return { rows, zone, withheld, other, from };
}

/** Keeps rows dated before `from`, puts the fresh ones after them. */
function write_(sheet, tab, fresh, from) {
  const head = [...tab.dims, ...tab.mets].map(c => c[0]);
  const old = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, head.length).getValues().filter(r => r[0] && String(r[0]) < from) : [];
  const rows = [head, ...old, ...fresh];
  sheet.clearContents();
  // Dimensions as plain text, so dates stay yyyy-mm-dd and nothing is read as a formula
  sheet.getRange(1, 1, rows.length, tab.dims.length).setNumberFormat('@');
  sheet.getRange(1, 1, rows.length, head.length).setValues(rows);
  sheet.setFrozenRows(1);
}
