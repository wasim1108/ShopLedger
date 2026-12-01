var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function assertFigures(order, expectedInvoice, expectedBilling) {
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var billing = pricing.computeTotals(order.items, order.coupon);

  assert.deepStrictEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total,
    lines: invoiceFigures.rows.map(function (row) {
      return { gross: row.line, gstPercent: row.gstPercent, tax: row.lineTax };
    })
  }, expectedInvoice, 'invoice figures');

  assert.deepStrictEqual({
    subtotal: billing.subtotal,
    discount: billing.discount,
    tax: billing.tax,
    cgst: billing.cgst,
    sgst: billing.sgst,
    total: billing.total,
    lines: billing.lines.map(function (line) {
      return { gross: line.gross, gstPercent: line.gstPercent, tax: line.tax };
    })
  }, expectedBilling, 'billing figures');
}

test('CURRENT BEHAVIOUR: #1001 invoice uses 5% and 12% HSN slabs without gstRate', function () {
  var order = {
    id: 1001,
    coupon: '',
    items: [
      { name: 'Rice', price: 100, qty: 2, hsn: '1006', gstRate: undefined },
      { name: 'Ghee', price: 400, qty: 1, hsn: '0405', gstRate: undefined }
    ]
  };

  var expected = {
    subtotal: 600,
    discount: 0,
    tax: 58,
    cgst: 29,
    sgst: 29,
    total: 658,
    lines: [
      { gross: 200, gstPercent: 5, tax: 10 },
      { gross: 400, gstPercent: 12, tax: 48 }
    ]
  };

  assertFigures(order, expected, expected);
});

test('CURRENT BEHAVIOUR: #1002 invoice applies SAVE10 before GST', function () {
  var order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', price: 100, qty: 3, hsn: '1006', gstRate: 5 },
      { name: 'Ghee', price: 400, qty: 1, hsn: '0405', gstRate: 12 }
    ]
  };

  var expected = {
    subtotal: 700,
    discount: 70,
    tax: 56.70,
    cgst: 28.35,
    sgst: 28.35,
    total: 686.70,
    lines: [
      { gross: 300, gstPercent: 5, tax: 13.50 },
      { gross: 400, gstPercent: 12, tax: 43.20 }
    ]
  };

  assertFigures(order, expected, expected);
});

test('CURRENT BEHAVIOUR: #1004 invoice honors the SAVE10 cap', function () {
  var order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { name: 'Tea', price: 560, qty: 4, hsn: '0902', gstRate: 18 }
    ]
  };

  var expected = {
    subtotal: 2240,
    discount: 150,
    tax: 376.20,
    cgst: 188.10,
    sgst: 188.10,
    total: 2466.20,
    lines: [{ gross: 2240, gstPercent: 18, tax: 376.20 }]
  };

  assertFigures(order, expected, expected);
});

test('CURRENT BEHAVIOUR: #1008 invoice matches billing for 18% items without a coupon', function () {
  var order = {
    id: 1008,
    coupon: '',
    items: [
      { name: 'Tea', price: 100, qty: 2, hsn: '0902', gstRate: undefined },
      { name: 'Coffee', price: 50, qty: 3, hsn: '0901', gstRate: 18 }
    ]
  };
  var expected = {
    subtotal: 350,
    discount: 0,
    tax: 63,
    cgst: 31.50,
    sgst: 31.50,
    total: 413,
    lines: [
      { gross: 200, gstPercent: 18, tax: 36 },
      { gross: 150, gstPercent: 18, tax: 27 }
    ]
  };

  assertFigures(order, expected, expected);
});

test('invoice matches checkout when SAVE10 is capped on mixed HSN slabs', function () {
  var order = {
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', price: 400, qty: 3, hsn: '1006' },
      { name: 'Ghee', price: 520, qty: 2, hsn: '0405' }
    ]
  };
  var expected = {
    subtotal: 2240,
    discount: 150,
    tax: 172.42,
    cgst: 86.21,
    sgst: 86.21,
    total: 2262.42,
    lines: [
      { gross: 1200, gstPercent: 5, tax: 55.98 },
      { gross: 1040, gstPercent: 12, tax: 116.44 }
    ]
  };

  assertFigures(order, expected, expected);

  var savedOrder = {
    coupon: 'DIWALI20',
    items: order.items,
    subtotal: 2240,
    discount: 400,
    tax: 151.80,
    total: 1991.80
  };
  var reprint = invoice.computeInvoiceFigures(savedOrder);

  assert.equal(reprint.discount, savedOrder.discount, 'recorded discount after coupon expiry');
  assert.equal(reprint.subtotal, savedOrder.subtotal);
  assert.equal(reprint.tax, savedOrder.tax);
  assert.equal(reprint.cgst, 75.90);
  assert.equal(reprint.sgst, 75.90);
  assert.equal(reprint.total, savedOrder.total);
  assert.deepStrictEqual(reprint.rows.map(function (row) {
    return row.lineTax;
  }), [49.29, 102.51]);
});
