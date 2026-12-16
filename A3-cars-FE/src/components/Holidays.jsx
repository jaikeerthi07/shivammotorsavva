import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaArrowLeft,
  FaEdit,
  FaTrash,
  FaPlus,
  FaBuilding,
  FaSave,
} from "react-icons/fa";

const Holidays = () => {
  const [holidays, setHolidays] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    holiday_name: "",
    holiday_date: "",
    description: "",
  });

  // ✅ COMPANY SETTINGS (FIXED)
  const [settings, setSettings] = useState({
    working_saturday: "NO",
    working_sunday: "NO",
    working_days: "Mon-Fri",
  });

  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("token");
  const userPermissions = user?.permissions || [];
  const userType = user?.user_type || "";

  const api = axios.create({
    baseURL: `${(process.env.REACT_APP_API_URL !== undefined ? process.env.REACT_APP_API_URL : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? window.location.origin : 'http://localhost:5000'))}/`,
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
    },
  });

  const hasPermission = (module, action = "view") => {
    if (userType?.toLowerCase() === "admin") return true;

    const perm = userPermissions.find(
      (p) => p.submodule_id === module
    );

    return perm ? perm[action] === true : false;
  };

  // ================= HOLIDAYS =================
  const fetchHolidays = async () => {
    try {
      const res = await api.get("/holidays");
      setHolidays(res.data || []);
    } catch (err) {
      console.error("Holiday fetch error:", err);
    }
  };

  // ================= SETTINGS =================
  const fetchSettings = async () => {
    try {
      const res = await api.get("/company-settings");

      if (res.data) {
        setSettings({
          working_saturday: res.data.working_saturday || "NO",
          working_sunday: res.data.working_sunday || "NO",
          working_days: res.data.working_days || "Mon-Fri",
        });
      }
    } catch (err) {
      console.error("Settings fetch error:", err);
    }
  };

  useEffect(() => {
    fetchHolidays();
    fetchSettings();
  }, []);

  // ================= FORM =================
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ================= CREATE / UPDATE HOLIDAY =================
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        await api.put(`/holidays/${editingId}`, form);
      } else {
        await api.post("/holidays", form);
      }

      setForm({
        holiday_name: "",
        holiday_date: "",
        description: "",
      });

      setEditingId(null);
      setShowModal(false);
      fetchHolidays();
    } catch (err) {
      console.error("Save holiday error:", err);
    }
  };

  // ================= EDIT =================
  const handleEdit = (h) => {
    setForm({
      holiday_name: h.holiday_name,
      holiday_date: h.holiday_date,
      description: h.description || "",
    });
    setEditingId(h.id);
    setShowModal(true);
  };

  // ================= DELETE =================
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this holiday?")) return;

    try {
      await api.delete(`/holidays/${id}`);
      fetchHolidays();
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  // ================= SAVE SETTINGS =================
  const saveSettings = async () => {
    try {
      await api.post("/company-settings", {
        working_saturday: settings.working_saturday,
        working_sunday: settings.working_sunday,
        working_days: settings.working_days,
      });

      alert("Settings updated successfully");
    } catch (err) {
      console.error("Settings save error:", err);
    }
  };

  const styles = {
  page: {
    minHeight: "100vh",
    background: "#0f172a",
    padding: "30px",
    color: "#fff",
    fontFamily: "Inter, sans-serif",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "25px",
    flexWrap: "wrap",
    gap: "15px",
  },

  pageTitle: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "28px",
    fontWeight: "700",
  },

  pageSub: {
    color: "#94a3b8",
    fontSize: "14px",
    marginTop: "5px",
  },

  backBtn: {
    background: "#1e293b",
    border: "1px solid #334155",
    color: "#fff",
    padding: "10px 15px",
    borderRadius: "10px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },

  card: {
    background: "#111827",
    border: "1px solid #1e293b",
    borderRadius: "16px",
    padding: "20px",
    marginBottom: "20px",
  },

  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "15px",
    alignItems: "center",
  },

  cardTitle: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "18px",
    fontWeight: "600",
  },

  settingsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "15px",
  },

  settingBox: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },

  label: {
    fontSize: "13px",
    color: "#cbd5e1",
  },

  select: {
    padding: "10px",
    borderRadius: "10px",
    background: "#0f172a",
    color: "#fff",
    border: "1px solid #334155",
  },

  settingBtnWrap: {
    display: "flex",
    alignItems: "end",
  },

  saveBtn: {
    background: "#10b981",
    border: "none",
    color: "#fff",
    padding: "10px 15px",
    borderRadius: "10px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "6px",
    width: "100%",
    justifyContent: "center",
  },

  topAction: {
    display: "flex",
    justifyContent: "flex-end",
    marginBottom: "15px",
  },

  primaryBtn: {
    background: "#2563eb",
    border: "none",
    color: "#fff",
    padding: "10px 15px",
    borderRadius: "10px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },

  tableWrapper: {
    overflowX: "auto",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
  },

  th: {
    textAlign: "left",
    padding: "12px",
    background: "#1e293b",
  },

  td: {
    padding: "12px",
    borderTop: "1px solid #1e293b",
  },

  editBtn: {
    background: "#3b82f6",
    border: "none",
    color: "#fff",
    padding: "6px 10px",
    borderRadius: "8px",
    marginRight: "5px",
    cursor: "pointer",
  },

  deleteBtn: {
    background: "#ef4444",
    border: "none",
    color: "#fff",
    padding: "6px 10px",
    borderRadius: "8px",
    cursor: "pointer",
  },

  empty: {
    textAlign: "center",
    padding: "20px",
    color: "#94a3b8",
  },

  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },

  modal: {
    background: "#111827",
    padding: "20px",
    borderRadius: "12px",
    width: "400px",
  },

  input: {
    width: "100%",
    padding: "10px",
    marginBottom: "10px",
    borderRadius: "8px",
    border: "1px solid #334155",
    background: "#0f172a",
    color: "#fff",
  },

  textarea: {
    width: "100%",
    padding: "10px",
    borderRadius: "8px",
    border: "1px solid #334155",
    background: "#0f172a",
    color: "#fff",
    minHeight: "80px",
  },

  modalFooter: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "10px",
  },
};
  return (
    <div style={styles.page}>

      {/* HEADER */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.pageTitle}>
            <FaCalendarAlt /> Holiday Management
          </h1>
          <p style={styles.pageSub}>
            Manage holidays and company working settings
          </p>
        </div>

      </div>

      {/* COMPANY SETTINGS */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <h2 style={styles.cardTitle}>
            <FaBuilding /> Company Settings
          </h2>
        </div>

        <div style={styles.settingsGrid}>

          <div style={styles.settingBox}>
            <label style={styles.label}>Saturday Working</label>
            <select
              value={settings.working_saturday}
              onChange={(e) =>
                setSettings({ ...settings, working_saturday: e.target.value })
              }
              style={styles.select}
            >
              <option value="YES">YES</option>
              <option value="NO">NO</option>
            </select>
          </div>

          <div style={styles.settingBox}>
            <label style={styles.label}>Sunday Working</label>
            <select
              value={settings.working_sunday}
              onChange={(e) =>
                setSettings({ ...settings, working_sunday: e.target.value })
              }
              style={styles.select}
            >
              <option value="YES">YES</option>
              <option value="NO">NO</option>
            </select>
          </div>

          <div style={styles.settingBox}>
            <label style={styles.label}>Working Days</label>
            <select
              value={settings.working_days}
              onChange={(e) =>
                setSettings({ ...settings, working_days: e.target.value })
              }
              style={styles.select}
            >
              <option value="Mon-Fri">Mon-Fri</option>
              <option value="Mon-Sat">Mon-Sat</option>
              <option value="Custom">Custom</option>
            </select>
          </div>

          <div style={styles.settingBtnWrap}>
            <button style={styles.saveBtn} onClick={saveSettings}>
              <FaSave /> Save Settings
            </button>
          </div>

        </div>
      </div>

      {/* ADD BUTTON */}
      <div style={styles.topAction}>
        {hasPermission("holidays", "create") && (
          <button
            style={styles.primaryBtn}
            onClick={() => {
              setEditingId(null);
              setForm({
                holiday_name: "",
                holiday_date: "",
                description: "",
              });
              setShowModal(true);
            }}
          >
            <FaPlus /> Add Holiday
          </button>
        )}
      </div>

      {/* TABLE */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <h2 style={styles.cardTitle}>
            <FaCalendarAlt /> Holiday List
          </h2>

          <div style={styles.countBadge}>
            {holidays.length} Holidays
          </div>
        </div>

        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>S.No</th>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Description</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {holidays.length === 0 ? (
                <tr>
                  <td colSpan="5" style={styles.empty}>
                    No Holidays Found
                  </td>
                </tr>
              ) : (
                holidays.map((h, i) => (
                  <tr key={h.id}>
                    <td style={styles.td}>{i + 1}</td>
                    <td style={styles.td}>{h.holiday_name}</td>
                    <td style={styles.td}>{h.holiday_date}</td>
                    <td style={styles.td}>{h.description || "-"}</td>
                    <td style={styles.td}>
                      <button
                        style={styles.editBtn}
                        onClick={() => handleEdit(h)}
                      >
                        <FaEdit /> Edit
                      </button>

                      <button
                        style={styles.deleteBtn}
                        onClick={() => handleDelete(h.id)}
                      >
                        <FaTrash /> Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h2>{editingId ? "Update Holiday" : "Add Holiday"}</h2>

            <form onSubmit={handleSubmit} style={styles.formGrid}>

              <input
                name="holiday_name"
                value={form.holiday_name}
                onChange={handleChange}
                placeholder="Holiday Name"
                style={styles.input}
                required
              />

              <input
                type="date"
                name="holiday_date"
                value={form.holiday_date}
                onChange={handleChange}
                style={styles.input}
                required
              />

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Description"
                style={styles.textarea}
              />

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowModal(false)}>
                  Cancel
                </button>

                <button type="submit">
                  {editingId ? "Update" : "Add"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Holidays;