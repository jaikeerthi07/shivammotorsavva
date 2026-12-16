import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  FaMotorcycle,
  FaPlus,
  FaTrash,
  FaSave,
  FaPrint,
  FaRedo,
  FaCheckCircle,
  FaExclamationCircle,
  FaWrench,
} from 'react-icons/fa';

const API_BASE = `${(process.env.REACT_APP_API_URL !== undefined ? process.env.REACT_APP_API_URL : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? window.location.origin : 'http://localhost:5000'))}/api`;

const BIKE_SERVICE_CATEGORIES = [
  'Periodic Service',
  'Engine & Oil',
  'Brake & Clutch',
  'Electrical & Meter',
  'Body, Paint & Wash',
  'Tyre & Wheel',
  'Chain & Sprocket',
  'Lathe & Welding',
  'Other',
];

const BIKE_SERVICE_PRESETS = [
  { name: 'General Bike Service', category: 'Periodic Service', price: 450, gstRate: 18 },
  { name: 'Engine Oil Change', category: 'Engine & Oil', price: 400, gstRate: 18 },
  { name: 'Water Wash & Foam Wash', category: 'Body, Paint & Wash', price: 200, gstRate: 18 },
  { name: 'Teflon / Body Coating', category: 'Body, Paint & Wash', price: 350, gstRate: 18 },
  { name: 'Disk Pad Replacement', category: 'Brake & Clutch', price: 150, gstRate: 18 },
  { name: 'Clutch / Brake Lever', category: 'Brake & Clutch', price: 415, gstRate: 18 },
  { name: 'Meter Service', category: 'Electrical & Meter', price: 300, gstRate: 18 },
  { name: 'Chain & Sprocket Service', category: 'Chain & Sprocket', price: 250, gstRate: 18 },
  { name: 'Paint / Spray Touch-up', category: 'Body, Paint & Wash', price: 200, gstRate: 18 },
  { name: 'Stickering', category: 'Body, Paint & Wash', price: 250, gstRate: 18 },
  { name: 'Welding & Lathe Work', category: 'Lathe & Welding', price: 300, gstRate: 18 },
  { name: 'Tyre / Puncture Service', category: 'Tyre & Wheel', price: 150, gstRate: 18 },
  { name: 'Seat Cover', category: 'Body, Paint & Wash', price: 350, gstRate: 18 },
  { name: 'Key Shop / Lock Set', category: 'Electrical & Meter', price: 250, gstRate: 18 },
];

const BikeService = () => {
  // Bike & Customer details
  const [vehicleNo, setVehicleNo] = useState('');
  const [bikeModel, setBikeModel] = useState('');
  const [odometerKm, setOdometerKm] = useState('');
  const [mechanicName, setMechanicName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  // Custom service entry
  const [serviceName, setServiceName] = useState('');
  const [serviceCategory, setServiceCategory] = useState('Periodic Service');
  const [servicePrice, setServicePrice] = useState('');
  const [serviceGst, setServiceGst] = useState('18');
  const [serviceDesc, setServiceDesc] = useState('');

  // Bill items & payment
  const [items, setItems] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState('amount');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAmount, setPaidAmount] = useState('');

  // Recent bike service bills
  const [recentBills, setRecentBills] = useState([]);
  const [savedBillNumber, setSavedBillNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchRecentBills = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/service-bills`);
      setRecentBills(res.data?.bills || []);
    } catch (err) {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchRecentBills();
  }, [fetchRecentBills]);

  const addPresetService = (preset) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.serviceName === preset.name);
      if (existingIdx >= 0) {
        return prev.map((row, idx) =>
          idx === existingIdx ? { ...row, quantity: row.quantity + 1 } : row
        );
      }
      return [
        ...prev,
        {
          serviceName: preset.name,
          category: preset.category,
          price: preset.price,
          gstRate: preset.gstRate,
          quantity: 1,
          description: '',
        },
      ];
    });
  };

  const addCustomService = (e) => {
    e.preventDefault();
    if (!serviceName.trim()) {
      setError('Enter a bike service name.');
      return;
    }
    const price = parseFloat(servicePrice);
    if (!Number.isFinite(price) || price < 0) {
      setError('Enter a valid service price.');
      return;
    }
    setError('');
    setItems((prev) => [
      ...prev,
      {
        serviceName: serviceName.trim(),
        category: serviceCategory,
        price,
        gstRate: parseFloat(serviceGst) || 0,
        quantity: 1,
        description: serviceDesc.trim(),
      },
    ]);
    setServiceName('');
    setServicePrice('');
    setServiceDesc('');
  };

  const updateItemField = (idx, field, value) => {
    setItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const removeItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = items.reduce(
    (sum, it) => sum + (parseFloat(it.price) || 0) * (parseInt(it.quantity, 10) || 1),
    0
  );
  const totalGst = items.reduce((sum, it) => {
    const line = (parseFloat(it.price) || 0) * (parseInt(it.quantity, 10) || 1);
    return sum + (line * (parseFloat(it.gstRate) || 0)) / 100;
  }, 0);
  const discountVal =
    discountType === 'percentage'
      ? (subtotal * (parseFloat(discount) || 0)) / 100
      : Math.min(parseFloat(discount) || 0, subtotal);
  const grandTotal = Math.max(0, subtotal + totalGst - discountVal);

  const resetForm = () => {
    setVehicleNo('');
    setBikeModel('');
    setOdometerKm('');
    setMechanicName('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setItems([]);
    setDiscount(0);
    setPaidAmount('');
    setSavedBillNumber('');
    setError('');
    setSuccess('');
  };

  const handleSaveBill = async () => {
    setError('');
    setSuccess('');
    if (!customerName.trim()) {
      setError('Customer name is required.');
      return;
    }
    if (!vehicleNo.trim()) {
      setError('Bike Registration Number is required.');
      return;
    }
    if (items.length === 0) {
      setError('Add at least one bike service item.');
      return;
    }

    const bikeNotes = [
      `Bike Reg: ${vehicleNo.trim()}`,
      bikeModel.trim() ? `Model: ${bikeModel.trim()}` : null,
      odometerKm.trim() ? `KM: ${odometerKm.trim()}` : null,
      mechanicName.trim() ? `Mechanic: ${mechanicName.trim()}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const payload = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      discount: parseFloat(discount) || 0,
      discountType,
      paymentMethod,
      paidAmount: paidAmount === '' ? grandTotal : parseFloat(paidAmount) || 0,
      notes: bikeNotes,
      items: items.map((it) => ({
        serviceName: it.serviceName,
        category: it.category,
        price: parseFloat(it.price) || 0,
        gstRate: parseFloat(it.gstRate) || 0,
        quantity: parseInt(it.quantity, 10) || 1,
        description: it.description || bikeNotes,
      })),
    };

    setSaving(true);
    try {
      const res = await axios.post(`${API_BASE}/service-bills`, payload);
      const billNo = res.data?.bill?.billNumber || res.data?.bill?.bill_number || res.data?.bill_number || 'Saved';
      setSavedBillNumber(billNo);
      setSuccess(`Bike Service Bill (${billNo}) created successfully.`);
      fetchRecentBills();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save bike service bill.');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadAndPrint = async (billId) => {
    try {
      const res = await axios.get(`${API_BASE}/service-bills/${billId}`);
      const b = res.data?.bill;
      const loadedItems = res.data?.items || [];
      if (b) {
        setSavedBillNumber(b.billNumber || '');
        setCustomerName(b.customerName || '');
        setCustomerPhone(b.customerPhone || '');
        setCustomerEmail(b.customerEmail || '');
        setPaymentMethod(b.paymentMethod || 'cash');
        setDiscount(b.discount || 0);
        setDiscountType(b.discountType || 'amount');
        setPaidAmount(b.paidAmount !== undefined ? String(b.paidAmount) : '');
        const desc = loadedItems[0]?.serviceDescription || '';
        const regMatch = desc.match(/Bike Reg:\s*([^|]+)/i);
        const modelMatch = desc.match(/Model:\s*([^|]+)/i);
        const kmMatch = desc.match(/KM:\s*([^|]+)/i);
        const mechMatch = desc.match(/Mechanic:\s*([^|]+)/i);
        if (regMatch) setVehicleNo(regMatch[1].trim());
        if (modelMatch) setBikeModel(modelMatch[1].trim());
        if (kmMatch) setOdometerKm(kmMatch[1].trim());
        if (mechMatch) setMechanicName(mechMatch[1].trim());
        if (loadedItems.length > 0) {
          setItems(
            loadedItems.map((it) => ({
              serviceName: it.serviceName || '',
              category: it.category || 'Periodic Service',
              price: it.price || 0,
              gstRate: it.gstRate || 0,
              quantity: it.quantity || 1,
              description: it.serviceDescription || '',
            }))
          );
        }
        setTimeout(() => window.print(), 200);
      }
    } catch (err) {
      setError('Failed to load service bill for printing.');
    }
  };

  return (
    <div style={styles.page}>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #bike-service-printable, #bike-service-printable * { visibility: visible; }
          #bike-service-printable {
            position: absolute; left: 0; top: 0; width: 100%;
            background: #ffffff !important; color: #000000 !important;
          }
          .no-print { display: none !important; }
          #bike-service-printable input, #bike-service-printable select {
            background: transparent !important; color: #000000 !important;
            border-color: #333333 !important;
          }
          #bike-service-printable th, #bike-service-printable td {
            border: 1px solid #333333 !important; color: #000000 !important;
            background: #ffffff !important;
          }
        }
      `}</style>

      <div style={styles.topBar} className="no-print">
        <div>
          <h2 style={styles.heading}>
            <FaMotorcycle style={{ color: '#4da6ff' }} /> SHIVAM MOTO — BIKE SERVICE
          </h2>
          <p style={styles.subheading}>
            Two-Wheeler Periodic Maintenance, Spares, Wash &amp; Repair Billing
          </p>
        </div>
        <div style={styles.actionGroup}>
          <button type="button" onClick={resetForm} style={styles.secondaryBtn}>
            <FaRedo /> New Bike Service
          </button>
          <button type="button" onClick={() => window.print()} style={styles.infoBtn}>
            <FaPrint /> Print Bill
          </button>
          <button
            type="button"
            onClick={handleSaveBill}
            disabled={saving}
            style={styles.primaryBtn}
          >
            <FaSave /> {saving ? 'Saving...' : 'Save Service Bill'}
          </button>
        </div>
      </div>

      {error && (
        <div style={styles.errorBanner} className="no-print">
          <FaExclamationCircle /> {error}
        </div>
      )}
      {success && (
        <div style={{ ...styles.successBanner, justifyContent: 'space-between' }} className="no-print">
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FaCheckCircle /> {success}
          </span>
          <button type="button" onClick={() => window.print()} style={styles.infoBtn}>
            <FaPrint /> Print Bill Now
          </button>
        </div>
      )}

      <div id="bike-service-printable" style={styles.card}>
        <div style={styles.sheetHeader}>
          <img
            src="/sm-logo.png"
            alt="Shivam Motors Logo"
            style={{
              maxWidth: '160px',
              maxHeight: '80px',
              objectFit: 'contain',
              display: 'block',
              margin: '0 auto 8px auto',
              background: 'transparent',
            }}
          />
          <div style={styles.sheetBrand}>SHIVAM MOTO — BIKE SERVICE CENTER</div>
          {savedBillNumber && (
            <div style={{ color: '#4ade80', fontSize: '13px', fontWeight: 700, marginTop: '4px' }}>
              Bill No: {savedBillNumber}
            </div>
          )}
        </div>

        {/* Bike & Customer Details */}
        <div style={styles.grid4}>
          <div style={styles.field}>
            <label style={styles.label}>Bike Reg. No *</label>
            <input
              type="text"
              placeholder="e.g. TN 29 AE 1014"
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Bike Brand &amp; Model</label>
            <input
              type="text"
              placeholder="e.g. Royal Enfield Meteor 350"
              value={bikeModel}
              onChange={(e) => setBikeModel(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Odometer (KM)</label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 12500"
              value={odometerKm}
              onChange={(e) => setOdometerKm(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Mechanic Name</label>
            <input
              type="text"
              placeholder="Assigned mechanic"
              value={mechanicName}
              onChange={(e) => setMechanicName(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Customer Name *</label>
            <input
              type="text"
              placeholder="Customer full name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Phone Number</label>
            <input
              type="text"
              placeholder="10-digit mobile"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Email (Optional)</label>
            <input
              type="email"
              placeholder="customer@example.com"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              style={styles.input}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>
        </div>

        {/* Quick-Pick Bike Services */}
        <div style={styles.presetBox} className="no-print">
          <div style={styles.presetTitle}>
            <FaWrench /> Quick-Add Bike Services
          </div>
          <div style={styles.presetGrid}>
            {BIKE_SERVICE_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => addPresetService(p)}
                style={styles.presetBtn}
              >
                <span>+ {p.name}</span>
                <span style={{ color: '#4ade80', fontWeight: 700 }}>₹{p.price}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Bike Service Entry */}
        <form onSubmit={addCustomService} style={styles.customForm} className="no-print">
          <input
            type="text"
            placeholder="Custom bike service / spare name"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            style={styles.input}
          />
          <select
            value={serviceCategory}
            onChange={(e) => setServiceCategory(e.target.value)}
            style={styles.input}
          >
            {BIKE_SERVICE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Price (₹)"
            value={servicePrice}
            onChange={(e) => setServicePrice(e.target.value)}
            style={styles.input}
          />
          <input
            type="number"
            min="0"
            max="28"
            placeholder="GST %"
            value={serviceGst}
            onChange={(e) => setServiceGst(e.target.value)}
            style={styles.input}
          />
          <button type="submit" style={styles.addBtn}>
            <FaPlus /> Add Service
          </button>
        </form>

        {/* Selected Bike Services Table */}
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>Bike Service / Work</th>
                <th style={styles.th}>Category</th>
                <th style={styles.th}>Qty</th>
                <th style={styles.th}>Price (₹)</th>
                <th style={styles.th}>GST %</th>
                <th style={styles.th}>Line Total (₹)</th>
                <th style={styles.th} className="no-print"></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8' }}>
                    Click a Quick-Add Bike Service above or add a custom service.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => {
                  const qty = parseInt(it.quantity, 10) || 1;
                  const price = parseFloat(it.price) || 0;
                  const gst = parseFloat(it.gstRate) || 0;
                  const lineTotal = price * qty * (1 + gst / 100);
                  return (
                    <tr key={idx}>
                      <td style={styles.td}>{idx + 1}</td>
                      <td style={styles.td}>{it.serviceName}</td>
                      <td style={styles.td}>{it.category}</td>
                      <td style={{ ...styles.td, width: '75px' }}>
                        <input
                          type="number"
                          min="1"
                          value={it.quantity}
                          onChange={(e) => updateItemField(idx, 'quantity', e.target.value)}
                          style={styles.cellInput}
                        />
                      </td>
                      <td style={{ ...styles.td, width: '110px' }}>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={it.price}
                          onChange={(e) => updateItemField(idx, 'price', e.target.value)}
                          style={styles.cellInput}
                        />
                      </td>
                      <td style={{ ...styles.td, width: '80px' }}>
                        <input
                          type="number"
                          min="0"
                          max="28"
                          value={it.gstRate}
                          onChange={(e) => updateItemField(idx, 'gstRate', e.target.value)}
                          style={styles.cellInput}
                        />
                      </td>
                      <td style={{ ...styles.td, fontWeight: 600 }}>₹ {lineTotal.toFixed(2)}</td>
                      <td style={styles.td} className="no-print">
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          style={styles.iconDeleteBtn}
                        >
                          <FaTrash />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Totals Summary */}
        <div style={styles.summaryRow}>
          <div style={styles.discountBox} className="no-print">
            <div style={styles.field}>
              <label style={styles.label}>Discount</label>
              <input
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                style={styles.input}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                style={styles.input}
              >
                <option value="amount">₹ Amount</option>
                <option value="percentage">% Percent</option>
              </select>
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Paid Amount (₹)</label>
              <input
                type="number"
                min="0"
                placeholder={grandTotal.toFixed(2)}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.totalsCard}>
            <div style={styles.totalLine}>
              <span>Subtotal:</span>
              <span>₹ {subtotal.toFixed(2)}</span>
            </div>
            <div style={styles.totalLine}>
              <span>GST:</span>
              <span>₹ {totalGst.toFixed(2)}</span>
            </div>
            <div style={styles.totalLine}>
              <span>Discount:</span>
              <span>- ₹ {discountVal.toFixed(2)}</span>
            </div>
            <div style={{ ...styles.totalLine, fontSize: '18px', fontWeight: 800, color: '#4ade80' }}>
              <span>Grand Total:</span>
              <span>₹ {grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Bike Service Bills */}
      <div style={styles.card} className="no-print">
        <h3 style={{ margin: '0 0 12px', fontSize: '16px', color: '#f8fafc' }}>
          Recent Service Bills ({recentBills.length})
        </h3>
        {recentBills.length === 0 ? (
          <p style={{ color: '#94a3b8', margin: 0 }}>No service bills recorded yet.</p>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Bill No</th>
                  <th style={styles.th}>Customer</th>
                  <th style={styles.th}>Phone</th>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Total (₹)</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentBills.slice(0, 10).map((b) => (
                  <tr key={b.id || b.billNumber || b.bill_number}>
                    <td style={{ ...styles.td, fontWeight: 600, color: '#4da6ff' }}>
                      {b.billNumber || b.bill_number}
                    </td>
                    <td style={styles.td}>{b.customerName || b.customer_name}</td>
                    <td style={styles.td}>{b.customerPhone || b.customer_phone || '-'}</td>
                    <td style={styles.td}>
                      {b.createdAt ? new Date(b.createdAt).toLocaleString() : '-'}
                    </td>
                    <td style={{ ...styles.td, fontWeight: 600 }}>
                      ₹ {Number(b.total ?? b.total_amount ?? 0).toFixed(2)}
                    </td>
                    <td style={styles.td}>{b.paymentStatus || b.payment_status || 'paid'}</td>
                    <td style={styles.td}>
                      <button
                        type="button"
                        onClick={() => handleLoadAndPrint(b.id)}
                        style={{ ...styles.infoBtn, padding: '4px 10px', fontSize: '12px' }}
                      >
                        <FaPrint /> Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  page: {
    color: '#e2e8f0',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '18px',
  },
  heading: {
    margin: 0,
    fontSize: '22px',
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: '#f8fafc',
  },
  subheading: {
    margin: '4px 0 0',
    fontSize: '13px',
    color: '#94a3b8',
  },
  actionGroup: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
  primaryBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: '#2563eb',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '9px 16px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  secondaryBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: '#334155',
    color: '#e2e8f0',
    border: '1px solid #475569',
    borderRadius: '8px',
    padding: '9px 14px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  infoBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: '#0ea5e9',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '9px 14px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  errorBanner: {
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid #ef4444',
    color: '#fca5a5',
    padding: '10px 14px',
    borderRadius: '8px',
    marginBottom: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  successBanner: {
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid #22c55e',
    color: '#86efac',
    padding: '10px 14px',
    borderRadius: '8px',
    marginBottom: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  card: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '20px',
  },
  sheetHeader: {
    textAlign: 'center',
    borderBottom: '2px solid #334155',
    paddingBottom: '10px',
    marginBottom: '16px',
  },
  sheetBrand: {
    fontSize: '18px',
    fontWeight: 800,
    letterSpacing: '1.5px',
    color: '#4da6ff',
  },
  grid4: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
    marginBottom: '16px',
  },
  field: { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: {
    fontSize: '11px',
    fontWeight: 700,
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  input: {
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    color: '#f8fafc',
    padding: '8px 11px',
    fontSize: '14px',
    outline: 'none',
  },
  presetBox: {
    background: '#0f172a',
    border: '1px dashed #334155',
    borderRadius: '10px',
    padding: '12px',
    marginBottom: '14px',
  },
  presetTitle: {
    fontSize: '13px',
    fontWeight: 700,
    color: '#cbd5e1',
    marginBottom: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  presetGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
    gap: '8px',
  },
  presetBtn: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: '#1e293b',
    color: '#e2e8f0',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '7px 10px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  customForm: {
    display: 'grid',
    gridTemplateColumns: '2fr 1.5fr 1fr 0.8fr auto',
    gap: '10px',
    marginBottom: '16px',
  },
  addBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: '#10b981',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 14px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '13px' },
  th: {
    background: '#0f172a',
    color: '#cbd5e1',
    border: '1px solid #334155',
    padding: '9px 8px',
    textAlign: 'left',
    fontWeight: 700,
  },
  td: { border: '1px solid #334155', padding: '7px 8px' },
  cellInput: {
    width: '100%',
    boxSizing: 'border-box',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '4px',
    color: '#f8fafc',
    padding: '5px 7px',
    fontSize: '13px',
  },
  iconDeleteBtn: {
    background: 'rgba(239, 68, 68, 0.15)',
    color: '#f87171',
    border: '1px solid rgba(239, 68, 68, 0.35)',
    borderRadius: '6px',
    padding: '5px 8px',
    cursor: 'pointer',
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: '16px',
    marginTop: '16px',
  },
  discountBox: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
  },
  totalsCard: {
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '12px 18px',
    minWidth: '240px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  totalLine: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '14px',
  },
};

export default BikeService;

