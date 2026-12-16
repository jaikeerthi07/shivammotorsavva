import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  FaPlus,
  FaTrash,
  FaSave,
  FaPrint,
  FaSearch,
  FaEdit,
  FaFileAlt,
  FaRedo,
  FaCheckCircle,
  FaExclamationCircle,
} from 'react-icons/fa';

const API_BASE = `${(process.env.REACT_APP_API_URL !== undefined ? process.env.REACT_APP_API_URL : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? window.location.origin : 'http://localhost:5000'))}/api`;

// Predefined SPARES & WORK items directly from the SHIVAM MOTO WORK SHEET document
const DEFAULT_SPARES_AND_WORKS = [
  'Water Wash',
  'Coating',
  'Paint / Spray',
  'Stickering',
  'Welding',
  'Meter Service',
  'Olx',
  'Petrol',
  'Seat Cover',
  'Key Shop',
  'Tyre',
  'Painting',
];

const QUICK_ADD_BIKE_ITEMS = [
  'Engine Oil',
  'Disk Pad',
  'Lever',
  'Spares',
  'Labour',
  'Clutch Cable',
  'Chain Sprocket',
  'Spark Plug',
];

const buildInitialItems = () =>
  DEFAULT_SPARES_AND_WORKS.map((name, idx) => ({
    spares_and_work: name,
    price: '',
    lathe_and_labour_works: '',
    pop_status: '',
    extra_note: '',
    is_predefined: true,
    sort_order: idx,
  }));

const buildInitialExpenses = () => [
  {
    description: '',
    amount: '',
    remarks: '',
  },
];

const todayStr = () => new Date().toISOString().split('T')[0];

const Worksheet = () => {
  const [editingId, setEditingId] = useState(null);
  const [slNo, setSlNo] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [model, setModel] = useState('');
  const [rc, setRc] = useState(false);
  const [noc, setNoc] = useState(false);
  const [intl, setIntl] = useState(false);
  const [dealer, setDealer] = useState('');
  const [phoneNo, setPhoneNo] = useState('');
  const [date, setDate] = useState(todayStr());
  const [mechanicName, setMechanicName] = useState('');
  const [intlChecker, setIntlChecker] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState(buildInitialItems);
  const [expenses, setExpenses] = useState(buildInitialExpenses);

  const [savedList, setSavedList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchNextSl = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/worksheets/next-sl`);
      if (res.data?.sl_no) {
        setSlNo(res.data.sl_no);
      }
    } catch (err) {
      setSlNo(`WS-${Date.now().toString().slice(-4)}`);
    }
  }, []);

  const fetchWorksheets = useCallback(async (q = '') => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/worksheets`, {
        params: q ? { search: q } : {},
      });
      setSavedList(res.data?.worksheets || []);
    } catch (err) {
      setError('Failed to load saved worksheets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNextSl();
    fetchWorksheets();
  }, [fetchNextSl, fetchWorksheets]);

  const totalAmount = items.reduce((sum, row) => {
    const val = parseFloat(row.price);
    return sum + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);

  const expensesTotal = expenses.reduce((sum, row) => {
    const val = parseFloat(row.amount);
    return sum + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);

  const grandTotal = totalAmount + expensesTotal;

  const handleExpenseChange = (index, field, value) => {
    setExpenses((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const addExpenseRow = () => {
    setExpenses((prev) => [
      ...prev,
      { description: '', amount: '', remarks: '' },
    ]);
  };

  const removeExpenseRow = (index) => {
    setExpenses((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : buildInitialExpenses()
    );
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const addCustomRow = (prefillName = '') => {
    setItems((prev) => [
      ...prev,
      {
        spares_and_work: prefillName,
        price: '',
        lathe_and_labour_works: '',
        pop_status: '',
        extra_note: '',
        is_predefined: false,
        sort_order: prev.length,
      },
    ]);
  };

  const removeRow = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setEditingId(null);
    setVehicleNo('');
    setModel('');
    setRc(false);
    setNoc(false);
    setIntl(false);
    setDealer('');
    setPhoneNo('');
    setDate(todayStr());
    setMechanicName('');
    setIntlChecker('');
    setNotes('');
    setItems(buildInitialItems());
    setExpenses(buildInitialExpenses());
    setError('');
    setSuccess('');
    fetchNextSl();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!vehicleNo.trim()) {
      setError('Vehicle Number (VEHI No) is required.');
      return;
    }

    const payload = {
      sl_no: slNo.trim(),
      vehicle_no: vehicleNo.trim(),
      model: model.trim(),
      rc,
      noc,
      intl,
      dealer: dealer.trim(),
      phone_no: phoneNo.trim(),
      date,
      mechanic_name: mechanicName.trim(),
      intl_checker: intlChecker.trim(),
      notes: notes.trim(),
      items: items
        .filter((r) => r.spares_and_work && r.spares_and_work.trim() !== '')
        .map((r, idx) => ({
          spares_and_work: r.spares_and_work.trim(),
          price: parseFloat(r.price) || 0,
          lathe_and_labour_works: (r.lathe_and_labour_works || '').trim(),
          pop_status: (r.pop_status || '').trim(),
          extra_note: (r.extra_note || '').trim(),
          is_predefined: Boolean(r.is_predefined),
          sort_order: idx,
        })),
      expenses: expenses
        .filter(
          (ex) =>
            (ex.description && ex.description.trim() !== '') ||
            (parseFloat(ex.amount) || 0) > 0 ||
            (ex.remarks && ex.remarks.trim() !== '')
        )
        .map((ex, idx) => ({
          description: (ex.description || '').trim() || 'Expense',
          amount: parseFloat(ex.amount) || 0,
          remarks: (ex.remarks || '').trim(),
          sort_order: idx,
        })),
    };

    setSaving(true);
    try {
      if (editingId) {
        await axios.put(`${API_BASE}/worksheets/${editingId}`, payload);
        setSuccess(`Worksheet ${slNo} updated successfully.`);
      } else {
        const res = await axios.post(`${API_BASE}/worksheets`, payload);
        const created = res.data?.worksheet;
        setSuccess(`Worksheet ${created?.sl_no || slNo} saved successfully.`);
        if (created?.id) setEditingId(created.id);
      }
      fetchWorksheets(searchTerm);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save worksheet.');
    } finally {
      setSaving(false);
    }
  };

  const loadWorksheet = (ws) => {
    setEditingId(ws.id);
    setSlNo(ws.sl_no || '');
    setVehicleNo(ws.vehicle_no || '');
    setModel(ws.model || '');
    setRc(Boolean(ws.rc));
    setNoc(Boolean(ws.noc));
    setIntl(Boolean(ws.intl));
    setDealer(ws.dealer || '');
    setPhoneNo(ws.phone_no || '');
    setDate(ws.date || todayStr());
    setMechanicName(ws.mechanic_name || '');
    setIntlChecker(ws.intl_checker || '');
    setNotes(ws.notes || '');

    const loadedItems = (ws.items || []).map((it, idx) => ({
      spares_and_work: it.spares_and_work || '',
      price: it.price ? String(it.price) : '',
      lathe_and_labour_works: it.lathe_and_labour_works || '',
      pop_status: it.pop_status || '',
      extra_note: it.extra_note || '',
      is_predefined: Boolean(it.is_predefined),
      sort_order: idx,
    }));
    setItems(loadedItems.length > 0 ? loadedItems : buildInitialItems());
    const loadedExpenses = (ws.expenses || []).map((ex) => ({
      description: ex.description || '',
      amount: ex.amount ? String(ex.amount) : '',
      remarks: ex.remarks || '',
    }));
    setExpenses(loadedExpenses.length > 0 ? loadedExpenses : buildInitialExpenses());
    setError('');
    setSuccess(`Loaded worksheet ${ws.sl_no}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id, wsSlNo) => {
    if (!window.confirm(`Delete worksheet ${wsSlNo}?`)) return;
    try {
      await axios.delete(`${API_BASE}/worksheets/${id}`);
      if (editingId === id) resetForm();
      setSuccess(`Worksheet ${wsSlNo} deleted.`);
      fetchWorksheets(searchTerm);
    } catch (err) {
      setError('Failed to delete worksheet.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={styles.page}>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #worksheet-printable, #worksheet-printable * { visibility: visible; }
          #worksheet-printable {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: #ffffff !important;
            color: #000000 !important;
            padding: 16px !important;
            box-shadow: none !important;
          }
          .no-print { display: none !important; }
          #worksheet-printable input, #worksheet-printable textarea {
            background: transparent !important;
            color: #000000 !important;
            border-color: #333333 !important;
          }
          #worksheet-printable th, #worksheet-printable td {
            border: 1px solid #333333 !important;
            color: #000000 !important;
            background: #ffffff !important;
          }
          #worksheet-printable img {
            display: block !important;
            max-height: 70px !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #worksheet-printable .summary-bar {
            background: #ffffff !important;
            color: #000000 !important;
            border: 1px solid #333333 !important;
          }
          #worksheet-printable .summary-bar * {
            color: #000000 !important;
          }
        }
      `}</style>

      {/* Page Title & Action Bar */}
      <div style={styles.topBar} className="no-print">
        <div>
          <h2 style={styles.heading}>
            <FaFileAlt style={{ color: '#4da6ff' }} /> SHIVAM MOTO — WORK SHEET
          </h2>
          <p style={styles.subheading}>
            Bike Spares, Lathe &amp; Labour Works Job Sheet (Pre-loaded from Shivam Moto Worksheet)
          </p>
        </div>
        <div style={styles.actionGroup}>
          <button type="button" onClick={resetForm} style={styles.secondaryBtn}>
            <FaRedo /> New Sheet
          </button>
          <button type="button" onClick={handlePrint} style={styles.infoBtn}>
            <FaPrint /> Print Sheet
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            style={styles.primaryBtn}
          >
            <FaSave /> {saving ? 'Saving...' : editingId ? 'Update Worksheet' : 'Save Worksheet'}
          </button>
        </div>
      </div>

      {error && (
        <div style={styles.errorBanner} className="no-print">
          <FaExclamationCircle /> {error}
        </div>
      )}
      {success && (
        <div style={styles.successBanner} className="no-print">
          <FaCheckCircle /> {success}
        </div>
      )}

      {/* Printable Worksheet Card */}
      <form id="worksheet-printable" onSubmit={handleSave} style={styles.card}>
        <div style={styles.sheetHeader}>
          <img
            src="/sm-logo.png"
            alt="Shivam Motors Logo"
            style={styles.sheetLogo}
          />
          <div style={styles.sheetBrand}>SHIVAM MOTO</div>
          <div style={styles.sheetTitle}>WORK SHEET</div>
        </div>

        {/* Top Metadata Grid matching the PDF/Image */}
        <div style={styles.metaGrid}>
          <div style={styles.field}>
            <label style={styles.label}>VEHI No *</label>
            <input
              type="text"
              placeholder="e.g. TN 29 AE 1014"
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
              style={styles.input}
              required
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>MODEL (Bike / Year)</label>
            <input
              type="text"
              placeholder="e.g. RE METEOR 2024"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>SL.NO</label>
            <input
              type="text"
              value={slNo}
              onChange={(e) => setSlNo(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>DATE</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.metaGridSecond}>
          <div style={styles.checkboxGroup}>
            <label style={styles.checkLabel}>
              <input type="checkbox" checked={rc} onChange={(e) => setRc(e.target.checked)} />
              <span>RC</span>
            </label>
            <label style={styles.checkLabel}>
              <input type="checkbox" checked={noc} onChange={(e) => setNoc(e.target.checked)} />
              <span>NOC</span>
            </label>
            <label style={styles.checkLabel}>
              <input type="checkbox" checked={intl} onChange={(e) => setIntl(e.target.checked)} />
              <span>INT</span>
            </label>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>DEALER</label>
            <input
              type="text"
              placeholder="Dealer name"
              value={dealer}
              onChange={(e) => setDealer(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>PHON No.</label>
            <input
              type="text"
              placeholder="Phone number"
              value={phoneNo}
              onChange={(e) => setPhoneNo(e.target.value)}
              style={styles.input}
            />
          </div>
        </div>

        {/* Quick-Add Bike Spares / Works Chips */}
        <div style={styles.quickAddBar} className="no-print">
          <span style={styles.quickAddLabel}>Quick Add Bike Item:</span>
          {QUICK_ADD_BIKE_ITEMS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => addCustomRow(item)}
              style={styles.chipBtn}
            >
              + {item}
            </button>
          ))}
          <button
            type="button"
            onClick={() => addCustomRow('')}
            style={styles.addRowBtn}
          >
            <FaPlus /> Custom Row
          </button>
        </div>

        {/* Main Worksheet Table */}
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={{ ...styles.th, width: '5%' }}>#</th>
                <th style={{ ...styles.th, width: '28%' }}>SPARES &amp; WORK</th>
                <th style={{ ...styles.th, width: '14%' }}>PRICE (₹)</th>
                <th style={{ ...styles.th, width: '26%' }}>LATHE &amp; LABOUR WORKS</th>
                <th style={{ ...styles.th, width: '11%' }}>POP?</th>
                <th style={{ ...styles.th, width: '12%' }}>REMARKS</th>
                <th style={{ ...styles.th, width: '4%' }} className="no-print"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((row, idx) => (
                <tr key={idx}>
                  <td style={{ ...styles.td, textAlign: 'center', color: '#94a3b8' }}>
                    {idx + 1}
                  </td>
                  <td style={styles.td}>
                    <input
                      type="text"
                      value={row.spares_and_work}
                      placeholder="Enter spare or work..."
                      onChange={(e) => handleItemChange(idx, 'spares_and_work', e.target.value)}
                      style={styles.cellInput}
                    />
                  </td>
                  <td style={styles.td}>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={row.price}
                      onChange={(e) => handleItemChange(idx, 'price', e.target.value)}
                      style={{ ...styles.cellInput, textAlign: 'right' }}
                    />
                  </td>
                  <td style={styles.td}>
                    <input
                      type="text"
                      placeholder="Lathe / labour work"
                      value={row.lathe_and_labour_works}
                      onChange={(e) =>
                        handleItemChange(idx, 'lathe_and_labour_works', e.target.value)
                      }
                      style={styles.cellInput}
                    />
                  </td>
                  <td style={styles.td}>
                    <input
                      type="text"
                      placeholder="Yes / No"
                      value={row.pop_status}
                      onChange={(e) => handleItemChange(idx, 'pop_status', e.target.value)}
                      style={styles.cellInput}
                    />
                  </td>
                  <td style={styles.td}>
                    <input
                      type="text"
                      placeholder="Note"
                      value={row.extra_note}
                      onChange={(e) => handleItemChange(idx, 'extra_note', e.target.value)}
                      style={styles.cellInput}
                    />
                  </td>
                  <td style={{ ...styles.td, textAlign: 'center' }} className="no-print">
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      title="Remove row"
                      style={styles.iconDeleteBtn}
                    >
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2} style={styles.totalLabelCell}>
                  TOTAL
                </td>
                <td style={styles.totalValueCell}>₹ {totalAmount.toFixed(2)}</td>
                <td colSpan={4} style={styles.totalNoteCell}></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Expenses Section */}
        <div style={styles.expensesSection}>
          <div style={styles.expensesHeader}>
            <span style={styles.expensesTitle}>EXPENSES</span>
            <button
              type="button"
              onClick={addExpenseRow}
              style={styles.addExpenseBtn}
              className="no-print"
            >
              <FaPlus /> Add Expense
            </button>
          </div>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={{ ...styles.th, width: '6%' }}>#</th>
                  <th style={{ ...styles.th, width: '44%' }}>EXPENSE DESCRIPTION</th>
                  <th style={{ ...styles.th, width: '18%' }}>AMOUNT (₹)</th>
                  <th style={{ ...styles.th, width: '28%' }}>REMARKS</th>
                  <th style={{ ...styles.th, width: '4%' }} className="no-print"></th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp, idx) => (
                  <tr key={idx}>
                    <td style={{ ...styles.td, textAlign: 'center', color: '#94a3b8' }}>
                      {idx + 1}
                    </td>
                    <td style={styles.td}>
                      <input
                        type="text"
                        placeholder="e.g. Petrol, Transport, Outside Work..."
                        value={exp.description}
                        onChange={(e) => handleExpenseChange(idx, 'description', e.target.value)}
                        style={styles.cellInput}
                      />
                    </td>
                    <td style={styles.td}>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={exp.amount}
                        onChange={(e) => handleExpenseChange(idx, 'amount', e.target.value)}
                        style={{ ...styles.cellInput, textAlign: 'right' }}
                      />
                    </td>
                    <td style={styles.td}>
                      <input
                        type="text"
                        placeholder="Expense note"
                        value={exp.remarks}
                        onChange={(e) => handleExpenseChange(idx, 'remarks', e.target.value)}
                        style={styles.cellInput}
                      />
                    </td>
                    <td style={{ ...styles.td, textAlign: 'center' }} className="no-print">
                      <button
                        type="button"
                        onClick={() => removeExpenseRow(idx)}
                        title="Remove expense"
                        style={styles.iconDeleteBtn}
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2} style={styles.totalLabelCell}>
                    TOTAL EXPENSES
                  </td>
                  <td style={styles.expenseTotalValueCell}>₹ {expensesTotal.toFixed(2)}</td>
                  <td colSpan={2} style={styles.totalNoteCell}></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div style={styles.summaryBar} className="summary-bar">
            <div>
              <span style={styles.summaryLabel}>WORK TOTAL: </span>
              <span style={styles.summaryValue}>₹ {totalAmount.toFixed(2)}</span>
            </div>
            <div>
              <span style={styles.summaryLabel}>EXPENSES: </span>
              <span style={{ ...styles.summaryValue, color: '#fbbf24' }}>
                ₹ {expensesTotal.toFixed(2)}
              </span>
            </div>
            <div>
              <span style={styles.summaryLabel}>GRAND TOTAL: </span>
              <span style={{ ...styles.summaryValue, color: '#4ade80', fontSize: '16px' }}>
                ₹ {grandTotal.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer: Mechanic Name & INTL Checker */}
        <div style={styles.footerGrid}>
          <div style={styles.field}>
            <label style={styles.label}>MECHANIC NAME</label>
            <input
              type="text"
              placeholder="Assigned bike mechanic"
              value={mechanicName}
              onChange={(e) => setMechanicName(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>INTL CHECKER</label>
            <input
              type="text"
              placeholder="Internal checker name"
              value={intlChecker}
              onChange={(e) => setIntlChecker(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>NOTES</label>
            <input
              type="text"
              placeholder="Additional bike condition / notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={styles.input}
            />
          </div>
        </div>
      </form>

      {/* Saved Worksheets History */}
      <div style={styles.historyCard} className="no-print">
        <div style={styles.historyHeader}>
          <h3 style={styles.historyTitle}>Saved Worksheets ({savedList.length})</h3>
          <div style={styles.searchBox}>
            <FaSearch style={{ color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search by Vehicle No, SL.NO, Model, Dealer..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                fetchWorksheets(e.target.value);
              }}
              style={styles.searchInput}
            />
          </div>
        </div>

        {loading ? (
          <p style={{ color: '#94a3b8', padding: '12px 0' }}>Loading worksheets...</p>
        ) : savedList.length === 0 ? (
          <p style={{ color: '#94a3b8', padding: '12px 0' }}>
            No worksheets saved yet. Fill out the form above and click &quot;Save Worksheet&quot;.
          </p>
        ) : (
          <>
            {searchTerm.trim() !== '' && (
              <div style={styles.searchSummaryBanner}>
                <span>
                  Found <strong>{savedList.length}</strong> worksheet(s) for &quot;{searchTerm.trim()}&quot;
                </span>
                <span>
                  Work Total:{' '}
                  <strong>
                    ₹{' '}
                    {savedList
                      .reduce((s, w) => s + Number(w.total_amount || 0), 0)
                      .toFixed(2)}
                  </strong>
                </span>
                <span style={{ color: '#fbbf24' }}>
                  Expenses Total:{' '}
                  <strong>
                    ₹{' '}
                    {savedList
                      .reduce((s, w) => s + Number(w.expenses_total || 0), 0)
                      .toFixed(2)}
                  </strong>
                </span>
                <span style={{ color: '#4ade80' }}>
                  Grand Total:{' '}
                  <strong>
                    ₹{' '}
                    {savedList
                      .reduce(
                        (s, w) =>
                          s +
                          Number(
                            w.grand_total ??
                              Number(w.total_amount || 0) + Number(w.expenses_total || 0)
                          ),
                        0
                      )
                      .toFixed(2)}
                  </strong>
                </span>
              </div>
            )}
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>SL.NO</th>
                    <th style={styles.th}>VEHI No</th>
                    <th style={styles.th}>MODEL</th>
                    <th style={styles.th}>DEALER</th>
                    <th style={styles.th}>PHONE</th>
                    <th style={styles.th}>DATE</th>
                    <th style={styles.th}>MECHANIC</th>
                    <th style={styles.th}>WORK (₹)</th>
                    <th style={styles.th}>EXPENSES (₹)</th>
                    <th style={styles.th}>GRAND TOTAL (₹)</th>
                    <th style={styles.th}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {savedList.map((ws) => {
                    const workAmt = Number(ws.total_amount || 0);
                    const expAmt = Number(ws.expenses_total || 0);
                    const grandAmt = Number(ws.grand_total ?? workAmt + expAmt);
                    const expList = Array.isArray(ws.expenses) ? ws.expenses : [];
                    return (
                      <tr key={ws.id}>
                        <td style={styles.td}>{ws.sl_no}</td>
                        <td style={{ ...styles.td, fontWeight: 600, color: '#4da6ff' }}>
                          {ws.vehicle_no}
                        </td>
                        <td style={styles.td}>{ws.model || '-'}</td>
                        <td style={styles.td}>{ws.dealer || '-'}</td>
                        <td style={styles.td}>{ws.phone_no || '-'}</td>
                        <td style={styles.td}>{ws.date || '-'}</td>
                        <td style={styles.td}>{ws.mechanic_name || '-'}</td>
                        <td style={{ ...styles.td, fontWeight: 600 }}>
                          ₹ {workAmt.toFixed(2)}
                        </td>
                        <td style={{ ...styles.td, fontWeight: 600, color: '#fbbf24' }}>
                          <div>₹ {expAmt.toFixed(2)}</div>
                          {expList.length > 0 && (
                            <div style={styles.expenseBreakdown}>
                              {expList
                                .map(
                                  (ex) =>
                                    `${ex.description || 'Expense'}: ₹${Number(
                                      ex.amount || 0
                                    ).toFixed(2)}`
                                )
                                .join(' • ')}
                            </div>
                          )}
                        </td>
                        <td style={{ ...styles.td, fontWeight: 700, color: '#4ade80' }}>
                          ₹ {grandAmt.toFixed(2)}
                        </td>
                        <td style={{ ...styles.td, display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => loadWorksheet(ws)}
                            style={styles.editBtn}
                            title="Edit / Print"
                          >
                            <FaEdit /> Open
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(ws.id, ws.sl_no)}
                            style={styles.iconDeleteBtn}
                            title="Delete"
                          >
                            <FaTrash />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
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
  actionGroup: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap',
  },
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
    marginBottom: '24px',
  },
  sheetHeader: {
    textAlign: 'center',
    borderBottom: '2px solid #334155',
    paddingBottom: '10px',
    marginBottom: '16px',
  },
  sheetLogo: {
    maxWidth: '140px',
    maxHeight: '70px',
    objectFit: 'contain',
    display: 'block',
    margin: '0 auto 6px auto',
  },
  sheetBrand: {
    fontSize: '20px',
    fontWeight: 800,
    letterSpacing: '2px',
    color: '#4da6ff',
  },
  sheetTitle: {
    fontSize: '14px',
    fontWeight: 700,
    letterSpacing: '3px',
    color: '#cbd5e1',
    marginTop: '2px',
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: '12px',
    marginBottom: '12px',
  },
  metaGridSecond: {
    display: 'grid',
    gridTemplateColumns: 'auto repeat(auto-fit, minmax(190px, 1fr))',
    gap: '12px',
    alignItems: 'end',
    marginBottom: '16px',
  },
  checkboxGroup: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '9px 14px',
  },
  checkLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  label: {
    fontSize: '11px',
    fontWeight: 700,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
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
  quickAddBar: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '14px',
    padding: '10px 12px',
    background: '#0f172a',
    borderRadius: '8px',
    border: '1px dashed #334155',
  },
  quickAddLabel: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#94a3b8',
    marginRight: '4px',
  },
  chipBtn: {
    background: 'rgba(77, 166, 255, 0.14)',
    color: '#60a5fa',
    border: '1px solid rgba(77, 166, 255, 0.35)',
    borderRadius: '6px',
    padding: '4px 10px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  addRowBtn: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    background: '#10b981',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    padding: '5px 12px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  tableWrap: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  },
  th: {
    background: '#0f172a',
    color: '#cbd5e1',
    border: '1px solid #334155',
    padding: '9px 8px',
    textAlign: 'left',
    fontWeight: 700,
    fontSize: '12px',
  },
  td: {
    border: '1px solid #334155',
    padding: '6px 8px',
    verticalAlign: 'middle',
  },
  cellInput: {
    width: '100%',
    boxSizing: 'border-box',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '4px',
    color: '#f8fafc',
    padding: '6px 8px',
    fontSize: '13px',
  },
  totalLabelCell: {
    border: '1px solid #334155',
    padding: '10px 12px',
    fontWeight: 800,
    fontSize: '14px',
    textAlign: 'right',
    background: '#0f172a',
    color: '#f8fafc',
  },
  totalValueCell: {
    border: '1px solid #334155',
    padding: '10px 12px',
    fontWeight: 800,
    fontSize: '15px',
    textAlign: 'right',
    background: '#0f172a',
    color: '#4ade80',
  },
  totalNoteCell: {
    border: '1px solid #334155',
    background: '#0f172a',
  },
  expensesSection: {
    marginTop: '18px',
  },
  expensesHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  expensesTitle: {
    fontSize: '13px',
    fontWeight: 700,
    letterSpacing: '1px',
    color: '#fbbf24',
  },
  addExpenseBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    background: '#d97706',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    padding: '5px 12px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  expenseTotalValueCell: {
    border: '1px solid #334155',
    padding: '10px 12px',
    fontWeight: 800,
    fontSize: '15px',
    textAlign: 'right',
    background: '#0f172a',
    color: '#fbbf24',
  },
  summaryBar: {
    display: 'flex',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: '24px',
    marginTop: '12px',
    padding: '12px 16px',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#94a3b8',
  },
  summaryValue: {
    fontSize: '15px',
    fontWeight: 800,
    color: '#f8fafc',
  },
  searchSummaryBanner: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '20px',
    alignItems: 'center',
    justifyContent: 'space-between',
    background: 'rgba(15, 23, 42, 0.85)',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '10px 14px',
    marginBottom: '12px',
    fontSize: '13px',
    color: '#e2e8f0',
  },
  expenseBreakdown: {
    fontSize: '11px',
    fontWeight: 400,
    color: '#94a3b8',
    marginTop: '2px',
    maxWidth: '240px',
    whiteSpace: 'normal',
  },
  footerGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '12px',
    marginTop: '16px',
  },
  iconDeleteBtn: {
    background: 'rgba(239, 68, 68, 0.15)',
    color: '#f87171',
    border: '1px solid rgba(239, 68, 68, 0.35)',
    borderRadius: '6px',
    padding: '5px 8px',
    cursor: 'pointer',
  },
  editBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    background: 'rgba(77, 166, 255, 0.15)',
    color: '#60a5fa',
    border: '1px solid rgba(77, 166, 255, 0.35)',
    borderRadius: '6px',
    padding: '5px 10px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 600,
  },
  historyCard: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '12px',
    padding: '20px',
  },
  historyHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '14px',
  },
  historyTitle: {
    margin: 0,
    fontSize: '16px',
    fontWeight: 700,
    color: '#f8fafc',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '6px 12px',
    minWidth: '280px',
  },
  searchInput: {
    background: 'transparent',
    border: 'none',
    color: '#f8fafc',
    outline: 'none',
    width: '100%',
    fontSize: '13px',
  },
};

export default Worksheet;

